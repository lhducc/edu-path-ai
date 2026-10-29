package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"github.com/jackc/pgx/v5"
)

type PracticeCheckInput struct {
	QuestionID string                   `json:"questionId"`
	Choice     *int                     `json:"choice"`
	Selections []int                    `json:"selections"`
	Response   *domain.QuestionResponse `json:"response,omitempty"`
}

func (a *App) CheckPracticeAnswer(ctx context.Context, u domain.User, id string, in PracticeCheckInput) (map[string]any, error) {
	if !u.CanCourse("STUDENT", "") {
		return nil, Forbidden
	}
	row, err := One(ctx, a.DB, `SELECT d.class_id,d.questions FROM practice_runs r JOIN quiz_deliveries d ON d.id=r.delivery_id WHERE r.id=$1 AND r.student_id=$2 AND r.mode='STUDY' AND r.state='ACTIVE' AND d.open AND d.school_id=$3 AND d.subject=$4 AND d.grade=$5 AND NOT EXISTS(SELECT 1 FROM participants p JOIN test_sessions s ON s.id=p.session_id WHERE p.student_id=$2 AND p.submitted_at IS NULL AND s.state='IN_PROGRESS' AND s.end_at>now())`, id, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil || !u.CanCourse("STUDENT", stringValue(row, "class_id")) {
		return nil, Forbidden
	}
	var qs []domain.Question
	if err = json.Unmarshal(JSON(row["questions"]), &qs); err != nil {
		return nil, err
	}
	for _, q := range qs {
		if q.ID == in.QuestionID {
			answers := map[string]int{}
			selections := map[string][]int{}
			if in.Choice != nil {
				answers[q.ID] = *in.Choice
			}
			if in.Selections != nil {
				selections[q.ID] = in.Selections
			}
			responses := map[string]domain.QuestionResponse{}
			if in.Response != nil {
				responses[q.ID] = *in.Response
			}
			if err = validateQuizResponses([]domain.Question{q}, answers, selections, responses, q.EffectiveKind() != domain.ChoiceQuestion); err != nil {
				return nil, err
			}
			choice, present := answers[q.ID]
			g := q.Evaluate(choice, in.Selections, present, in.Response)
			return map[string]any{"correct": g.Outcome == "CORRECT", "partial": g.Outcome == "PARTIAL", "answered": g.Answered}, nil
		}
	}
	return nil, Forbidden
}

type PracticeRunInput struct {
	DeliveryID string `json:"deliveryId"`
	RequestID  string `json:"requestId"`
	Mode       string `json:"mode"`
}

func (a *App) CurrentPracticeRun(ctx context.Context, u domain.User) (map[string]any, error) {
	if !u.CanCourse("STUDENT", "") {
		return nil, Forbidden
	}
	rows, err := Rows(ctx, a.DB, `SELECT r.id,r.delivery_id "deliveryId",r.request_id "requestId",r.mode,r.state,d.title FROM practice_runs r JOIN quiz_deliveries d ON d.id=r.delivery_id WHERE r.student_id=$1 AND r.state='ACTIVE' AND d.school_id=$2`, u.ID, u.SchoolID)
	if err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return map[string]any{}, nil
	}
	return rows[0], nil
}

func (a *App) StartPracticeRun(ctx context.Context, u domain.User, in PracticeRunInput) (map[string]any, error) {
	if !u.CanCourse("STUDENT", "") {
		return nil, Forbidden
	}
	if len(in.RequestID) < 8 || len(in.RequestID) > 100 || (in.Mode != "STUDY" && in.Mode != "SELF_TEST") {
		return nil, Fail(400, "VALIDATION", "Chọn chế độ ôn hợp lệ.")
	}
	var result map[string]any
	err := a.Change(ctx, u, "PRACTICE_STARTED", in.DeliveryID, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM users WHERE id=$1 FOR UPDATE", u.ID); err != nil {
			return err
		}
		d, err := One(ctx, tx, `SELECT * FROM quiz_deliveries WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR SHARE`, in.DeliveryID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil || !u.CanCourse("STUDENT", stringValue(d, "class_id")) {
			return Forbidden
		}
		previous, err := Rows(ctx, tx, `SELECT id,delivery_id "deliveryId",request_id "requestId",mode,state FROM practice_runs WHERE student_id=$1 AND request_id=$2`, u.ID, in.RequestID)
		if err != nil {
			return err
		}
		if len(previous) > 0 {
			if previous[0]["deliveryId"] != in.DeliveryID || previous[0]["mode"] != in.Mode {
				return Fail(409, "REQUEST_REUSED", "Mã lượt làm đã được sử dụng.")
			}
			result = previous[0]
			return nil
		}
		if d["open"] != true {
			return InvalidState
		}
		var used bool
		if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM quiz_attempts WHERE student_id=$1 AND request_id=$2)`, u.ID, in.RequestID).Scan(&used); err != nil {
			return err
		}
		if used {
			return Fail(409, "REQUEST_REUSED", "Mã lượt làm đã được sử dụng.")
		}
		var active bool
		if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM practice_runs WHERE student_id=$1 AND state='ACTIVE') OR EXISTS(SELECT 1 FROM participants p JOIN test_sessions s ON s.id=p.session_id WHERE p.student_id=$1 AND p.submitted_at IS NULL AND s.state='IN_PROGRESS' AND s.end_at>now()) OR EXISTS(SELECT 1 FROM ai_requests WHERE user_id=$1 AND state='STARTED')`, u.ID).Scan(&active); err != nil {
			return err
		}
		if active {
			return Fail(409, "ACTIVE_ASSESSMENT", "Hoàn tất hoặc thoát lượt đang làm trước khi bắt đầu lượt khác.")
		}
		id := ID()
		_, err = tx.Exec(ctx, `INSERT INTO practice_runs(id,delivery_id,student_id,request_id,mode) VALUES($1,$2,$3,$4,$5)`, id, in.DeliveryID, u.ID, in.RequestID, in.Mode)
		result = map[string]any{"id": id, "deliveryId": in.DeliveryID, "requestId": in.RequestID, "mode": in.Mode, "state": "ACTIVE"}
		return err
	})
	return result, err
}

func (a *App) AbandonPracticeRun(ctx context.Context, u domain.User, id string) error {
	if !u.CanCourse("STUDENT", "") {
		return Forbidden
	}
	return a.Change(ctx, u, "PRACTICE_ABANDONED", id, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM users WHERE id=$1 FOR UPDATE", u.ID); err != nil {
			return err
		}
		run, err := One(ctx, tx, `SELECT state FROM practice_runs WHERE id=$1 AND student_id=$2 FOR UPDATE`, id, u.ID)
		if err != nil {
			return Forbidden
		}
		if run["state"] == "ABANDONED" {
			return nil
		}
		if run["state"] != "ACTIVE" {
			return InvalidState
		}
		_, err = tx.Exec(ctx, `UPDATE practice_runs SET state='ABANDONED',ended_at=now() WHERE id=$1`, id)
		return err
	})
}
