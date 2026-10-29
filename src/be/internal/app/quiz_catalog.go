package app

import (
	"context"
	"encoding/json"
	"strings"

	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

// QuizDeck is authoring content; deliveries retain their own immutable snapshot.
type QuizDeck struct {
	ID          string            `json:"id"`
	Owner       string            `json:"owner"`
	Subject     string            `json:"subject"`
	Grade       int               `json:"grade"`
	Title       string            `json:"title"`
	IntendedUse string            `json:"intendedUse"`
	Reviewed    bool              `json:"reviewed"`
	Revision    int               `json:"revision"`
	ScoringMode string            `json:"scoringMode"`
	Questions   []domain.Question `json:"questions"`
}

func (a *App) QuizDecks(ctx context.Context, u domain.User) ([]QuizDeck, error) {
	out := []QuizDeck{}
	if u.CanCourse("STUDENT", "") && !u.CanCourse("TEACHER", "") {
		return out, nil
	}
	if !u.CanCourse("TEACHER", "") {
		return nil, Forbidden
	}
	rows, err := a.DB.Query(ctx, `SELECT id,teacher_id,subject,grade,title,intended_use,reviewed,revision,questions,scoring_mode FROM quiz_decks WHERE school_id=$1 AND teacher_id=$2 AND subject=$3 AND grade=$4 ORDER BY created_at,id`, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var d QuizDeck
		var b []byte
		if err = rows.Scan(&d.ID, &d.Owner, &d.Subject, &d.Grade, &d.Title, &d.IntendedUse, &d.Reviewed, &d.Revision, &b, &d.ScoringMode); err != nil {
			return nil, err
		}
		if err = json.Unmarshal(b, &d.Questions); err != nil {
			return nil, err
		}
		out = append(out, d)
	}
	return out, rows.Err()
}

func (a *App) SaveQuizDeck(ctx context.Context, u domain.User, d QuizDeck) (QuizDeck, error) {
	if !u.CanCourse("TEACHER", "") || d.Subject != u.SubjectCode() || d.Grade != u.GradeLevel() {
		return d, Forbidden
	}
	d.Title = strings.TrimSpace(d.Title)
	if d.IntendedUse == "" {
		d.IntendedUse = "PRACTICE"
	}
	modeOmitted := d.ScoringMode == ""
	if modeOmitted {
		d.ScoringMode = "WEIGHTED"
	}
	if d.ScoringMode != "WEIGHTED" && d.ScoringMode != "POINTS_10" || d.ScoringMode == "POINTS_10" && d.IntendedUse != "TEST" {
		return d, Fail(400, "VALIDATION", "Cách phân bổ điểm không hợp lệ.")
	}
	if len(d.Title) < 3 || len(d.Title) > 200 || len(d.Questions) < 1 || len(d.Questions) > 50 || (d.IntendedUse != "TEST" && d.IntendedUse != "PRACTICE") {
		return d, Fail(400, "VALIDATION", "Nhập tên bộ câu hỏi, mục đích và từ 1–50 câu.")
	}
	fresh := d.ID == ""
	if fresh {
		d.ID = ID()
	}
	d.Owner = u.ID
	err := a.Change(ctx, u, "QUIZ_DECK_SAVED", d.ID, func(tx pgx.Tx) error {
		if !fresh {
			var revision int
			var previousMode string
			if err := tx.QueryRow(ctx, `SELECT revision,scoring_mode FROM quiz_decks WHERE id=$1 AND school_id=$2 AND teacher_id=$3 AND subject=$4 AND grade=$5 FOR UPDATE`, d.ID, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel()).Scan(&revision, &previousMode); err != nil {
				return Forbidden
			}
			if revision != d.Revision {
				return Fail(409, "STALE_REVISION", "Bộ câu hỏi đã thay đổi. Tải lại trước khi sửa.")
			}
			if modeOmitted {
				d.ScoringMode = previousMode
			}
			if previousMode == "POINTS_10" && d.ScoringMode != "POINTS_10" || d.ScoringMode == "POINTS_10" && d.IntendedUse != "TEST" {
				return Fail(400, "VALIDATION", "Đề thang 10 cần giữ cách phân bổ điểm đã chọn.")
			}
			d.Revision = revision + 1
		} else {
			d.Revision = 1
		}
		ids := map[string]bool{}
		stems := map[string]bool{}
		for i := range d.Questions {
			q := &d.Questions[i]
			q.Stem = strings.TrimSpace(q.Stem)
			q.Position = i
			for j := range q.Choices {
				q.Choices[j] = strings.TrimSpace(q.Choices[j])
			}
			if q.ID == "" {
				q.ID = ID()
			}
			key := strings.ToLower(q.Stem)
			if ids[q.ID] || stems[key] {
				return Fail(400, "VALIDATION", "Bộ câu hỏi không được lặp câu.")
			}
			ids[q.ID] = true
			stems[key] = true
			if err := q.Validate(); err != nil {
				return Fail(400, "VALIDATION", err.Error())
			}
			if d.IntendedUse == "PRACTICE" && q.EffectiveKind() == domain.EssayQuestion {
				return Fail(400, "VALIDATION", "Bài ôn phản hồi ngay chỉ dùng câu tự chấm. Tự luận thuộc đề kiểm tra.")
			}
			if len(q.Explanation) > 4000 {
				return Fail(400, "VALIDATION", "Giải thích tối đa 4000 ký tự.")
			}
			if q.Origin == "" {
				q.Origin = "MANUAL"
			}
			if q.Origin != "MANUAL" && q.Origin != "AI" {
				return Fail(400, "VALIDATION", "Nguồn câu hỏi không hợp lệ.")
			}
			if q.Origin == "AI" && len(q.SourceIDs) == 0 {
				return Fail(400, "VALIDATION", "Câu hỏi AI cần nguồn đã xuất bản.")
			}
			for _, source := range q.SourceIDs {
				var scoped bool
				if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id LEFT JOIN knowledge_documents sd ON sd.id=v.document_id JOIN knowledge_units k ON (k.lesson_id=c.lesson_id OR (sd.shared AND EXISTS(SELECT 1 FROM chunks lc JOIN knowledge_versions lv ON lv.id=lc.version_id WHERE lc.lesson_id=k.lesson_id AND lv.school_id=v.school_id AND lv.subject=v.subject AND lv.grade=v.grade AND lv.book_series=v.book_series AND lv.active AND lv.status='PUBLISHED'))) WHERE c.id=$1 AND k.id=$2 AND v.school_id=$3 AND v.subject=$4 AND v.grade=$5 AND v.status='PUBLISHED' AND v.active)`, source, q.UnitID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&scoped); err != nil {
					return err
				}
				if !scoped {
					return Fail(400, "VALIDATION", "Nguồn không thuộc bài học đã xuất bản.")
				}
			}
			q.BankVersionID = ""
			var valid bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM knowledge_units k JOIN lessons l ON l.id=k.lesson_id WHERE k.id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4)`, q.UnitID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&valid); err != nil {
				return err
			}
			if !valid {
				return Forbidden
			}
		}
		if d.Reviewed && d.ScoringMode == "POINTS_10" && !domain.TotalTenPoints(d.Questions) {
			return Fail(400, "VALIDATION", "Phân bổ đủ 10 điểm trước khi duyệt đề.")
		}
		if fresh {
			_, err := tx.Exec(ctx, `INSERT INTO quiz_decks(id,school_id,teacher_id,subject,grade,title,intended_use,reviewed,questions,scoring_mode) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, d.ID, u.SchoolID, u.ID, d.Subject, d.Grade, d.Title, d.IntendedUse, d.Reviewed, JSON(d.Questions), d.ScoringMode)
			return err
		}
		_, err := tx.Exec(ctx, `UPDATE quiz_decks SET title=$2,intended_use=$3,reviewed=$4,questions=$5,revision=$6,scoring_mode=$7 WHERE id=$1`, d.ID, d.Title, d.IntendedUse, d.Reviewed, JSON(d.Questions), d.Revision, d.ScoringMode)
		return err
	})
	return d, err
}

func (a *App) QuizDeliveries(ctx context.Context, u domain.User) ([]map[string]any, error) {
	teacher := u.CanCourse("TEACHER", "")
	if !teacher && !u.CanCourse("STUDENT", "") {
		return nil, Forbidden
	}
	rows, err := Rows(ctx, a.DB, `SELECT d.*,t.name teacher_name,c.name class_name FROM quiz_deliveries d JOIN users t ON t.id=d.teacher_id JOIN classes c ON c.id=d.class_id WHERE d.school_id=$1 AND d.subject=$3 AND d.grade=$4 AND (($5 AND d.teacher_id=$2 AND EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=$2 AND a.role='TEACHER' AND a.class_id=d.class_id AND a.subject=d.subject)) OR (NOT $5 AND EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=$2 AND a.role='STUDENT' AND a.class_id=d.class_id AND a.subject=d.subject))) ORDER BY d.created_at,d.id`, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel(), teacher)
	if err != nil {
		return nil, err
	}
	for _, d := range rows {
		var qs []domain.Question
		if err = json.Unmarshal(JSON(d["questions"]), &qs); err != nil {
			return nil, err
		}
		if teacher {
			d["questions"] = qs
		} else {
			safe := []map[string]any{}
			for _, q := range qs {
				safe = append(safe, publicQuestion(q))
			}
			d["questions"] = safe
		}
		d["classIds"] = []string{stringValue(d, "class_id")}
		d["type"] = "PRACTICE"
		d["teacherName"] = d["teacher_name"]
		d["className"] = d["class_name"]
	}
	return rows, nil
}

type QuizDeliveryInput struct {
	DeckID   string   `json:"deckId"`
	ClassIDs []string `json:"classIds"`
	Type     string   `json:"type"`
}

func (a *App) DeliverQuiz(ctx context.Context, u domain.User, in QuizDeliveryInput) error {
	if !u.CanCourse("TEACHER", "") {
		return Forbidden
	}
	if in.Type != "PRACTICE" || len(in.ClassIDs) < 1 || len(in.ClassIDs) > 50 {
		return Fail(400, "VALIDATION", "Chọn từ 1–50 lớp để giao bài ôn.")
	}
	seen := map[string]bool{}
	for _, class := range in.ClassIDs {
		if class == "" || !u.CanCourse("TEACHER", class) {
			return Forbidden
		}
		if seen[class] {
			return Fail(400, "VALIDATION", "Danh sách lớp không được trùng.")
		}
		seen[class] = true
	}
	return a.Change(ctx, u, "QUIZ_DELIVERED", in.DeckID, func(tx pgx.Tx) error {
		if !u.CanCourse("TEACHER", in.ClassIDs[0]) {
			return Forbidden
		}
		d, err := One(ctx, tx, `SELECT * FROM quiz_decks WHERE id=$1 AND school_id=$2 AND teacher_id=$3 AND subject=$4 AND grade=$5 FOR SHARE`, in.DeckID, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return Forbidden
		}
		if d["reviewed"] != true || d["intended_use"] != "PRACTICE" {
			return Fail(409, "NOT_REVIEWED", "Chọn bộ ôn tập đã duyệt.")
		}
		var qs []domain.Question
		if err = json.Unmarshal(JSON(d["questions"]), &qs); err != nil {
			return err
		}
		if err = a.validateDeckSources(ctx, tx, u, qs); err != nil {
			return err
		}
		for _, class := range in.ClassIDs {
			if _, err = tx.Exec(ctx, `INSERT INTO quiz_deliveries(id,deck_id,school_id,teacher_id,class_id,subject,grade,title,questions) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`, ID(), in.DeckID, u.SchoolID, u.ID, class, u.SubjectCode(), u.GradeLevel(), d["title"], d["questions"]); err != nil {
				return err
			}
		}
		return nil
	})
}

func (a *App) validateDeckSources(ctx context.Context, tx pgx.Tx, u domain.User, qs []domain.Question) error {
	for _, q := range qs {
		if q.Origin != "AI" {
			continue
		}
		if len(q.SourceIDs) == 0 {
			return Fail(409, "KNOWLEDGE_NOT_PUBLISHED", "Câu hỏi AI chưa có nguồn đã xuất bản.")
		}
		for _, id := range q.SourceIDs {
			var ok bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id LEFT JOIN knowledge_documents sd ON sd.id=v.document_id JOIN knowledge_units k ON (k.lesson_id=c.lesson_id OR (sd.shared AND EXISTS(SELECT 1 FROM chunks lc JOIN knowledge_versions lv ON lv.id=lc.version_id WHERE lc.lesson_id=k.lesson_id AND lv.school_id=v.school_id AND lv.subject=v.subject AND lv.grade=v.grade AND lv.book_series=v.book_series AND lv.active AND lv.status='PUBLISHED'))) WHERE c.id=$1 AND k.id=$2 AND v.school_id=$3 AND v.subject=$4 AND v.grade=$5 AND v.active AND v.status='PUBLISHED')`, id, q.UnitID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&ok); err != nil {
				return err
			}
			if !ok {
				return Fail(409, "KNOWLEDGE_NOT_PUBLISHED", "Nguồn của câu hỏi AI đã thay đổi. Thầy cô kiểm tra lại trước khi giao bài.")
			}
		}
	}
	return nil
}
func (a *App) CloseQuizDelivery(ctx context.Context, u domain.User, id string) error {
	return a.Change(ctx, u, "QUIZ_DELIVERY_CLOSED", id, func(tx pgx.Tx) error {
		d, err := One(ctx, tx, `SELECT class_id FROM quiz_deliveries WHERE id=$1 AND school_id=$2 AND teacher_id=$3 AND subject=$4 AND grade=$5 FOR UPDATE`, id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return Forbidden
		}
		if !u.CanCourse("TEACHER", stringValue(d, "class_id")) {
			return Forbidden
		}
		_, err = tx.Exec(ctx, "UPDATE quiz_deliveries SET open=false WHERE id=$1", id)
		return err
	})
}

type QuizAttemptInput struct {
	RunID      string                             `json:"runId"`
	DeliveryID string                             `json:"deliveryId"`
	RequestID  string                             `json:"requestId"`
	Answers    map[string]int                     `json:"answers"`
	Selections map[string][]int                   `json:"selections"`
	Responses  map[string]domain.QuestionResponse `json:"responses,omitempty"`
}

func (a *App) QuizAttempts(ctx context.Context, u domain.User) ([]map[string]any, error) {
	teacher := u.CanCourse("TEACHER", "")
	if !teacher && !u.CanCourse("STUDENT", "") {
		return nil, Forbidden
	}
	rows, err := Rows(ctx, a.DB, `SELECT a.id,a.delivery_id "deliveryId",a.student_id "studentId",s.name "studentName",a.score,a.total,a.answers,a.selections,a.responses,a.partial_count "partialCount",a.mode,d.questions,a.submitted_at "submittedAt",r.id "runId" FROM quiz_attempts a JOIN quiz_deliveries d ON d.id=a.delivery_id JOIN users s ON s.id=a.student_id LEFT JOIN practice_runs r ON r.attempt_id=a.id AND r.student_id=a.student_id WHERE d.school_id=$1 AND d.subject=$3 AND d.grade=$4 AND (($5 AND d.teacher_id=$2 AND EXISTS(SELECT 1 FROM effective_assignments t WHERE t.user_id=$2 AND t.role='TEACHER' AND t.class_id=d.class_id AND t.subject=d.subject)) OR (NOT $5 AND a.student_id=$2)) ORDER BY a.submitted_at,a.id`, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel(), teacher)
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		if err := addPracticeCounts(row); err != nil {
			return nil, err
		}
	}
	if !teacher {
		testing, e := assessmentBlocksPractice(ctx, a.DB, u, "")
		if e != nil {
			return nil, e
		}
		if testing {
			for _, row := range rows {
				delete(row, "questions")
			}
		}
	}
	return rows, nil
}
func (a *App) SubmitQuiz(ctx context.Context, u domain.User, in QuizAttemptInput) (map[string]any, error) {
	if !u.CanCourse("STUDENT", "") {
		return nil, Forbidden
	}
	if len(in.RequestID) < 8 || len(in.RequestID) > 100 {
		return nil, Fail(400, "VALIDATION", "Mã lượt làm không hợp lệ.")
	}
	var result map[string]any
	err := a.Change(ctx, u, "QUIZ_SUBMITTED", in.DeliveryID, func(tx pgx.Tx) error {
		// Serialize retries from this student, including requests targeting different deliveries.
		if _, err := tx.Exec(ctx, "SELECT id FROM users WHERE id=$1 FOR UPDATE", u.ID); err != nil {
			return err
		}
		d, err := One(ctx, tx, `SELECT * FROM quiz_deliveries WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR SHARE`, in.DeliveryID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return Forbidden
		}
		if !u.CanCourse("STUDENT", stringValue(d, "class_id")) {
			return Forbidden
		}
		var qs []domain.Question
		if err = json.Unmarshal(JSON(d["questions"]), &qs); err != nil {
			return err
		}
		mode := "STUDY"
		if in.RunID != "" {
			run, e := One(ctx, tx, `SELECT * FROM practice_runs WHERE id=$1 AND student_id=$2 AND delivery_id=$3 FOR UPDATE`, in.RunID, u.ID, in.DeliveryID)
			if e != nil {
				return Forbidden
			}
			if run["request_id"] != in.RequestID {
				return Fail(409, "REQUEST_REUSED", "Mã lượt làm không khớp.")
			}
			if run["state"] == "ABANDONED" {
				return InvalidState
			}
			mode = stringValue(run, "mode")
		} else {
			var active bool
			if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM practice_runs WHERE student_id=$1 AND state='ACTIVE')`, u.ID).Scan(&active); err != nil {
				return err
			}
			if active {
				return Fail(409, "ACTIVE_ASSESSMENT", "Nộp đúng lượt đang làm hoặc thoát lượt trước.")
			}
		}
		if err = validateQuizResponses(qs, in.Answers, in.Selections, in.Responses, mode == "SELF_TEST"); err != nil {
			return err
		}
		testing, e := assessmentBlocksPractice(ctx, tx, u, in.RunID)
		if e != nil {
			return e
		}
		if testing {
			return practiceDuringAssessment
		}
		previous, err := Rows(ctx, tx, "SELECT id,delivery_id,score,total,answers,selections,responses,partial_count FROM quiz_attempts WHERE student_id=$1 AND request_id=$2", u.ID, in.RequestID)
		if err != nil {
			return err
		}
		if len(previous) > 0 {
			var stored map[string]int
			if err = json.Unmarshal(JSON(previous[0]["answers"]), &stored); err != nil {
				return err
			}
			var storedSelections map[string][]int
			if err = json.Unmarshal(JSON(previous[0]["selections"]), &storedSelections); err != nil {
				return err
			}
			var storedResponses map[string]domain.QuestionResponse
			if err = json.Unmarshal(JSON(previous[0]["responses"]), &storedResponses); err != nil {
				return err
			}
			if previous[0]["delivery_id"] != in.DeliveryID || !sameAnswers(stored, in.Answers) || !sameSelections(storedSelections, in.Selections) || !sameResponses(storedResponses, in.Responses) {
				return Fail(409, "REQUEST_REUSED", "Mã lượt làm đã được sử dụng.")
			}

			result = previous[0]
			result["partialCount"] = previous[0]["partial_count"]
		} else {
			if d["open"] != true {
				return InvalidState
			}
			score := 0
			partial := 0
			for _, q := range qs {
				choice, ok := in.Answers[q.ID]
				var response *domain.QuestionResponse
				if r, present := in.Responses[q.ID]; present {
					response = &r
				}
				g := q.Evaluate(choice, in.Selections[q.ID], ok, response)
				if g.Outcome == "CORRECT" {
					score++
				}
				if g.Outcome == "PARTIAL" {
					partial++
				}
			}
			id := ID()
			if in.Selections == nil {
				in.Selections = map[string][]int{}
			}
			if _, err = tx.Exec(ctx, `INSERT INTO quiz_attempts(id,delivery_id,student_id,request_id,answers,score,total,selections,mode,responses,partial_count) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, id, in.DeliveryID, u.ID, in.RequestID, JSON(in.Answers), score, len(qs), JSON(in.Selections), mode, JSON(nonNilResponses(in.Responses)), partial); err != nil {
				return err
			}
			if in.RunID != "" {
				if _, err = tx.Exec(ctx, `UPDATE practice_runs SET state='SUBMITTED',attempt_id=$2,ended_at=now() WHERE id=$1 AND state='ACTIVE'`, in.RunID, id); err != nil {
					return err
				}
			}
			result = map[string]any{"id": id, "score": score, "total": len(qs), "partialCount": partial}
		}
		result["questions"] = qs
		result["deliveryId"] = in.DeliveryID
		result["mode"] = mode
		result["runId"] = in.RunID
		result["responses"] = nonNilResponses(in.Responses)
		result["answers"], result["selections"] = in.Answers, in.Selections
		if err := addPracticeCounts(result); err != nil {
			return err
		}
		return nil
	})
	return result, err
}
func sameAnswers(a, b map[string]int) bool {
	if len(a) != len(b) {
		return false
	}
	for k, v := range a {
		if x, ok := b[k]; !ok || x != v {
			return false
		}
	}
	return true
}
