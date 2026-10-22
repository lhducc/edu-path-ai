package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

func (a *App) SetClassSubjects(ctx context.Context, u domain.User, class string, subjects []string) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	if len(subjects) > 40 {
		return Fail(400, "VALIDATION", "Mỗi lớp tối đa 40 môn.")
	}
	return a.Change(ctx, u, "CLASS_CURRICULUM_CHANGED", class, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		var school string
		if err := tx.QueryRow(ctx, "SELECT school_id FROM classes WHERE id=$1 FOR UPDATE", class).Scan(&school); err != nil || school != u.SchoolID {
			return Forbidden
		}
		seen := map[string]bool{}
		for _, s := range subjects {
			if seen[s] {
				return Fail(400, "VALIDATION", "Danh sách môn bị trùng.")
			}
			seen[s] = true
			var valid bool
			if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM subjects WHERE school_id=$1 AND code=$2)", u.SchoolID, s).Scan(&valid); err != nil {
				return err
			}
			if !valid {
				return Forbidden
			}
		}
		var active bool
		if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id WHERE a.class_id=$1 AND s.state IN ('WAITING_ROOM','IN_PROGRESS'))", class).Scan(&active); err != nil {
			return err
		}
		if active {
			return Fail(409, "ACTIVE_EXAM", "Kết thúc phòng kiểm tra trước khi đổi chương trình lớp.")
		}
		old, err := Rows(ctx, tx, "SELECT subject FROM class_subjects WHERE class_id=$1 ORDER BY subject", class)
		if err != nil {
			return err
		}
		for _, s := range old {
			if !seen[stringValue(s, "subject")] {
				var teaching bool
				if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM assignments WHERE role='TEACHER' AND class_id=$1 AND subject=$2)", class, s["subject"]).Scan(&teaching); err != nil {
					return err
				}
				if teaching {
					return Fail(409, "TEACHING_ASSIGNMENT_EXISTS", "Gỡ phân công giảng dạy của môn trước khi bỏ môn khỏi lớp.")
				}
			}
		}
		if _, err = tx.Exec(ctx, "DELETE FROM class_subjects WHERE class_id=$1", class); err != nil {
			return err
		}
		for _, s := range subjects {
			if _, err = tx.Exec(ctx, "INSERT INTO class_subjects VALUES($1,$2,$3)", class, u.SchoolID, s); err != nil {
				return err
			}
		}
		if _, err = tx.Exec(ctx, "UPDATE users SET token_version=token_version+1 WHERE id IN (SELECT student_id FROM enrollments WHERE class_id=$1 AND ended_at IS NULL UNION SELECT user_id FROM assignments WHERE class_id=$1)", class); err != nil {
			return err
		}
		return a.Audit(ctx, tx, u, "CLASS_CURRICULUM_VALUES", class, map[string]any{"before": old, "after": subjects})
	})
}
func (a *App) AssignHead(ctx context.Context, u domain.User, in AssignmentInput, remove bool) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	if in.ClassID != "" {
		return Fail(400, "VALIDATION", "Tổ trưởng được phân công theo môn, không theo lớp.")
	}
	return a.Change(ctx, u, "SUBJECT_HEAD_SCOPE_CHANGED", in.UserID, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		var valid bool
		if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM users u JOIN subjects s ON s.school_id=u.school_id WHERE u.id=$1 AND u.school_id=$2 AND u.active AND s.code=$3)", in.UserID, u.SchoolID, in.Subject).Scan(&valid); err != nil {
			return err
		}
		if !valid {
			return Forbidden
		}
		if remove {
			var remaining int
			if err := tx.QueryRow(ctx, "SELECT count(*) FROM effective_assignments WHERE user_id=$1 AND NOT(role='SUBJECT_HEAD' AND subject=$2)", in.UserID, in.Subject).Scan(&remaining); err != nil {
				return err
			}
			if remaining == 0 {
				return Fail(409, "LAST_ASSIGNMENT", "Giữ ít nhất một vai trò hoặc tạm khóa tài khoản.")
			}
			tag, err := tx.Exec(ctx, "DELETE FROM subject_heads WHERE user_id=$1 AND subject=$2", in.UserID, in.Subject)
			if err != nil {
				return err
			}
			legacy, err := tx.Exec(ctx, "DELETE FROM assignments WHERE user_id=$1 AND role='SUBJECT_HEAD' AND subject=$2", in.UserID, in.Subject)
			if err != nil {
				return err
			}
			if tag.RowsAffected()+legacy.RowsAffected() == 0 {
				return InvalidState
			}
		} else {
			if _, err := tx.Exec(ctx, "INSERT INTO subject_heads VALUES($1,$2,$3) ON CONFLICT DO NOTHING", in.UserID, u.SchoolID, in.Subject); err != nil {
				return err
			}
		}
		_, err := tx.Exec(ctx, "UPDATE users SET token_version=token_version+1 WHERE id=$1", in.UserID)
		return err
	}, map[string]any{"subject": in.Subject, "remove": remove})
}
