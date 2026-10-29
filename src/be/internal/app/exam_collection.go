package app

import (
	"context"
	"edupath/internal/domain"
	"sort"
	"time"

	"github.com/jackc/pgx/v5"
)

func validCollectionLimit(limit int) bool {
	return limit >= 0 && int64(limit) <= 2147483647
}

func (a *App) SetCollectionRule(ctx context.Context, u domain.User, sid string, limit int) error {
	if !validCollectionLimit(limit) {
		return Fail(400, "VALIDATION", "Số lần rời màn hình phải là số nguyên dương; chọn không tự thu để tắt.")
	}
	return a.Change(ctx, u, "SESSION_COLLECTION_RULE_CHANGED", sid, func(tx pgx.Tx) error {
		m, teacher, err := a.sessionScope(ctx, tx, u, sid, true)
		if err != nil {
			return err
		}
		if !teacher {
			return Forbidden
		}
		if state := stringValue(m, "state"); state != "CREATED" && state != "WAITING_ROOM" {
			return Fail(409, "RULE_LOCKED", "Quy tắc thu bài đã khóa khi bắt đầu phiên.")
		}
		_, err = tx.Exec(ctx, "UPDATE test_sessions SET auto_collect_after=$2 WHERE id=$1", sid, limit)
		return err
	}, map[string]any{"autoCollectAfter": limit})
}

// Collect only saved answers, using the same grading and locking as student submission.
func (a *App) collectParticipants(ctx context.Context, u domain.User, sid string, students []string) error {
	if len(students) == 0 || len(students) > 200 {
		return Fail(400, "VALIDATION", "Chọn từ 1 đến 200 học sinh cần thu bài.")
	}
	ids := append([]string(nil), students...)
	sort.Strings(ids)
	for i, id := range ids {
		if id == "" || (i > 0 && ids[i-1] == id) {
			return Fail(400, "VALIDATION", "Danh sách học sinh không hợp lệ hoặc bị trùng.")
		}
	}
	return a.Change(ctx, u, "TEST_PARTICIPANTS_COLLECTED", sid, func(tx pgx.Tx) error {
		m, teacher, err := a.sessionScope(ctx, tx, u, sid, true)
		if err != nil {
			return err
		}
		if !teacher {
			return Forbidden
		}
		if stringValue(m, "state") != "IN_PROGRESS" || !asTime(m["end_at"]).After(time.Now()) {
			return InvalidState
		}
		// Validate the whole group before grading anyone; unknown/non-joined students roll back all.
		for _, id := range ids {
			var joined bool
			if err = tx.QueryRow(ctx, `SELECT joined_at IS NOT NULL FROM participants WHERE session_id=$1 AND student_id=$2 FOR UPDATE`, sid, id).Scan(&joined); err != nil || !joined {
				if err != nil && err != pgx.ErrNoRows {
					return err
				}
				return Fail(400, "VALIDATION", "Chỉ thu bài học sinh đã vào phiên này.")
			}
		}
		for _, id := range ids {
			if err = a.grade(ctx, tx, m, id); err != nil {
				return err
			}
		}
		return a.Audit(ctx, tx, u, "TEST_COLLECTION_SELECTION", sid, map[string]any{"studentIds": ids, "reason": "TEACHER_COLLECTED"})
	})
}

func (a *App) applyCollectionRule(ctx context.Context, tx pgx.Tx, u domain.User, m map[string]any, event string) error {
	if event == "FOCUS_RETURN" {
		_, err := tx.Exec(ctx, "UPDATE participants SET screen_away=false WHERE session_id=$1 AND student_id=$2", m["id"], u.ID)
		return err
	}
	if event != "TAB_BLUR" && event != "WINDOW_FOCUS_LOST" && event != "PAGE_LEAVE" {
		return nil
	}
	var departures int
	// Blur and visibility events from the same departure count once, until focus returns.
	err := tx.QueryRow(ctx, `UPDATE participants SET screen_departures=screen_departures+CASE WHEN screen_away THEN 0 ELSE 1 END,screen_away=true WHERE session_id=$1 AND student_id=$2 RETURNING screen_departures`, m["id"], u.ID).Scan(&departures)
	if err != nil {
		return err
	}
	limit := intValue(m, "auto_collect_after")
	if limit == 0 || departures < limit {
		return nil
	}
	if err = a.grade(ctx, tx, m, u.ID); err != nil {
		return err
	}
	actor := domain.User{ID: "system:exam-collection", SchoolID: u.SchoolID}
	return a.Audit(ctx, tx, actor, "TEST_RULE_COLLECTED", stringValue(m, "id"), map[string]any{"studentId": u.ID, "reason": "SCREEN_DEPARTURE_LIMIT", "departures": departures, "limit": limit})
}
