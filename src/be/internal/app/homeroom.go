package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

// Homeroom is a class responsibility, not a new authentication role.
func (a *App) AssignHomeroom(ctx context.Context, u domain.User, classID, teacherID string) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	return a.Change(ctx, u, "CLASS_HOMEROOM_ASSIGNED", classID, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		var year, state string
		var past bool
		if err := tx.QueryRow(ctx, `SELECT y.id,y.status,y.end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
   FROM classes c JOIN academic_years y ON y.id=c.academic_year_id
   WHERE c.id=$1 AND c.school_id=$2 FOR UPDATE OF c`, classID, u.SchoolID).Scan(&year, &state, &past); err != nil {
			return Forbidden
		}
		if state == "CLOSED" || past {
			return Fail(409, "YEAR_READ_ONLY", "Năm học đã kết thúc và chỉ được xem.")
		}
		if teacherID != "" {
			var valid, assigned bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users u JOIN effective_assignments a ON a.user_id=u.id
    WHERE u.id=$1 AND u.school_id=$2 AND u.active AND a.role='TEACHER')`, teacherID, u.SchoolID).Scan(&valid); err != nil {
				return err
			}
			if !valid {
				return Fail(400, "HOMEROOM_TEACHER", "Chọn giáo viên đang hoạt động.")
			}
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM classes WHERE academic_year_id=$1 AND homeroom_teacher_id=$2 AND id<>$3)`, year, teacherID, classID).Scan(&assigned); err != nil {
				return err
			}
			if assigned {
				return Fail(409, "HOMEROOM_ASSIGNED", "Giáo viên đã chủ nhiệm một lớp khác trong năm học này.")
			}
		}
		return checkChanged(tx.Exec(ctx, "UPDATE classes SET homeroom_teacher_id=NULLIF($3,'') WHERE id=$1 AND school_id=$2", classID, u.SchoolID, teacherID))
	}, map[string]any{"teacherId": teacherID})
}
