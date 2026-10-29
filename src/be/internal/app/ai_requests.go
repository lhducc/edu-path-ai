package app

import (
	"context"
	"edupath/internal/domain"
	"log/slog"
	"time"
)

func (a *App) beginAIRequest(ctx context.Context, u domain.User, task string) (string, error) {
	if a.Config.DeepSeekKey == "" {
		return "", Fail(503, "AI_PROVIDER_UNAVAILABLE", "Nhà trường chưa cấu hình trợ lý AI.")
	}
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return "", err
	}
	defer tx.Rollback(ctx)
	var version int
	if err = tx.QueryRow(ctx, "SELECT token_version FROM users WHERE id=$1 AND school_id=$2 AND active FOR UPDATE", u.ID, u.SchoolID).Scan(&version); err != nil {
		return "", Forbidden
	}
	if version != u.TokenVersion {
		return "", Forbidden
	}
	var selfTesting bool
	if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM practice_runs WHERE student_id=$1 AND mode='SELF_TEST' AND state='ACTIVE')`, u.ID).Scan(&selfTesting); err != nil {
		return "", err
	}
	if selfTesting {
		return "", Fail(403, "ACTIVE_ASSESSMENT", "Trợ lý tạm dừng trong lượt Tự kiểm tra.")
	}
	var active int
	if err = tx.QueryRow(ctx, `SELECT count(*) FROM ai_requests WHERE user_id=$1 AND state='STARTED'`, u.ID).Scan(&active); err != nil {
		return "", err
	}
	if active > 0 {
		return "", Fail(429, "AI_BUSY", "Một yêu cầu đang xử lý. Vui lòng đợi kết quả.")
	}
	id := ID()
	if _, err = tx.Exec(ctx, "INSERT INTO ai_requests(id,user_id,task,state) VALUES($1,$2,$3,'STARTED')", id, u.ID, task); err != nil {
		return "", err
	}
	return id, tx.Commit(ctx)
}
func (a *App) finishAIRequest(id string) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if _, err := a.DB.Exec(ctx, "UPDATE ai_requests SET state='FINISHED',finished_at=now() WHERE id=$1 AND state='STARTED'", id); err != nil {
		slog.Error("AI request finalization failed", "request_id", id, "error", err)
	}
}

func (a *App) MaintainSecurityState(ctx context.Context) error {
	if err := a.RecoverStaleJobs(ctx); err != nil {
		return err
	}
	_, err := a.DB.Exec(ctx, "DELETE FROM login_limits WHERE reset_at<=now()")
	return err
}
