package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"github.com/jackc/pgx/v5"
)

type BankInput struct {
	ClassID  string          `json:"classId"`
	Purpose  string          `json:"purpose"` // Accepted for older clients; new versions are always SHARED.
	Question domain.Question `json:"question"`
	Revision int             `json:"revision"`
}

func validateBankDraft(u domain.User, in BankInput) error {
	if in.ClassID == "" || !u.CanCourse("TEACHER", in.ClassID) {
		return Forbidden
	}
	if in.Purpose != "" && in.Purpose != "SHARED" && in.Purpose != "PRACTICE" && in.Purpose != "TEST" {
		return Fail(400, "VALIDATION", "Thông tin ngân hàng câu hỏi không hợp lệ.")
	}
	if err := in.Question.Validate(); err != nil {
		return Fail(400, "VALIDATION", err.Error())
	}
	if len(in.Question.Explanation) > 4000 {
		return Fail(400, "VALIDATION", "Giải thích tối đa 4000 ký tự.")
	}
	return nil
}

func (a *App) SaveBank(ctx context.Context, u domain.User, id string, in BankInput) (string, error) {
	if err := validateBankDraft(u, in); err != nil {
		return "", err
	}
	fresh := id == ""
	if fresh {
		id = ID()
	}
	version := ID()
	err := a.Change(ctx, u, "BANK_VERSION_DRAFTED", id, func(tx pgx.Tx) error {
		var valid bool
		if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM knowledge_units k JOIN lessons l ON l.id=k.lesson_id WHERE k.id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4)", in.Question.UnitID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&valid); err != nil {
			return err
		}
		if !valid {
			return Forbidden
		}
		revision := 1
		if fresh {
			if _, err := tx.Exec(ctx, "INSERT INTO bank_items VALUES($1,$2,$3,$4,$5,$6)", id, u.SchoolID, u.ID, in.ClassID, u.SubjectCode(), u.GradeLevel()); err != nil {
				return err
			}
		} else {
			var owner, class string
			if err := tx.QueryRow(ctx, "SELECT teacher_id,class_id FROM bank_items WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR UPDATE", id, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&owner, &class); err != nil {
				return Forbidden
			}
			if owner != u.ID || class != in.ClassID {
				return Forbidden
			}
			if err := tx.QueryRow(ctx, "SELECT max(revision)+1 FROM bank_versions WHERE item_id=$1", id).Scan(&revision); err != nil {
				return err
			}
			if in.Revision != revision-1 {
				return Fail(409, "STALE_REVISION", "Câu hỏi đã có phiên bản mới. Tải lại trước khi sửa.")
			}
		}
		q := in.Question
		q.ID = version
		q.BankVersionID = ""
		q.Origin = "MANUAL"
		q.SourceIDs = []string{}
		_, err := tx.Exec(ctx, "INSERT INTO bank_versions(id,item_id,revision,body,purpose,status,unit_id) VALUES($1,$2,$3,$4,'SHARED','DRAFT',$5)", version, id, revision, JSON(q), q.UnitID)
		return err
	}, map[string]any{"versionId": version, "purpose": "SHARED"})
	return id, err
}
func (a *App) Bank(ctx context.Context, u domain.User) ([]map[string]any, error) {
	if !u.CanCourse("TEACHER", "") {
		return nil, Forbidden
	}
	return Rows(ctx, a.DB, `SELECT b.*,v.id version_id,v.revision,v.body,'SHARED' AS purpose,v.status FROM bank_items b JOIN LATERAL(SELECT * FROM bank_versions WHERE item_id=b.id ORDER BY revision DESC LIMIT 1)v ON true WHERE b.teacher_id=$1 AND b.school_id=$2 AND b.subject=$3 AND b.grade=$4 AND EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=$1 AND a.role='TEACHER' AND a.class_id=b.class_id AND a.subject=b.subject) ORDER BY v.created_at DESC`, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
}
func (a *App) BankAction(ctx context.Context, u domain.User, version, action string) error {
	if action != "approve" && action != "archive" {
		return InvalidState
	}
	return a.Change(ctx, u, "BANK_"+action, version, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, `SELECT v.*,b.class_id,b.teacher_id FROM bank_versions v JOIN bank_items b ON b.id=v.item_id WHERE v.id=$1 AND b.school_id=$2 AND b.subject=$3 AND b.grade=$4 FOR UPDATE OF b,v`, version, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		if m["teacher_id"] != u.ID || !u.CanCourse("TEACHER", stringValue(m, "class_id")) {
			return Forbidden
		}
		status := stringValue(m, "status")
		if action == "approve" {
			var latest int
			if err = tx.QueryRow(ctx, "SELECT max(revision) FROM bank_versions WHERE item_id=$1", m["item_id"]).Scan(&latest); err != nil {
				return err
			}
			if latest != intValue(m, "revision") {
				return Fail(409, "STALE_REVISION", "Chỉ duyệt phiên bản mới nhất của câu hỏi.")
			}
			if status != "DRAFT" {
				return InvalidState
			}
			if _, err = tx.Exec(ctx, "UPDATE bank_versions SET status='ARCHIVED' WHERE item_id=$1 AND status='READY'", m["item_id"]); err != nil {
				return err
			}
			_, err = tx.Exec(ctx, "UPDATE bank_versions SET status='READY' WHERE id=$1", version)
			return err
		}
		if status == "ARCHIVED" {
			return nil
		}
		_, err = tx.Exec(ctx, "UPDATE bank_versions SET status='ARCHIVED' WHERE id=$1", version)
		return err
	})
}
func bankQuestion(ctx context.Context, q Queryer, u domain.User, version, class string) (domain.Question, error) {
	var out domain.Question
	var data []byte
	err := q.QueryRow(ctx, `SELECT v.body FROM bank_versions v JOIN bank_items b ON b.id=v.item_id WHERE v.id=$1 AND v.status='READY' AND b.teacher_id=$2 AND b.school_id=$3 AND b.subject=$4 AND b.grade=$5 AND b.class_id=$6`, version, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel(), class).Scan(&data)
	if err != nil {
		return out, Forbidden
	}
	err = json.Unmarshal(data, &out)
	out.BankVersionID = version
	return out, err
}
func (a *App) Practice(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	if !u.CanCourse("STUDENT", "") {
		return nil, Forbidden
	}
	blocked, e := assessmentBlocksPractice(ctx, a.DB, u, "")
	if e != nil {
		return nil, e
	}
	if blocked {
		return nil, practiceDuringAssessment
	}
	m, err := One(ctx, a.DB, "SELECT * FROM practice_attempts WHERE id=$1 AND student_id=$2 AND school_id=$3 AND subject=$4 AND grade=$5", id, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	var q []domain.Question
	if err = json.Unmarshal(JSON(m["questions"]), &q); err != nil {
		return nil, err
	}
	if m["submitted_at"] == nil {
		safe := []map[string]any{}
		for _, v := range q {
			safe = append(safe, publicQuestion(v))
		}
		m["questions"] = safe
	} else {
		m["questions"] = q
	}
	return m, nil
}
func (a *App) PracticeHistory(ctx context.Context, u domain.User) ([]map[string]any, error) {
	if !u.CanCourse("STUDENT", "") {
		return nil, Forbidden
	}
	return Rows(ctx, a.DB, "SELECT id,started_at,submitted_at,score,max_score FROM practice_attempts WHERE student_id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 ORDER BY started_at DESC LIMIT 20", u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
}
func (a *App) StartPractice(ctx context.Context, u domain.User, unit string) (string, error) {
	if !u.CanCourse("STUDENT", "") {
		return "", Forbidden
	}
	blocked, e := assessmentBlocksPractice(ctx, a.DB, u, "")
	if e != nil {
		return "", e
	}
	if blocked {
		return "", practiceDuringAssessment
	}
	id := ID()
	err := a.Change(ctx, u, "PRACTICE_STARTED", id, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM users WHERE id=$1 FOR UPDATE", u.ID); err != nil {
			return err
		}
		var current string
		err := tx.QueryRow(ctx, "SELECT id FROM practice_attempts WHERE student_id=$1 AND subject=$2 AND grade=$3 AND submitted_at IS NULL", u.ID, u.SubjectCode(), u.GradeLevel()).Scan(&current)
		if err == nil {
			id = current
			return nil
		}
		if err != pgx.ErrNoRows {
			return err
		}
		rows, err := Rows(ctx, tx, `SELECT v.body,v.id FROM bank_versions v JOIN bank_items b ON b.id=v.item_id WHERE v.status='READY' AND COALESCE(v.body->>'kind','CHOICE')<>'ESSAY' AND b.school_id=$1 AND b.subject=$2 AND b.grade=$3 AND ($5='' OR v.body->>'unitId'=$5) AND EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=$4 AND a.role='STUDENT' AND a.class_id=b.class_id AND a.subject=b.subject) ORDER BY random() LIMIT 20`, u.SchoolID, u.SubjectCode(), u.GradeLevel(), u.ID, unit)
		if err != nil {
			return err
		}
		if len(rows) == 0 {
			return Fail(409, "NO_PRACTICE", "Chưa có câu ôn luyện được giáo viên duyệt trong phạm vi này.")
		}
		snapshot := []domain.Question{}
		for _, r := range rows {
			var v domain.Question
			if err = json.Unmarshal(JSON(r["body"]), &v); err != nil {
				return err
			}
			v.ID = stringValue(r, "id")
			v.BankVersionID = v.ID
			snapshot = append(snapshot, v)
		}
		_, err = tx.Exec(ctx, "INSERT INTO practice_attempts(id,school_id,student_id,subject,grade,questions) VALUES($1,$2,$3,$4,$5,$6)", id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel(), JSON(snapshot))
		return err
	})
	return id, err
}
func (a *App) SubmitPractice(ctx context.Context, u domain.User, id string, answers map[string]int, multiple ...map[string][]int) error {
	selections := map[string][]int{}
	if len(multiple) > 0 && multiple[0] != nil {
		selections = multiple[0]
	}
	return a.SubmitPracticeResponses(ctx, u, id, answers, selections, nil)
}
func (a *App) SubmitPracticeResponses(ctx context.Context, u domain.User, id string, answers map[string]int, selections map[string][]int, responses map[string]domain.QuestionResponse) error {
	if !u.CanCourse("STUDENT", "") {
		return Forbidden
	}
	blocked, e := assessmentBlocksPractice(ctx, a.DB, u, "")
	if e != nil {
		return e
	}
	if blocked {
		return practiceDuringAssessment
	}
	return a.Change(ctx, u, "PRACTICE_SUBMITTED", id, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, "SELECT questions,submitted_at FROM practice_attempts WHERE id=$1 AND student_id=$2 AND school_id=$3 AND subject=$4 AND grade=$5 FOR UPDATE", id, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		if m["submitted_at"] != nil {
			return nil
		}
		var questions []domain.Question
		if err = json.Unmarshal(JSON(m["questions"]), &questions); err != nil {
			return err
		}
		if err = validateQuizResponses(questions, answers, selections, responses, true); err != nil {
			return err
		}
		score, max, pending := domain.GradeResponses(questions, answers, selections, responses)
		if pending > 0 {
			return InvalidState
		}
		_, err = tx.Exec(ctx, "UPDATE practice_attempts SET answers=$2,score=$3,max_score=$4,selections=$5,responses=$6,submitted_at=now() WHERE id=$1", id, JSON(answers), score, max, JSON(selections), JSON(nonNilResponses(responses)))
		return err
	})
}
