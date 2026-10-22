package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

func (a *App) YearAction(ctx context.Context, u domain.User, id, action string) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	if action != "open" && action != "close" {
		return InvalidState
	}
	return a.Change(ctx, u, "ACADEMIC_YEAR_"+action, id, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		var state string
		var past bool
		if err := tx.QueryRow(ctx, "SELECT status,end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date FROM academic_years WHERE id=$1 AND school_id=$2 FOR UPDATE", id, u.SchoolID).Scan(&state, &past); err != nil {
			return Forbidden
		}
		if past || state == "CLOSED" {
			return Fail(409, "YEAR_READ_ONLY", "Năm học đã kết thúc và chỉ được xem.")
		}
		next := "CLOSED"
		if action == "open" {
			if state != "PREPARING" {
				return InvalidState
			}
			next = "ACTIVE"
		}
		_, err := tx.Exec(ctx, "UPDATE academic_years SET status=$2 WHERE id=$1", id, next)
		return err
	})
}
