package app

import (
	"context"
	"edupath/internal/domain"
)

// Completing the caller's own run may reveal its key only after that submission commits.
func assessmentBlocksPractice(ctx context.Context, q Queryer, u domain.User, completingRun string) (bool, error) {
	var active bool
	err := q.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM practice_runs WHERE student_id=$1 AND mode='SELF_TEST' AND state='ACTIVE' AND id<>$2) OR EXISTS(SELECT 1 FROM participants p JOIN test_sessions s ON s.id=p.session_id WHERE p.student_id=$1 AND p.submitted_at IS NULL AND s.state='IN_PROGRESS' AND s.end_at>now())`, u.ID, completingRun).Scan(&active)
	return active, err
}

var practiceDuringAssessment = Fail(403, "ACTIVE_ASSESSMENT", "Hoàn tất hoặc thoát bài kiểm tra đang làm trước khi xem lời giải ôn luyện.")
