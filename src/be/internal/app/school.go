package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"regexp"
	"strings"
	"time"
)

type SchoolInput struct {
	Name      string `json:"name"`
	Code      string `json:"code"`
	StartDate string `json:"startDate"`
	EndDate   string `json:"endDate"`
	Grade     int    `json:"grade"`
	YearID    string `json:"yearId"`
}

func (a *App) SaveSchoolResource(ctx context.Context, u domain.User, kind, id string, in SchoolInput) (string, error) {
	if !u.Can("ADMIN", "", "") {
		return "", Forbidden
	}
	in.Name = strings.TrimSpace(in.Name)
	if len(in.Name) < 2 || len(in.Name) > 100 {
		return "", Fail(400, "VALIDATION", "Tên cần từ 2–100 ký tự.")
	}
	creating := id == ""
	if creating {
		id = ID()
	}
	if kind == "subjects" && creating {
		id = strings.ToUpper(strings.TrimSpace(in.Code))
	}
	if kind == "subjects" {
		in.Code = strings.ToUpper(strings.TrimSpace(in.Code))
	}
	if kind == "settings" {
		if !creating && id != u.SchoolID {
			return "", Forbidden
		}
		id = u.SchoolID
	}
	err := a.Change(ctx, u, "SCHOOL_"+strings.ToUpper(kind)+"_SAVED", id, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		switch kind {
		case "settings":
			return checkChanged(tx.Exec(ctx, "UPDATE schools SET name=$2 WHERE id=$1", u.SchoolID, in.Name))
		case "years":
			start, e1 := time.Parse("2006-01-02", in.StartDate)
			end, e2 := time.Parse("2006-01-02", in.EndDate)
			if e1 != nil || e2 != nil || !end.After(start) {
				return Fail(400, "VALIDATION", "Ngày kết thúc phải sau ngày bắt đầu.")
			}
			if creating {
				_, err := tx.Exec(ctx, "INSERT INTO academic_years VALUES($1,$2,$3,$4,$5)", id, u.SchoolID, in.Name, in.StartDate, in.EndDate)
				return err
			}
			return checkChanged(tx.Exec(ctx, "UPDATE academic_years SET name=$3,start_date=$4,end_date=$5 WHERE id=$1 AND school_id=$2", id, u.SchoolID, in.Name, in.StartDate, in.EndDate))
		case "subjects":
			if in.Grade != 0 {
				return Fail(400, "VALIDATION", "Khối được chọn trong lớp và chương trình, không thuộc danh mục môn.")
			}
			in.Code = strings.ToUpper(strings.TrimSpace(in.Code))
			if !regexp.MustCompile(`^[A-Z][A-Z0-9_]{1,19}$`).MatchString(in.Code) {
				return Fail(400, "VALIDATION", "Mã môn gồm 2–20 chữ cái in hoa, số hoặc dấu gạch dưới.")
			}
			if creating {
				id = in.Code
				_, err := tx.Exec(ctx, "INSERT INTO subjects(school_id,code,name) VALUES($1,$2,$3)", u.SchoolID, id, in.Name)
				return err
			}
			if id != in.Code {
				return Fail(400, "VALIDATION", "Mã môn được giữ cố định để bảo toàn phân công.")
			}
			return checkChanged(tx.Exec(ctx, "UPDATE subjects SET name=$3 WHERE code=$1 AND school_id=$2", id, u.SchoolID, in.Name))
		case "classes":
			if in.Grade < 6 || in.Grade > 9 || in.YearID == "" {
				return Fail(400, "VALIDATION", "Chọn khối 6–9 và năm học.")
			}
			var valid bool
			if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM academic_years WHERE id=$1 AND school_id=$2)", in.YearID, u.SchoolID).Scan(&valid); err != nil {
				return err
			}
			if !valid {
				return Forbidden
			}
			if creating {
				_, err := tx.Exec(ctx, "INSERT INTO classes(id,school_id,name,grade,academic_year_id) VALUES($1,$2,$3,$4,$5)", id, u.SchoolID, in.Name, in.Grade, in.YearID)
				return err
			}
			// Keep historical class scope stable once it contains users or assessments.
			var oldGrade int
			var oldYear *string
			if err := tx.QueryRow(ctx, "SELECT grade,academic_year_id FROM classes WHERE id=$1 AND school_id=$2 FOR UPDATE", id, u.SchoolID).Scan(&oldGrade, &oldYear); err != nil {
				return Forbidden
			}
			if oldGrade != in.Grade || (oldYear != nil && *oldYear != in.YearID) {
				var used bool
				if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM effective_assignments WHERE class_id=$1 UNION ALL SELECT 1 FROM assessments WHERE class_id=$1 UNION ALL SELECT 1 FROM classes WHERE id=$1 AND homeroom_teacher_id IS NOT NULL)", id).Scan(&used); err != nil {
					return err
				}
				if used {
					return Fail(409, "CLASS_IN_USE", "Lớp đã có phân công hoặc bài đánh giá. Tạo lớp mới cho khối/năm khác.")
				}
			}
			return checkChanged(tx.Exec(ctx, "UPDATE classes SET name=$3,grade=$4,academic_year_id=$5 WHERE id=$1 AND school_id=$2", id, u.SchoolID, in.Name, in.Grade, in.YearID))
		}
		return Fail(404, "NOT_FOUND", "Không có danh mục này.")
	}, in)
	return id, err
}

type AssignmentInput struct {
	UserID  string `json:"userId"`
	Role    string `json:"role"`
	Subject string `json:"subject"`
	ClassID string `json:"classId"`
}

func (a *App) Assign(ctx context.Context, u domain.User, in AssignmentInput, remove bool) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	if in.Role == "SUBJECT_HEAD" {
		return a.AssignHead(ctx, u, in, remove)
	}
	if in.Role == "STUDENT" {
		return Fail(400, "CLASS_ENROLLMENT_REQUIRED", "Học sinh học các môn theo chương trình lớp; dùng nhập học/chuyển lớp và cấu hình môn của lớp.")
	}
	if in.Role != "TEACHER" {
		return Fail(400, "VALIDATION", "Phân công giảng dạy áp dụng cho giáo viên.")
	}
	action := "ASSIGNMENT_ADDED"
	if remove {
		action = "ASSIGNMENT_REMOVED"
	}
	return a.Change(ctx, u, action, in.UserID, func(tx pgx.Tx) error {
		// Serializes assignment/account changes within the school.
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		var valid bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users u JOIN class_subjects cs ON cs.school_id=u.school_id WHERE u.id=$1 AND u.school_id=$2 AND cs.class_id=$3 AND cs.subject=$4 AND u.active)`, in.UserID, u.SchoolID, in.ClassID, in.Subject).Scan(&valid); err != nil {
			return err
		}
		if !valid {
			return Forbidden
		}
		if remove {
			var count int
			if err := tx.QueryRow(ctx, "SELECT count(*) FROM effective_assignments WHERE user_id=$1", in.UserID).Scan(&count); err != nil {
				return err
			}
			if count <= 1 {
				return Fail(409, "LAST_ASSIGNMENT", "Giữ ít nhất một vai trò. Có thể tạm khóa tài khoản nếu ngừng sử dụng.")
			}
			if err := checkChanged(tx.Exec(ctx, "DELETE FROM assignments WHERE user_id=$1 AND role=$2 AND subject=$3 AND class_id=$4", in.UserID, in.Role, in.Subject, in.ClassID)); err != nil {
				return err
			}
		} else {
			if _, err := tx.Exec(ctx, "INSERT INTO assignments(user_id,role,subject,class_id,school_id) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING", in.UserID, in.Role, in.Subject, in.ClassID, u.SchoolID); err != nil {
				return err
			}
		}
		if err := a.Audit(ctx, tx, u, action+"_SCOPE", in.UserID, in); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, "UPDATE users SET token_version=token_version+1 WHERE id=$1", in.UserID)
		return err
	})
}
func (a *App) SetUserActive(ctx context.Context, u domain.User, id string, active bool) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	if id == u.ID {
		return Fail(409, "SELF_LOCK", "Không thay đổi trạng thái tài khoản đang sử dụng.")
	}
	return a.Change(ctx, u, "USER_STATUS_CHANGED", id, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		var admin bool
		if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM effective_assignments a JOIN users u ON u.id=a.user_id WHERE a.user_id=$1 AND a.role='ADMIN' AND u.school_id=$2)", id, u.SchoolID).Scan(&admin); err != nil {
			return err
		}
		if admin && !active {
			var count int
			if err := tx.QueryRow(ctx, "SELECT count(DISTINCT u.id) FROM users u JOIN effective_assignments a ON a.user_id=u.id WHERE u.school_id=$1 AND u.active AND a.role='ADMIN'", u.SchoolID).Scan(&count); err != nil {
				return err
			}
			if count <= 1 {
				return Fail(409, "LAST_ADMIN", "Nhà trường cần ít nhất một Admin đang hoạt động.")
			}
		}
		if err := checkChanged(tx.Exec(ctx, "UPDATE users SET active=$3,token_version=token_version+1 WHERE id=$1 AND school_id=$2", id, u.SchoolID, active)); err != nil {
			return err
		}
		return a.Audit(ctx, tx, u, "USER_STATUS_VALUE", id, map[string]bool{"active": active})
	})
}

func (a *App) SchoolAdmin(ctx context.Context, u domain.User) (map[string]any, error) {
	if !u.Can("ADMIN", "", "") {
		return nil, Forbidden
	}
	out := map[string]any{}
	queries := map[string]string{
		"class_subjects": "SELECT * FROM class_subjects WHERE school_id=$1 ORDER BY class_id,subject",
		"parent_links":   `SELECT p.parent_id,p.student_id,u.name parent_name,u.username parent_username,s.name student_name,s.username student_username,f.student_code FROM parent_links p JOIN users u ON u.id=p.parent_id JOIN users s ON s.id=p.student_id LEFT JOIN student_profiles f ON f.user_id=s.id WHERE u.school_id=$1 AND s.school_id=$1 ORDER BY u.name,s.name`,
		"sources":        `SELECT id,title,subject,grade,status,error,created_at FROM knowledge_versions WHERE school_id=$1 ORDER BY created_at DESC`,
		"years":          "SELECT id,name,start_date,end_date,status FROM academic_years WHERE school_id=$1 ORDER BY start_date DESC",
		"classes":        `SELECT c.*,y.name year_name,h.name homeroom_teacher_name,(SELECT count(DISTINCT a.user_id) FROM effective_assignments a JOIN users u ON u.id=a.user_id WHERE a.class_id=c.id AND a.role='STUDENT' AND u.active) student_count FROM classes c LEFT JOIN academic_years y ON y.id=c.academic_year_id LEFT JOIN users h ON h.id=c.homeroom_teacher_id WHERE c.school_id=$1 ORDER BY c.grade,c.name`,
		"subjects":       `SELECT s.*,(SELECT count(*) FROM lessons l WHERE l.school_id=s.school_id AND l.subject=s.code) lesson_count,(SELECT count(*) FROM knowledge_versions v WHERE v.school_id=s.school_id AND v.subject=s.code AND v.active AND v.status='PUBLISHED') published_count FROM subjects s WHERE s.school_id=$1 ORDER BY s.name`,
		"assignments":    `SELECT a.*,u.name user_name,c.name class_name,s.name subject_name FROM effective_assignments a JOIN users u ON u.id=a.user_id LEFT JOIN classes c ON c.id=a.class_id LEFT JOIN subjects s ON s.school_id=u.school_id AND s.code=a.subject WHERE u.school_id=$1 ORDER BY u.name,a.role`,
		"audit":          `SELECT l.id,l.action,l.entity_id,l.created_at,u.name actor FROM audit_logs l LEFT JOIN users u ON u.id=l.actor_id AND u.school_id=l.school_id WHERE l.school_id=$1 ORDER BY l.id DESC LIMIT 100`,
	}
	for key, q := range queries {
		v, err := Rows(ctx, a.DB, q, u.SchoolID)
		if err != nil {
			return nil, err
		}
		out[key] = v
	}
	stats, err := One(ctx, a.DB, `SELECT (SELECT count(*) FROM assessments WHERE school_id=$1) assessments,(SELECT count(*) FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id WHERE a.school_id=$1 AND s.state='IN_PROGRESS') live_sessions,(SELECT count(*) FROM learning_paths WHERE school_id=$1 AND status='TEACHER_REVIEW') review_paths,(SELECT count(*) FROM knowledge_versions WHERE school_id=$1 AND status='READY_FOR_REVIEW') review_sources`, u.SchoolID)
	if err != nil {
		return nil, err
	}
	out["stats"] = stats
	return out, nil
}

func (a *App) UpdateUserName(ctx context.Context, u domain.User, id, name string) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	name = strings.TrimSpace(name)
	if len(name) < 2 || len(name) > 100 {
		return Fail(400, "VALIDATION", "Tên cần từ 2–100 ký tự.")
	}
	return a.Change(ctx, u, "USER_NAME_CHANGED", id, func(tx pgx.Tx) error {
		return checkChanged(tx.Exec(ctx, "UPDATE users SET name=$3 WHERE id=$1 AND school_id=$2", id, u.SchoolID, name))
	}, map[string]string{"name": name})
}

type ParentLinkInput struct {
	ParentID  string `json:"parentId"`
	StudentID string `json:"studentId"`
	Remove    bool   `json:"remove"`
}

func (a *App) ParentLink(ctx context.Context, u domain.User, in ParentLinkInput) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	return a.Change(ctx, u, "PARENT_LINK_CHANGED", in.ParentID, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		var valid bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users p JOIN users s ON s.school_id=p.school_id WHERE p.id=$1 AND s.id=$2 AND p.school_id=$3 AND ($4 OR(p.active AND s.active)) AND EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=p.id AND a.role='PARENT') AND EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=s.id AND a.role='STUDENT'))`, in.ParentID, in.StudentID, u.SchoolID, in.Remove).Scan(&valid); err != nil {
			return err
		}
		if !valid {
			return Forbidden
		}
		if in.Remove {
			if err := checkChanged(tx.Exec(ctx, "DELETE FROM parent_links WHERE parent_id=$1 AND student_id=$2", in.ParentID, in.StudentID)); err != nil {
				return err
			}
		} else {
			if _, err := tx.Exec(ctx, "INSERT INTO parent_links(parent_id,student_id,school_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING", in.ParentID, in.StudentID, u.SchoolID); err != nil {
				return err
			}
		}
		_, err := tx.Exec(ctx, "UPDATE users SET token_version=token_version+1 WHERE id=$1", in.ParentID)
		return err
	}, in)
}
