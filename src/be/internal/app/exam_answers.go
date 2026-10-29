package app

import (
	"context"
	"edupath/internal/domain"
	"time"
)

// ClearAnswer retains a revision tombstone so a delayed older save cannot restore a cleared choice.
func (a *App) ClearAnswer(ctx context.Context, u domain.User, id, qid string, revision int64) error {
	if revision < 1 {
		return Fail(400, "VALIDATION", "Phiên bản đáp án không hợp lệ.")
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
	var submitted bool
	if err = tx.QueryRow(ctx, "SELECT submitted_at IS NOT NULL FROM participants WHERE session_id=$1 AND student_id=$2 FOR UPDATE", id, u.ID).Scan(&submitted); err != nil {
		return err
	}
	if !domain.AcceptAnswer(stringValue(m, "state"), asTime(m["end_at"]), submitted, time.Now()) {
		return InvalidState
	}
	var belongs bool
	if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM questions WHERE id=$1 AND assessment_id=$2)", qid, m["assessment_id"]).Scan(&belongs); err != nil {
		return err
	}
	if !belongs {
		return Forbidden
	}
	_, err = tx.Exec(ctx, `INSERT INTO answers(session_id,student_id,question_id,choice,revision) VALUES($1,$2,$3,NULL,$4) ON CONFLICT(session_id,student_id,question_id) DO UPDATE SET choice=NULL,selected_choices='[]',response=NULL,revision=EXCLUDED.revision,saved_at=now() WHERE answers.revision<EXCLUDED.revision`, id, u.ID, qid, revision)
	if err != nil {
		return err
	}
	return tx.Commit(ctx)
}

// Exam expiry runs independently of the AI/document worker.
func (a *App) ExpireDueSessions(ctx context.Context) error {
	rows, err := Rows(ctx, a.DB, "SELECT id FROM test_sessions WHERE state='IN_PROGRESS' AND end_at<=now()")
	if err != nil {
		return err
	}
	for _, r := range rows {
		if err = a.ExpireSession(ctx, stringValue(r, "id")); err != nil {
			return err
		}
	}
	return nil
}
