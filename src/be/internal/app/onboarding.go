package app

import (
	"context"
	"crypto/rand"
	"edupath/internal/domain"
	"encoding/base64"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
	"golang.org/x/text/unicode/norm"
	"regexp"
	"strings"
)

func temporaryPassword() (string, error) {
	b := make([]byte, 18)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}

func (a *App) ProvisionParent(ctx context.Context, u domain.User, name, student string) (map[string]any, error) {
	if !u.Can("ADMIN", "", "") {
		return nil, Forbidden
	}
	password, err := temporaryPassword()
	if err != nil {
		return nil, err
	}
	username := "ph." + ID()
	id, err := a.CreateUser(ctx, u, NewUser{Username: username, Name: name, Password: password, Role: "PARENT", StudentID: student})
	if err != nil {
		return nil, err
	}
	return map[string]any{"id": id, "name": strings.TrimSpace(name), "username": username, "temporaryPassword": password}, nil
}

func (a *App) ChangePassword(ctx context.Context, u domain.User, current, next string) error {
	if len(current) > 72 || len(next) < 12 || len(next) > 72 || next == current {
		return Fail(400, "VALIDATION", "Mật khẩu mới cần 12–72 ký tự và khác mật khẩu hiện tại.")
	}
	return a.Change(ctx, u, "PASSWORD_CHANGED", u.ID, func(tx pgx.Tx) error {
		var hash string
		var version int
		var expired bool
		if err := tx.QueryRow(ctx, "SELECT password_hash,token_version,must_change_password AND temporary_password_expires_at IS NOT NULL AND temporary_password_expires_at<=now() FROM users WHERE id=$1 AND active FOR UPDATE", u.ID).Scan(&hash, &version, &expired); err != nil {
			return Forbidden
		}
		if version != u.TokenVersion || expired || bcrypt.CompareHashAndPassword([]byte(hash), []byte(current)) != nil {
			return Fail(400, "PASSWORD_MISMATCH", "Mật khẩu hiện tại chưa đúng hoặc thông tin tạm đã hết hạn.")
		}
		h, err := bcrypt.GenerateFromPassword([]byte(next), 12)
		if err != nil {
			return err
		}
		_, err = tx.Exec(ctx, "UPDATE users SET password_hash=$2,must_change_password=false,temporary_password_expires_at=NULL,token_version=token_version+1 WHERE id=$1", u.ID, string(h))
		return err
	})
}

func (a *App) ResetPassword(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	if !u.Can("ADMIN", "", "") || id == u.ID {
		return nil, Forbidden
	}
	password, err := temporaryPassword()
	if err != nil {
		return nil, err
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), 12)
	if err != nil {
		return nil, err
	}
	var username string
	err = a.Change(ctx, u, "TEMPORARY_PASSWORD_ISSUED", id, func(tx pgx.Tx) error {
		if err := tx.QueryRow(ctx, "SELECT username FROM users WHERE id=$1 AND school_id=$2 AND active FOR UPDATE", id, u.SchoolID).Scan(&username); err != nil {
			return Forbidden
		}
		_, err := tx.Exec(ctx, "UPDATE users SET password_hash=$2,must_change_password=true,temporary_password_expires_at=now()+interval '7 days',token_version=token_version+1 WHERE id=$1", id, string(hash))
		return err
	})
	if err != nil {
		return nil, err
	}
	return map[string]any{"username": username, "temporaryPassword": password}, nil
}

type CohortInput struct {
	Code      string `json:"code"`
	Name      string `json:"name"`
	EntryYear int    `json:"entryYear"`
}

func (a *App) CreateCohort(ctx context.Context, u domain.User, in CohortInput) (string, error) {
	if !u.Can("ADMIN", "", "") {
		return "", Forbidden
	}
	in.Code = strings.ToLower(strings.TrimSpace(in.Code))
	in.Name = strings.TrimSpace(in.Name)
	if !regexp.MustCompile(`^[a-z][a-z0-9]{1,11}$`).MatchString(in.Code) || len(in.Name) < 2 || len(in.Name) > 100 || in.EntryYear < 2000 || in.EntryYear > 2200 {
		return "", Fail(400, "VALIDATION", "Nhập mã khóa (k1), tên và năm nhập học hợp lệ.")
	}
	id := ID()
	err := a.Change(ctx, u, "COHORT_CREATED", id, func(tx pgx.Tx) error {
		_, err := tx.Exec(ctx, "INSERT INTO cohorts VALUES($1,$2,$3,$4,$5)", id, u.SchoolID, in.Code, in.Name, in.EntryYear)
		return err
	}, in)
	return id, err
}

type StudentRow struct {
	Name string `json:"name"`
	Code string `json:"code"`
}

func (a *App) IntakeCatalog(ctx context.Context, u domain.User) (map[string]any, error) {
	if !u.Can("ADMIN", "", "") {
		return nil, Forbidden
	}
	cohorts, err := Rows(ctx, a.DB, "SELECT * FROM cohorts WHERE school_id=$1 ORDER BY entry_year DESC,code", u.SchoolID)
	if err != nil {
		return nil, err
	}
	students, err := Rows(ctx, a.DB, `SELECT u.id,u.name,u.username,u.active,u.must_change_password,p.student_code,h.name cohort_name,e.class_id,c.name class_name,y.name year_name FROM users u JOIN student_profiles p ON p.user_id=u.id JOIN cohorts h ON h.id=p.cohort_id LEFT JOIN enrollments e ON e.student_id=u.id AND e.ended_at IS NULL LEFT JOIN classes c ON c.id=e.class_id LEFT JOIN academic_years y ON y.id=c.academic_year_id WHERE u.school_id=$1 ORDER BY h.entry_year DESC,p.student_code`, u.SchoolID)
	return map[string]any{"cohorts": cohorts, "students": students}, err
}

type IntakeInput struct {
	CohortID string       `json:"cohortId"`
	ClassID  string       `json:"classId"`
	Rows     []StudentRow `json:"rows"`
	Confirm  bool         `json:"confirm"`
}

func studentLoginName(name, code string) string {
	var normalized strings.Builder
	for _, r := range strings.ToLower(norm.NFD.String(name)) {
		if r == 'đ' {
			r = 'd'
		}
		if r >= 'a' && r <= 'z' || r == ' ' || r == '\t' || r == '\n' || r == '\r' {
			normalized.WriteRune(r)
		}
	}
	words := strings.Fields(normalized.String())
	prefix := "hs"
	if len(words) > 0 {
		prefix = words[len(words)-1]
		for _, word := range words[:len(words)-1] {
			prefix += word[:1]
		}
	}
	return prefix + strings.ToLower(code)
}

func intakeRows(ctx context.Context, q Queryer, u domain.User, in IntakeInput) ([]map[string]any, error) {
	if len(in.Rows) < 1 || len(in.Rows) > 100 {
		return nil, Fail(400, "VALIDATION", "Mỗi đợt nhập từ 1–100 học sinh.")
	}
	var cohort string
	if err := q.QueryRow(ctx, "SELECT code FROM cohorts WHERE id=$1 AND school_id=$2", in.CohortID, u.SchoolID).Scan(&cohort); err != nil {
		return nil, Forbidden
	}
	var valid bool
	if err := q.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM classes c WHERE c.id=$1 AND c.school_id=$2 AND c.academic_year_id IS NOT NULL)", in.ClassID, u.SchoolID).Scan(&valid); err != nil {
		return nil, err
	}
	if !valid {
		return nil, Fail(400, "VALIDATION", "Chọn lớp đã có năm học.")
	}
	out := []map[string]any{}
	seen := map[string]bool{}
	for i, row := range in.Rows {
		code := strings.ToLower(strings.TrimSpace(row.Code))
		name := strings.TrimSpace(row.Name)
		username := studentLoginName(name, code)
		message := ""
		if len(name) < 2 || len(name) > 100 || !regexp.MustCompile(`^[a-z0-9]{1,20}$`).MatchString(code) {
			message = "Tên hoặc mã học sinh không hợp lệ."
		} else if seen[code] {
			message = "Mã trùng trong danh sách."
		} else {
			var exists bool
			if err := q.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM student_profiles WHERE school_id=$1 AND student_code=$2 UNION ALL SELECT 1 FROM users WHERE username=$3)", u.SchoolID, code, username).Scan(&exists); err != nil {
				return nil, err
			}
			if exists {
				message = "Mã học sinh hoặc username đã tồn tại; không tạo lại."
			}
		}
		seen[code] = true
		out = append(out, map[string]any{"row": i + 1, "name": name, "code": code, "username": username, "error": message})
	}
	return out, nil
}
func (a *App) Intake(ctx context.Context, u domain.User, in IntakeInput) (map[string]any, error) {
	if !u.Can("ADMIN", "", "") {
		return nil, Forbidden
	}
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
		return nil, err
	}
	rows, err := intakeRows(ctx, tx, u, in)
	if err != nil {
		return nil, err
	}
	valid := true
	for _, r := range rows {
		if r["error"] != "" {
			valid = false
		}
	}
	if !in.Confirm {
		return map[string]any{"rows": rows, "valid": valid}, nil
	}
	if !valid {
		return nil, Fail(409, "INTAKE_CONFLICT", "Danh sách có lỗi hoặc đã thay đổi. Xem trước lại trước khi cấp tài khoản.")
	}
	credentials := []map[string]any{}
	for _, r := range rows {
		id := ID()
		password, err := temporaryPassword()
		if err != nil {
			return nil, err
		}
		hash, err := bcrypt.GenerateFromPassword([]byte(password), 12)
		if err != nil {
			return nil, err
		}
		if _, err = tx.Exec(ctx, "INSERT INTO users(id,school_id,username,name,password_hash,must_change_password,temporary_password_expires_at) VALUES($1,$2,$3,$4,$5,true,now()+interval '7 days')", id, u.SchoolID, r["username"], r["name"], string(hash)); err != nil {
			return nil, err
		}
		if _, err = tx.Exec(ctx, "INSERT INTO student_profiles VALUES($1,$2,$3,$4)", id, u.SchoolID, in.CohortID, r["code"]); err != nil {
			return nil, err
		}
		if _, err = tx.Exec(ctx, "INSERT INTO enrollments(id,school_id,student_id,class_id) VALUES($1,$2,$3,$4)", ID(), u.SchoolID, id, in.ClassID); err != nil {
			return nil, err
		}
		if err = a.Audit(ctx, tx, u, "STUDENT_ENROLLED", id, map[string]any{"cohortId": in.CohortID, "code": r["code"], "classId": in.ClassID}); err != nil {
			return nil, err
		}
		credentials = append(credentials, map[string]any{"id": id, "name": r["name"], "code": r["code"], "username": r["username"], "temporaryPassword": password})
	}
	if err = tx.Commit(ctx); err != nil {
		return nil, err
	}
	return map[string]any{"credentials": credentials}, nil
}

func (a *App) EnrollmentHistory(ctx context.Context, u domain.User, student string) ([]map[string]any, error) {
	if !u.Can("ADMIN", "", "") && u.ID != student {
		var linked bool
		if !u.Can("PARENT", "", "") {
			return nil, Forbidden
		}
		if err := a.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM parent_links WHERE parent_id=$1 AND student_id=$2 AND school_id=$3)", u.ID, student, u.SchoolID).Scan(&linked); err != nil {
			return nil, err
		}
		if !linked {
			return nil, Forbidden
		}
	}
	return Rows(ctx, a.DB, `SELECT e.id,e.started_at,e.ended_at,c.id class_id,c.name,c.grade,y.name year_name,p.student_code,h.name cohort_name FROM enrollments e JOIN classes c ON c.id=e.class_id LEFT JOIN academic_years y ON y.id=c.academic_year_id LEFT JOIN student_profiles p ON p.user_id=e.student_id LEFT JOIN cohorts h ON h.id=p.cohort_id WHERE e.student_id=$1 AND e.school_id=$2 ORDER BY e.started_at DESC`, student, u.SchoolID)
}

type TransferInput struct {
	ClassID string `json:"classId"`
	Reason  string `json:"reason"`
}

func (a *App) TransferStudent(ctx context.Context, u domain.User, id string, in TransferInput) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	if len(strings.TrimSpace(in.Reason)) < 5 || len(in.Reason) > 500 {
		return Fail(400, "VALIDATION", "Ghi lý do chuyển lớp (5–500 ký tự).")
	}
	return a.Change(ctx, u, "STUDENT_CLASS_CHANGED", id, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, "SELECT id FROM users WHERE id=$1 AND school_id=$2 FOR UPDATE", id, u.SchoolID); err != nil {
			return err
		}
		var valid bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users u JOIN classes c ON c.school_id=u.school_id WHERE u.id=$1 AND u.school_id=$2 AND c.id=$3 AND c.academic_year_id IS NOT NULL AND EXISTS(SELECT 1 FROM effective_assignments WHERE user_id=u.id AND role='STUDENT'))`, id, u.SchoolID, in.ClassID).Scan(&valid); err != nil {
			return err
		}
		if !valid {
			return Forbidden
		}
		var blocked bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM participants p JOIN test_sessions s ON s.id=p.session_id WHERE p.student_id=$1 AND s.state IN ('WAITING_ROOM','IN_PROGRESS'))`, id).Scan(&blocked); err != nil {
			return err
		}
		if blocked {
			return Fail(409, "ACTIVE_EXAM", "Chưa chuyển lớp khi học sinh đang có phòng thi chưa kết thúc.")
		}
		var current string
		err := tx.QueryRow(ctx, "SELECT class_id FROM enrollments WHERE student_id=$1 AND ended_at IS NULL FOR UPDATE", id).Scan(&current)
		if err != nil && err != pgx.ErrNoRows {
			return err
		}
		if current == in.ClassID {
			return Fail(409, "SAME_CLASS", "Học sinh đã ở lớp này.")
		}
		if _, err = tx.Exec(ctx, "UPDATE enrollments SET ended_at=now() WHERE student_id=$1 AND ended_at IS NULL", id); err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, "INSERT INTO enrollments(id,school_id,student_id,class_id) VALUES($1,$2,$3,$4)", ID(), u.SchoolID, id, in.ClassID); err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, "DELETE FROM assignments WHERE user_id=$1 AND role='STUDENT'", id); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, "UPDATE users SET token_version=token_version+1 WHERE id=$1", id)
		return err
	}, in)
}
