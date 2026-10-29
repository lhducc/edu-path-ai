package app

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"math/big"
	"time"

	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

type AssessmentInput struct {
	Title     string            `json:"title"`
	ClassID   string            `json:"classId"`
	Duration  int               `json:"durationSeconds"`
	Questions []domain.Question `json:"questions"`
}

func (a *App) SaveAssessment(ctx context.Context, u domain.User, id string, in AssessmentInput) (string, error) {
	if err := require(u, "TEACHER", in.ClassID); err != nil {
		return "", err
	}
	if len(in.Title) < 3 || len(in.Title) > 200 || in.Duration < 60 || in.Duration > 10800 || len(in.Questions) > 50 {
		return "", Fail(400, "VALIDATION", "Điền tên bài, thời gian 1–180 phút và tối đa 50 câu.")
	}
	fresh := id == ""
	if fresh {
		id = ID()
	}
	err := a.Change(ctx, u, "ASSESSMENT_DRAFT_SAVED", id, func(tx pgx.Tx) error {
		if fresh {
			if _, err := tx.Exec(ctx, "INSERT INTO assessments(id,school_id,teacher_id,class_id,title,duration_seconds,subject,grade) VALUES($1,$2,$3,$4,$5,$6,$7,$8)", id, u.SchoolID, u.ID, in.ClassID, in.Title, in.Duration, u.SubjectCode(), u.GradeLevel()); err != nil {
				return err
			}
		} else {
			var owner, state string
			if err := tx.QueryRow(ctx, "SELECT teacher_id,status FROM assessments WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR UPDATE", id, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&owner, &state); err != nil {
				return err
			}
			if owner != u.ID {
				return Forbidden
			}
			if state != "DRAFT" && state != "REVIEW_READY" {
				return InvalidState
			}
			if _, err := tx.Exec(ctx, "UPDATE assessments SET title=$2,duration_seconds=$3,class_id=$4,status='DRAFT' WHERE id=$1", id, in.Title, in.Duration, in.ClassID); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, "DELETE FROM questions WHERE assessment_id=$1", id); err != nil {
				return err
			}
		}
		for i, q := range in.Questions {
			if q.BankVersionID != "" {
				var err error
				q, err = bankQuestion(ctx, tx, u, q.BankVersionID, in.ClassID)
				if err != nil {
					return err
				}
			}
			if err := q.Validate(); err != nil {
				return Fail(400, "VALIDATION", err.Error())
			}
			var valid bool
			if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM knowledge_units k JOIN lessons l ON l.id=k.lesson_id WHERE k.id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4)", q.UnitID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&valid); err != nil {
				return err
			}
			if !valid {
				return Forbidden
			}
			if q.Origin == "" {
				q.Origin = "MANUAL"
			}
			if q.Origin != "MANUAL" && q.Origin != "AI" {
				return Fail(400, "VALIDATION", "Nguồn câu hỏi không hợp lệ.")
			}
			if q.Origin == "AI" && len(q.SourceIDs) == 0 {
				return Fail(400, "VALIDATION", "Câu hỏi AI cần nguồn kiến thức.")
			}
			for _, source := range q.SourceIDs {
				var scoped bool
				if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id LEFT JOIN knowledge_documents sd ON sd.id=v.document_id JOIN knowledge_units k ON (k.lesson_id=c.lesson_id OR (sd.shared AND EXISTS(SELECT 1 FROM chunks lc JOIN knowledge_versions lv ON lv.id=lc.version_id WHERE lc.lesson_id=k.lesson_id AND lv.school_id=v.school_id AND lv.subject=v.subject AND lv.grade=v.grade AND lv.book_series=v.book_series AND lv.active AND lv.status='PUBLISHED'))) WHERE c.id=$1 AND k.id=$2 AND v.school_id=$3 AND v.subject=$4 AND v.grade=$5 AND v.status='PUBLISHED' AND v.active)`, source, q.UnitID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&scoped); err != nil {
					return err
				}
				if !scoped {
					return Fail(400, "VALIDATION", "Nguồn câu hỏi không thuộc bài học đã được xuất bản.")
				}
			}
			if _, err := tx.Exec(ctx, "INSERT INTO questions(id,assessment_id,unit_id,stem,choices,correct,explanation,weight,difficulty,origin,source_ids,position,bank_version_id,shuffle_safe,group_id,correct_answers,kind,content) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NULLIF($13,''),$14,$15,$16,$17,$18)", ID(), id, q.UnitID, q.Stem, JSON(questionChoices(q)), q.Correct, q.Explanation, q.Weight, q.Difficulty, q.Origin, JSON(q.SourceIDs), i, q.BankVersionID, q.ShuffleSafe, q.GroupID, JSON(nonNilChoices(q.CorrectAnswers)), q.EffectiveKind(), storedQuestionContent(q)); err != nil {
				return err
			}
		}
		return nil
	})
	return id, err
}
func questions(ctx context.Context, q Queryer, id string) ([]domain.Question, error) {
	rows, err := q.Query(ctx, "SELECT id,unit_id,stem,choices,correct,explanation,weight,difficulty,source_ids,position,origin,COALESCE(bank_version_id,''),shuffle_safe,group_id,correct_answers,kind,content FROM questions WHERE assessment_id=$1 ORDER BY position", id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []domain.Question{}
	for rows.Next() {
		var v domain.Question
		var choices, sources, correctAnswers, content []byte
		if err = rows.Scan(&v.ID, &v.UnitID, &v.Stem, &choices, &v.Correct, &v.Explanation, &v.Weight, &v.Difficulty, &sources, &v.Position, &v.Origin, &v.BankVersionID, &v.ShuffleSafe, &v.GroupID, &correctAnswers, &v.Kind, &content); err != nil {
			return nil, err
		}
		if err = readQuestionContent(&v, content); err != nil {
			return nil, err
		}
		if err = json.Unmarshal(choices, &v.Choices); err != nil {
			return nil, err
		}
		json.Unmarshal(sources, &v.SourceIDs)
		if err = json.Unmarshal(correctAnswers, &v.CorrectAnswers); err != nil {
			return nil, err
		}
		out = append(out, v)
	}
	return out, rows.Err()
}
func (a *App) Assessment(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	m, err := One(ctx, a.DB, "SELECT * FROM assessments WHERE id=$1 AND school_id=$2 AND subject=$3", id, u.SchoolID, u.SubjectCode())
	if err != nil {
		return nil, err
	}
	if err = require(u, "TEACHER", stringValue(m, "class_id")); err != nil {
		return nil, err
	}
	if stringValue(m, "teacher_id") != u.ID {
		return nil, Forbidden
	}
	q, err := questions(ctx, a.DB, id)
	m["questions"] = q
	return m, err
}
func (a *App) PublishAssessment(ctx context.Context, u domain.User, id string) error {
	return a.Change(ctx, u, "ASSESSMENT_PUBLISHED", id, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, "SELECT * FROM assessments WHERE id=$1 AND school_id=$2 AND subject=$3 FOR UPDATE", id, u.SchoolID, u.SubjectCode())
		if err != nil {
			return err
		}
		if stringValue(m, "teacher_id") != u.ID {
			return Forbidden
		}
		if err = require(u, "TEACHER", stringValue(m, "class_id")); err != nil {
			return err
		}
		if stringValue(m, "status") != "DRAFT" {
			return InvalidState
		}
		q, err := questions(ctx, tx, id)
		if err != nil {
			return err
		}
		if len(q) == 0 {
			return Fail(400, "VALIDATION", "Thêm ít nhất một câu hỏi trước khi xuất bản.")
		}
		if _, err = tx.Exec(ctx, "UPDATE assessments SET status='REVIEW_READY' WHERE id=$1", id); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, "UPDATE assessments SET status='PUBLISHED' WHERE id=$1", id)
		return err
	})
}
func (a *App) OpenSession(ctx context.Context, u domain.User, id string) (string, error) {
	session := ID()
	n, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		return "", err
	}
	code := n.Int64() + 100000
	err = a.Change(ctx, u, "WAITING_ROOM_OPENED", session, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, "SELECT * FROM assessments WHERE id=$1 AND school_id=$2 AND subject=$3 FOR SHARE", id, u.SchoolID, u.SubjectCode())
		if err != nil {
			return err
		}
		if stringValue(m, "teacher_id") != u.ID {
			return Forbidden
		}
		if err = require(u, "TEACHER", stringValue(m, "class_id")); err != nil {
			return err
		}
		if stringValue(m, "status") != "PUBLISHED" {
			return InvalidState
		}
		_, err = tx.Exec(ctx, "INSERT INTO test_sessions(id,assessment_id,join_code,state) VALUES($1,$2,$3,'WAITING_ROOM')", session, id, formatCode(code))
		return err
	})
	return session, err
}
func formatCode(n int64) string {
	b := make([]byte, 6)
	for i := 5; i >= 0; i-- {
		b[i] = byte('0' + n%10)
		n /= 10
	}
	return string(b)
}
func (a *App) Join(ctx context.Context, u domain.User, code string) (string, error) {
	var session string
	err := a.Change(ctx, u, "SESSION_ENTRY_REQUESTED", code, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, `SELECT s.id,s.state,s.end_at,a.class_id FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id WHERE s.join_code=$1 AND a.school_id=$2 AND a.subject=$3 AND a.grade=$4 FOR UPDATE OF s`, code, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		if err = require(u, "STUDENT", stringValue(m, "class_id")); err != nil {
			return err
		}
		var version int
		if err = tx.QueryRow(ctx, "SELECT token_version FROM users WHERE id=$1 AND active FOR UPDATE", u.ID).Scan(&version); err != nil {
			return Forbidden
		}
		var enrolled bool
		if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM effective_assignments WHERE user_id=$1 AND role='STUDENT' AND class_id=$2 AND subject=$3)", u.ID, m["class_id"], u.SubjectCode()).Scan(&enrolled); err != nil {
			return err
		}
		if version != u.TokenVersion || !enrolled {
			return Forbidden
		}
		session = stringValue(m, "id")
		var eligible bool
		if err = tx.QueryRow(ctx, `SELECT NOT EXISTS(SELECT 1 FROM classroom_tests t WHERE t.session_id=$1) OR EXISTS(SELECT 1 FROM classroom_tests t JOIN classroom_roster r ON r.test_id=t.id WHERE t.session_id=$1 AND r.student_id=$2)`, session, u.ID).Scan(&eligible); err != nil {
			return err
		}
		if !eligible {
			return Forbidden
		}
		var joined bool
		if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM participants WHERE session_id=$1 AND student_id=$2)", session, u.ID).Scan(&joined); err != nil {
			return err
		}
		if joined {
			return nil
		}
		if stringValue(m, "state") == "IN_PROGRESS" && time.Now().Before(asTime(m["end_at"])) {
			_, err = tx.Exec(ctx, "INSERT INTO session_admissions(session_id,student_id) VALUES($1,$2) ON CONFLICT DO NOTHING", session, u.ID)
			return err
		}
		if stringValue(m, "state") != "WAITING_ROOM" {
			return Fail(409, "ROOM_UNAVAILABLE", "Phòng chưa mở hoặc đã kết thúc. Em không thể tham gia lúc này.")
		}
		_, err = tx.Exec(ctx, "INSERT INTO participants(session_id,student_id) VALUES($1,$2) ON CONFLICT DO NOTHING", session, u.ID)
		return err
	})
	return session, err
}
func (a *App) sessionScope(ctx context.Context, q Queryer, u domain.User, id string, lock bool) (map[string]any, bool, error) {
	sql := `SELECT s.*,a.title,a.class_id,a.school_id,a.teacher_id,a.duration_seconds,a.subject,a.grade FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id WHERE s.id=$1 AND a.school_id=$2 AND a.subject=$3 AND a.grade=$4`
	if lock {
		sql += " FOR UPDATE OF s"
	}
	m, err := One(ctx, q, sql, id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, false, err
	}
	teacher := u.ID == stringValue(m, "teacher_id") && u.CanCourse("TEACHER", stringValue(m, "class_id"))
	if teacher {
		return m, true, nil
	}
	if err = require(u, "STUDENT", stringValue(m, "class_id")); err != nil {
		return nil, false, err
	}
	var joined bool
	if err = q.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM participants WHERE session_id=$1 AND student_id=$2)", id, u.ID).Scan(&joined); err != nil {
		return nil, false, err
	}
	if !joined {
		return nil, false, Forbidden
	}
	return m, false, nil
}
func (a *App) Session(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	m, teacher, err := a.sessionScope(ctx, a.DB, u, id, false)
	if err != nil {
		return a.admissionStatus(ctx, u, id, err)
	}
	m["server_now"] = time.Now().UTC()
	if teacher {
		p, err := Rows(ctx, a.DB, "SELECT p.student_id,u.name,p.joined_at,p.submitted_at,(SELECT count(*) FROM suspicious_events e WHERE e.session_id=p.session_id AND e.student_id=p.student_id) event_count FROM participants p JOIN users u ON u.id=p.student_id WHERE p.session_id=$1 ORDER BY p.joined_at", id)
		if err != nil {
			return nil, err
		}
		m["participants"] = p
		requests, err := Rows(ctx, a.DB, `SELECT r.student_id,u.name,u.username,r.requested_at FROM session_admissions r JOIN users u ON u.id=r.student_id WHERE r.session_id=$1 AND r.status='PENDING' ORDER BY r.requested_at,r.student_id`, id)
		if err != nil {
			return nil, err
		}
		m["late_requests"] = requests
		return m, nil
	}
	if _, err = a.DB.Exec(ctx, "UPDATE participants SET last_seen=now() WHERE session_id=$1 AND student_id=$2", id, u.ID); err != nil {
		return nil, err
	}
	p, err := One(ctx, a.DB, "SELECT submitted_at,score,max_score,auto_score,auto_max_score,pending_count FROM participants WHERE session_id=$1 AND student_id=$2", id, u.ID)
	if err != nil {
		return nil, err
	}
	m["submitted_at"] = p["submitted_at"]
	submitted := p["submitted_at"] != nil
	reviewAllowed := submitted && m["review_released_at"] != nil && stringValue(m, "state") == "COMPLETED"
	if submitted {
		m["score"] = p["score"]
		m["max_score"] = p["max_score"]
		m["auto_score"], m["auto_max_score"], m["pending_count"] = p["auto_score"], p["auto_max_score"], p["pending_count"]
	}
	delete(m, "join_code")
	if stringValue(m, "state") == "WAITING_ROOM" || stringValue(m, "state") == "CANCELLED" {
		return m, nil
	}
	q, err := a.deliveredQuestions(ctx, a.DB, m, u.ID)
	if err != nil {
		return nil, err
	}
	safe := []map[string]any{}
	for _, v := range q {
		item := publicQuestion(v)
		safe = append(safe, item)
	}
	m["questions"] = safe
	ans, err := Rows(ctx, a.DB, "SELECT question_id,choice,selected_choices,response,revision,saved_at FROM answers WHERE session_id=$1 AND student_id=$2", id, u.ID)
	if err != nil {
		return nil, err
	}
	canonical, err := questions(ctx, a.DB, stringValue(m, "assessment_id"))
	if err != nil {
		return nil, err
	}
	selected := map[string]int{}
	multiple := map[string][]int{}
	responses := map[string]domain.QuestionResponse{}
	for _, v := range ans {
		if v["response"] != nil {
			var response domain.QuestionResponse
			if err = json.Unmarshal(JSON(v["response"]), &response); err != nil {
				return nil, err
			}
			response, err = translateResponse(canonical, q, stringValue(v, "question_id"), response)
			if err != nil {
				return nil, err
			}
			v["response"] = response
			responses[stringValue(v, "question_id")] = response
		}
		var values []int
		if err = json.Unmarshal(JSON(v["selected_choices"]), &values); err != nil {
			return nil, err
		}
		if len(values) > 0 {
			values, err = translateSelections(canonical, q, stringValue(v, "question_id"), values)
			if err != nil {
				return nil, err
			}
			v["selected_choices"] = values
			multiple[stringValue(v, "question_id")] = values
		}
		if v["choice"] != nil {
			choice, e := translateChoice(canonical, q, stringValue(v, "question_id"), intValue(v, "choice"))
			if e != nil {
				return nil, e
			}
			v["choice"] = choice
			selected[stringValue(v, "question_id")] = choice
		}
	}
	m["answers"] = ans
	if submitted {
		graded, err := Rows(ctx, a.DB, "SELECT question_id,score::float8 score,comment FROM essay_grades WHERE session_id=$1 AND student_id=$2", id, u.ID)
		if err != nil {
			return nil, err
		}
		scores := map[string]float64{}
		comments := map[string]string{}
		for _, g := range graded {
			qid := stringValue(g, "question_id")
			scores[qid] = numberValue(g["score"])
			comments[qid] = stringValue(g, "comment")
		}
		result := examResultGraded(q, selected, multiple, responses, scores)
		if !reviewAllowed {
			result.Questions = []studentExamQuestionResult{}
		}
		m["result"] = result
		m["questions"] = []map[string]any{}
		m["answers"] = []map[string]any{}
		if reviewAllowed {
			review := []map[string]any{}
			for _, question := range q {
				keys := question.CorrectAnswers
				if len(keys) == 0 {
					keys = []int{question.Correct}
				}
				chosen := multiple[question.ID]
				if value, ok := selected[question.ID]; ok {
					chosen = []int{value}
				}
				item := publicQuestion(question)
				item["explanation"] = question.Explanation
				item["response"] = responses[question.ID]
				switch question.EffectiveKind() {
				case domain.ChoiceQuestion:
					item["correctChoices"] = keys
					item["selectedChoices"] = nonNilChoices(chosen)
				case domain.TrueFalseQuestion:
					item["statements"] = question.Statements
				case domain.ShortAnswerQuestion:
					item["acceptedAnswers"] = question.AcceptedAnswers
				case domain.MatchingQuestion:
					item["correctMatches"] = question.CorrectMatches
				case domain.EssayQuestion:
					item["earned"], item["possible"], item["teacherComment"] = scores[question.ID], question.Weight, comments[question.ID]
				}
				review = append(review, item)
			}
			m["review"] = review
		}
	}
	return m, err
}
func (a *App) SessionAction(ctx context.Context, u domain.User, id, action string) error {
	return a.Change(ctx, u, "SESSION_"+action, id, func(tx pgx.Tx) error {
		m, teacher, err := a.sessionScope(ctx, tx, u, id, true)
		if err != nil {
			return err
		}
		if !teacher {
			return Forbidden
		}
		switch action {
		case "start":
			if stringValue(m, "state") == "IN_PROGRESS" {
				return nil
			}
			if stringValue(m, "state") != "WAITING_ROOM" {
				return InvalidState
			}
			_, err = tx.Exec(ctx, "UPDATE test_sessions SET state='IN_PROGRESS',started_at=now(),end_at=now()+make_interval(secs=>$2) WHERE id=$1", id, intValue(m, "duration_seconds"))
			return err
		case "close":
			if state := stringValue(m, "state"); state == "COMPLETED" || state == "GRADING" {
				return nil
			}
			if stringValue(m, "state") != "IN_PROGRESS" {
				return InvalidState
			}
			return a.closeSession(ctx, tx, m)
		case "release":
			if stringValue(m, "state") != "COMPLETED" {
				return InvalidState
			}
			_, err = tx.Exec(ctx, "UPDATE test_sessions SET released_at=COALESCE(released_at,now()) WHERE id=$1", id)
			return err
		case "allow-review":
			if stringValue(m, "state") != "COMPLETED" {
				return InvalidState
			}
			_, err = tx.Exec(ctx, "UPDATE test_sessions SET review_released_at=COALESCE(review_released_at,now()) WHERE id=$1", id)
			return err
		}
		return InvalidState
	})
}

type AnswerInput struct {
	Choice          int                      `json:"choice"`
	SelectedChoices []int                    `json:"selectedChoices,omitempty"`
	Revision        int64                    `json:"revision"`
	Response        *domain.QuestionResponse `json:"response,omitempty"`
}

func (a *App) SaveAnswer(ctx context.Context, u domain.User, id, qid string, in AnswerInput) error {
	if in.Choice < 0 || in.Choice > 25 || in.Revision < 1 {
		return Fail(400, "VALIDATION", "Đáp án không hợp lệ.")
	}
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	m, teacher, err := a.sessionScope(ctx, tx, u, id, true)
	if err != nil {
		return err
	}
	if teacher {
		return Forbidden
	}
	var submitted *time.Time
	if err = tx.QueryRow(ctx, "SELECT submitted_at FROM participants WHERE session_id=$1 AND student_id=$2 FOR UPDATE", id, u.ID).Scan(&submitted); err != nil {
		return err
	}
	if !domain.AcceptAnswer(stringValue(m, "state"), asTime(m["end_at"]), submitted != nil, time.Now()) {
		return Fail(409, "SESSION_EXPIRED", "Bài đã nộp hoặc thời gian làm bài đã kết thúc.")
	}
	var belongs bool
	if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM questions WHERE id=$1 AND assessment_id=$2)", qid, m["assessment_id"]).Scan(&belongs); err != nil {
		return err
	}
	if !belongs {
		return Forbidden
	}
	delivered, err := a.deliveredQuestions(ctx, tx, m, u.ID)
	if err != nil {
		return err
	}
	canonical, err := questions(ctx, tx, stringValue(m, "assessment_id"))
	if err != nil {
		return err
	}
	var single, responseValue any
	for _, q := range delivered {
		if q.ID == qid {
			if q.EffectiveKind() != domain.ChoiceQuestion {
				if in.Response == nil || in.Choice != 0 || len(in.SelectedChoices) > 0 {
					return Fail(400, "VALIDATION", "Câu này cần trả lời theo đúng dạng câu hỏi.")
				}
				if e := q.ValidateResponse(in.Response); e != nil {
					return Fail(400, "VALIDATION", e.Error())
				}
				translated, e := translateResponse(delivered, canonical, qid, *in.Response)
				if e != nil {
					return e
				}
				responseValue = JSON(translated)
				continue
			}
			if in.Response != nil {
				return Fail(400, "VALIDATION", "Câu trắc nghiệm cần chọn đáp án.")
			}
			if len(q.CorrectAnswers) > 0 {
				if !validSelection(in.SelectedChoices, len(q.Choices)) {
					return Fail(400, "VALIDATION", "Các đáp án đã chọn không hợp lệ.")
				}
				in.SelectedChoices, err = translateSelections(delivered, canonical, qid, in.SelectedChoices)
			} else {
				if len(in.SelectedChoices) > 0 {
					return Fail(400, "VALIDATION", "Câu này chỉ chọn một đáp án.")
				}
				in.Choice, err = translateChoice(delivered, canonical, qid, in.Choice)
				single = in.Choice
			}
		}
	}
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `INSERT INTO answers(session_id,student_id,question_id,choice,revision,selected_choices,response) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(session_id,student_id,question_id) DO UPDATE SET choice=EXCLUDED.choice,selected_choices=EXCLUDED.selected_choices,response=EXCLUDED.response,revision=EXCLUDED.revision,saved_at=now() WHERE answers.revision<EXCLUDED.revision`, id, u.ID, qid, single, in.Revision, JSON(nonNilChoices(in.SelectedChoices)), responseValue)
	if err != nil {
		return err
	}
	return tx.Commit(ctx)
}
func (a *App) grade(ctx context.Context, tx pgx.Tx, m map[string]any, student string) error {
	var submitted *time.Time
	if err := tx.QueryRow(ctx, "SELECT submitted_at FROM participants WHERE session_id=$1 AND student_id=$2 FOR UPDATE", m["id"], student).Scan(&submitted); err != nil {
		return err
	}
	if submitted != nil {
		return nil
	}
	q, err := questions(ctx, tx, stringValue(m, "assessment_id"))
	if err != nil {
		return err
	}
	answers, err := Rows(ctx, tx, "SELECT question_id,choice,selected_choices,response FROM answers WHERE session_id=$1 AND student_id=$2", m["id"], student)
	if err != nil {
		return err
	}
	selected := map[string]int{}
	multiple := map[string][]int{}
	responses := map[string]domain.QuestionResponse{}
	for _, ans := range answers {
		if ans["response"] != nil {
			var response domain.QuestionResponse
			if err = json.Unmarshal(JSON(ans["response"]), &response); err != nil {
				return err
			}
			responses[stringValue(ans, "question_id")] = response
		}
		if ans["choice"] != nil {
			selected[stringValue(ans, "question_id")] = intValue(ans, "choice")
		}
		var values []int
		if err = json.Unmarshal(JSON(ans["selected_choices"]), &values); err != nil {
			return err
		}
		multiple[stringValue(ans, "question_id")] = values
	}
	earned, max, pending := domain.GradeResponses(q, selected, multiple, responses)
	total := max
	for _, v := range q {
		if v.EffectiveKind() == domain.EssayQuestion {
			total += v.Weight
			continue
		}
		choice, ok := selected[v.ID]
		var response *domain.QuestionResponse
		if r, present := responses[v.ID]; present {
			response = &r
		}
		score := v.Evaluate(choice, multiple[v.ID], ok, response).Earned
		if _, err = tx.Exec(ctx, "INSERT INTO mastery_evidence(student_id,question_id,session_id,unit_id,earned,possible) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING", student, v.ID, m["id"], v.UnitID, score, v.Weight); err != nil {
			return err
		}
	}
	_, err = tx.Exec(ctx, "UPDATE participants SET submitted_at=now(),auto_score=$3::numeric,auto_max_score=$4::numeric,pending_count=$5::int,score=CASE WHEN $5::int=0 THEN $3::numeric ELSE NULL END,max_score=$6::numeric WHERE session_id=$1 AND student_id=$2", m["id"], student, earned, max, pending, total)
	if err != nil {
		return err
	}
	if pending == 0 {
		_, err = tx.Exec(ctx, "UPDATE learning_paths SET status='COMPLETED' WHERE student_id=$1 AND status='REASSESSMENT' AND reassessment_session_id=$2", student, m["id"])
	}
	return err
}
func (a *App) Submit(ctx context.Context, u domain.User, id string) error {
	return a.Change(ctx, u, "TEST_SUBMITTED", id, func(tx pgx.Tx) error {
		m, teacher, err := a.sessionScope(ctx, tx, u, id, true)
		if err != nil {
			return err
		}
		if teacher {
			return Forbidden
		}
		var submitted *time.Time
		if err = tx.QueryRow(ctx, "SELECT submitted_at FROM participants WHERE session_id=$1 AND student_id=$2", id, u.ID).Scan(&submitted); err != nil {
			return err
		}
		if submitted != nil {
			return nil
		}
		if stringValue(m, "state") != "IN_PROGRESS" {
			return InvalidState
		}
		return a.grade(ctx, tx, m, u.ID)
	})
}
func (a *App) closeSession(ctx context.Context, tx pgx.Tx, m map[string]any) error {
	if _, err := tx.Exec(ctx, "UPDATE test_sessions SET state='CLOSED' WHERE id=$1", m["id"]); err != nil {
		return err
	}
	people, err := Rows(ctx, tx, "SELECT student_id FROM participants WHERE session_id=$1", m["id"])
	if err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, "UPDATE test_sessions SET state='GRADING' WHERE id=$1", m["id"]); err != nil {
		return err
	}
	for _, p := range people {
		if err = a.grade(ctx, tx, m, stringValue(p, "student_id")); err != nil {
			return err
		}
	}
	_, err = tx.Exec(ctx, "UPDATE test_sessions SET state=CASE WHEN EXISTS(SELECT 1 FROM participants WHERE session_id=$1 AND pending_count>0) THEN 'GRADING' ELSE 'COMPLETED' END WHERE id=$1", m["id"])
	return err
}

// Expiry is a system operation; revoking the teacher must not strand students.
func (a *App) ExpireSession(ctx context.Context, id string) error {
	ctx = WithRequestID(ctx, ID())
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	m, err := One(ctx, tx, `SELECT s.*,a.school_id FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id WHERE s.id=$1 FOR UPDATE OF s`, id)
	if err != nil {
		return err
	}
	if stringValue(m, "state") != "IN_PROGRESS" || asTime(m["end_at"]).After(time.Now()) {
		return nil
	}
	if err = a.closeSession(ctx, tx, m); err != nil {
		return err
	}
	actor := domain.User{ID: "system:exam-expiry", SchoolID: stringValue(m, "school_id")}
	if err = a.Audit(ctx, tx, actor, "SESSION_EXPIRED", id, map[string]string{"reason": "SERVER_DEADLINE"}); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

type EventInput struct {
	ID       string    `json:"id"`
	Type     string    `json:"type"`
	ClientAt time.Time `json:"clientAt"`
}

func (a *App) Event(ctx context.Context, u domain.User, id string, in EventInput) error {
	allowed := map[string]bool{"TAB_BLUR": true, "WINDOW_FOCUS_LOST": true, "FULLSCREEN_EXIT": true, "PAGE_LEAVE": true, "DISCONNECTED": true, "RECONNECTED": true, "RELOAD": true, "FOCUS_RETURN": true, "FULLSCREEN_RETURN": true}
	if !allowed[in.Type] || len(in.ID) != 32 || in.ClientAt.IsZero() {
		return Fail(400, "VALIDATION", "Sự kiện không hợp lệ.")
	}
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	m, teacher, err := a.sessionScope(ctx, tx, u, id, true)
	if err != nil {
		return err
	}
	if teacher {
		return Forbidden
	}
	if stringValue(m, "state") != "IN_PROGRESS" {
		return nil
	}
	var submitted *time.Time
	if err = tx.QueryRow(ctx, "SELECT submitted_at FROM participants WHERE session_id=$1 AND student_id=$2 FOR UPDATE", id, u.ID).Scan(&submitted); err != nil {
		return err
	}
	if submitted != nil || !asTime(m["end_at"]).After(time.Now()) {
		return nil
	}
	tag, err := tx.Exec(ctx, "INSERT INTO suspicious_events(id,session_id,student_id,type,client_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING", in.ID, id, u.ID, in.Type, in.ClientAt)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return nil
	}
	if err = a.applyCollectionRule(ctx, tx, u, m, in.Type); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
func (a *App) Analytics(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	m, teacher, err := a.sessionScope(ctx, a.DB, u, id, false)
	if err != nil {
		return nil, err
	}
	if !teacher {
		return nil, Forbidden
	}
	people, err := Rows(ctx, a.DB, "SELECT p.*,u.name FROM participants p JOIN users u ON u.id=p.student_id WHERE session_id=$1", id)
	if err != nil {
		return nil, err
	}
	stats, err := Rows(ctx, a.DB, `SELECT k.id,k.title,count(*) evidence_count,round(100.0*sum(e.earned)/sum(e.possible),1) mastery FROM mastery_evidence e JOIN knowledge_units k ON k.id=e.unit_id WHERE session_id=$1 GROUP BY k.id ORDER BY mastery`, id)
	if err != nil {
		return nil, err
	}
	events, err := Rows(ctx, a.DB, "SELECT e.*,u.name FROM suspicious_events e JOIN users u ON u.id=e.student_id WHERE session_id=$1 ORDER BY received_at DESC LIMIT 200", id)
	m["results"] = people
	m["knowledge"] = stats
	m["events"] = events
	if err != nil {
		return nil, err
	}
	perQuestion, err := Rows(ctx, a.DB, `SELECT q.id,q.position,q.stem,k.title unit_title,count(e.question_id) submissions,count(*) FILTER(WHERE e.earned=e.possible) correct_count,round(100.0*count(*) FILTER(WHERE e.earned=e.possible)/NULLIF(count(e.question_id),0),1) correct_percentage FROM questions q JOIN knowledge_units k ON k.id=q.unit_id LEFT JOIN mastery_evidence e ON e.question_id=q.id AND e.session_id=$1 WHERE q.assessment_id=$2 GROUP BY q.id,k.title ORDER BY q.position`, id, m["assessment_id"])
	m["questions"] = perQuestion
	return m, err
}
