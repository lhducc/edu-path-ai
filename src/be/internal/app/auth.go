package app

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"strconv"
	"strings"
	"time"

	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
)

type Claims struct {
	Subject string `json:"sub"`
	Expiry  int64  `json:"exp"`
	Issued  int64  `json:"iat"`
	Version int    `json:"ver"`
}

func sign(secret, payload string) string {
	h := hmac.New(sha256.New, []byte(secret))
	h.Write([]byte(payload))
	return base64.RawURLEncoding.EncodeToString(h.Sum(nil))
}
func Token(secret string, u domain.User, now time.Time) string {
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	body := base64.RawURLEncoding.EncodeToString(JSON(Claims{u.ID, now.Add(8 * time.Hour).Unix(), now.Unix(), u.TokenVersion}))
	return header + "." + body + "." + sign(secret, header+"."+body)
}
func Verify(secret, token string, now time.Time) (Claims, error) {
	var c Claims
	p := strings.Split(token, ".")
	if len(secret) < 32 || len(token) > 4096 || len(p) != 3 || !hmac.Equal([]byte(sign(secret, p[0]+"."+p[1])), []byte(p[2])) {
		return c, errors.New("invalid signature")
	}
	h, err := base64.RawURLEncoding.DecodeString(p[0])
	if err != nil {
		return c, err
	}
	var header struct {
		Alg string `json:"alg"`
		Typ string `json:"typ"`
	}
	if json.Unmarshal(h, &header) != nil || header.Alg != "HS256" || header.Typ != "JWT" {
		return c, errors.New("invalid algorithm")
	}
	b, err := base64.RawURLEncoding.DecodeString(p[1])
	if err != nil {
		return c, err
	}
	if err = json.Unmarshal(b, &c); err != nil {
		return c, err
	}
	if c.Subject == "" || c.Version < 0 || c.Issued <= 0 || c.Expiry <= c.Issued || c.Expiry-c.Issued > 8*3600 || c.Expiry <= now.Unix() || c.Issued > now.Add(time.Minute).Unix() {
		return c, errors.New("expired token")
	}
	return c, nil
}
func (a *App) User(ctx context.Context, id string) (domain.User, error) {
	u := domain.User{Assignments: []domain.Assignment{}}
	err := a.DB.QueryRow(ctx, "SELECT id,school_id,username,name,token_version,must_change_password FROM users WHERE id=$1 AND active", id).Scan(&u.ID, &u.SchoolID, &u.Username, &u.Name, &u.TokenVersion, &u.MustChangePassword)
	if errors.Is(err, pgx.ErrNoRows) {
		return u, Fail(401, "UNAUTHENTICATED", "Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.")
	}
	if err != nil {
		return u, err
	}
	rows, err := a.DB.Query(ctx, "SELECT a.role,a.subject,COALESCE(a.class_id,''),COALESCE(c.grade,0) FROM effective_assignments a LEFT JOIN classes c ON c.id=a.class_id WHERE a.user_id=$1 ORDER BY a.role,a.subject,c.grade,c.name", id)
	if err != nil {
		return u, err
	}
	defer rows.Close()
	for rows.Next() {
		var v domain.Assignment
		if err = rows.Scan(&v.Role, &v.Subject, &v.ClassID, &v.Grade); err != nil {
			return u, err
		}
		u.Assignments = append(u.Assignments, v)
	}
	if err = rows.Err(); err != nil {
		return u, err
	}
	rows.Close()
	metadata, e := Rows(ctx, a.DB, `SELECT value FROM school_setup_metadata WHERE school_id=$1`, u.SchoolID)
	if e != nil {
		return u, e
	}
	meta := setupMap{}
	if len(metadata) > 0 {
		meta = setupObject(metadata[0]["value"])
	}
	for _, assignment := range u.Assignments {
		if assignment.Role == "SUBJECT_HEAD" {
			scopes := setupObjects(meta["heads"])
			expanded := []domain.Assignment{}
			for _, as := range u.Assignments {
				matched := false
				if as.Role == "SUBJECT_HEAD" {
					for _, scope := range scopes {
						if scope["userId"] == u.ID && scope["subject"] == as.Subject {
							matched = true
							for _, grade := range setupStrings(scope["grades"]) {
								g, e := strconv.Atoi(grade)
								if e != nil {
									return u, e
								}
								copy := as
								copy.Grade = g
								expanded = append(expanded, copy)
							}
						}
					}
				}
				if !matched {
					expanded = append(expanded, as)
				}
			}
			u.Assignments = expanded
			break
		}
	}
	if !u.Can("TEACHER", "", "") {
		if stringValue(setupObject(setupObject(meta["staff"])[u.ID]), "role") == "TEACHER" {
			u.Assignments = append(u.Assignments, domain.Assignment{Role: "TEACHER"})
		}
	}
	return u, nil
}
func (a *App) Login(ctx context.Context, username, password, ip string) (domain.User, error) {
	var zero domain.User
	username = strings.ToLower(strings.TrimSpace(username))
	if len(username) > 80 || len(password) > 72 {
		return zero, Fail(401, "LOGIN_FAILED", "Tên đăng nhập hoặc mật khẩu chưa đúng.")
	}
	if err := a.checkLoginRate(ctx, username, ip); err != nil {
		return zero, err
	}
	var err error
	var id, hash string
	err = a.DB.QueryRow(ctx, "SELECT id,password_hash FROM users WHERE username=$1 AND active AND (NOT must_change_password OR temporary_password_expires_at IS NULL OR temporary_password_expires_at>now())", strings.ToLower(strings.TrimSpace(username))).Scan(&id, &hash)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return zero, err
	}
	if errors.Is(err, pgx.ErrNoRows) || bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) != nil {
		if limitErr := a.recordLoginFailure(ctx, ip); limitErr != nil {
			return zero, limitErr
		}
		return zero, Fail(401, "LOGIN_FAILED", "Tên đăng nhập hoặc mật khẩu chưa đúng.")
	}
	u, err := a.User(ctx, id)
	if err != nil {
		return zero, err
	}
	err = a.Change(ctx, u, "USER_LOGGED_IN", id, func(tx pgx.Tx) error {
		var currentHash string
		var version int
		var expired bool
		if err := tx.QueryRow(ctx, "SELECT password_hash,token_version,must_change_password AND temporary_password_expires_at IS NOT NULL AND temporary_password_expires_at<=now() FROM users WHERE id=$1 AND active FOR UPDATE", id).Scan(&currentHash, &version, &expired); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return Fail(401, "LOGIN_FAILED", "Tên đăng nhập hoặc mật khẩu chưa đúng.")
			}
			return err
		}
		if currentHash != hash || version != u.TokenVersion || expired {
			return Fail(401, "LOGIN_FAILED", "Tên đăng nhập hoặc mật khẩu chưa đúng.")
		}
		_, err := tx.Exec(ctx, "DELETE FROM login_limits WHERE key=$1", "account:"+username)
		return err
	})
	if err != nil {
		return zero, err
	}
	return u, nil
}
func (a *App) Bootstrap(ctx context.Context, username, password string) error {
	return a.bootstrap(ctx, username, password, false)
}

// BootstrapEmpty starts owner-led setup without sample classes or subjects.
func (a *App) BootstrapEmpty(ctx context.Context, username, password string) error {
	return a.bootstrap(ctx, username, password, true)
}

func (a *App) bootstrap(ctx context.Context, username, password string, empty bool) error {
	if len(password) < 12 || len(password) > 72 || username == "" {
		return errors.New("bootstrap requires username and password of 12–72 bytes")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), 12)
	if err != nil {
		return err
	}
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var count int
	if err = tx.QueryRow(ctx, "SELECT count(*) FROM users").Scan(&count); err != nil {
		return err
	}
	if count != 0 {
		return errors.New("bootstrap only allowed on an empty installation")
	}
	if empty {
		_, err = tx.Exec(ctx, "INSERT INTO schools VALUES('school-demo','Nhà trường mới')")
	} else {
		_, err = tx.Exec(ctx, "INSERT INTO schools VALUES('school-demo','THCS EduPath'); INSERT INTO subjects VALUES('school-demo','TIN6','Tin học'); INSERT INTO classes(id,school_id,name,grade) VALUES('class-6a','school-demo','6A',6)")
	}
	if err != nil {
		return err
	}
	id := ID()
	if _, err = tx.Exec(ctx, "INSERT INTO users(id,school_id,username,name,password_hash) VALUES($1,'school-demo',$2,'Quản trị trường',$3)", id, strings.ToLower(username), string(hash)); err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, "INSERT INTO school_roles(user_id,school_id,role) VALUES($1,'school-demo','ADMIN')", id); err != nil {
		return err
	}
	u := domain.User{ID: id, SchoolID: "school-demo"}
	if err = a.Audit(ctx, tx, u, "INSTALLATION_BOOTSTRAPPED", id, map[string]any{"emptySchool": empty}); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

type NewUser struct {
	Username  string `json:"username"`
	Name      string `json:"name"`
	Password  string `json:"password"`
	Role      string `json:"role"`
	ClassID   string `json:"classId"`
	StudentID string `json:"studentId"`
	Subject   string `json:"subject"`
}

func (a *App) CreateUser(ctx context.Context, u domain.User, in NewUser) (string, error) {
	if !u.Can("ADMIN", "", "") {
		return "", Forbidden
	}
	if in.Role == "STUDENT" {
		return "", Fail(400, "INTAKE_REQUIRED", "Cấp tài khoản học sinh tại Khóa & nhập học để giữ mã và lịch sử.")
	}
	in.Name = strings.TrimSpace(in.Name)
	in.Username = strings.ToLower(strings.TrimSpace(in.Username))
	valid := map[string]bool{"ADMIN": true, "SUBJECT_HEAD": true, "TEACHER": true, "STUDENT": true, "PARENT": true}
	if !valid[in.Role] || len(in.Password) < 12 || len(in.Password) > 72 || len(in.Name) < 2 || len(in.Name) > 100 || len(in.Username) < 3 || len(in.Username) > 80 {
		return "", Fail(400, "VALIDATION", "Điền họ tên, tài khoản, vai trò và mật khẩu 12–72 ký tự.")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), 12)
	if err != nil {
		return "", err
	}
	id := ID()
	err = a.Change(ctx, u, "USER_CREATED", id, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT id FROM schools WHERE id=$1 FOR UPDATE", u.SchoolID); err != nil {
			return err
		}
		var exists bool
		if err := tx.QueryRow(ctx, "SELECT ($4 IN ('ADMIN','PARENT')) OR EXISTS(SELECT 1 FROM subjects s WHERE s.school_id=$2 AND s.code=$3 AND ($4='SUBJECT_HEAD' OR EXISTS(SELECT 1 FROM class_subjects cs WHERE cs.class_id=$1 AND cs.school_id=$2 AND cs.subject=$3)))", in.ClassID, u.SchoolID, in.Subject, in.Role).Scan(&exists); err != nil {
			return err
		}
		if !exists {
			return Forbidden
		}
		if _, err := tx.Exec(ctx, "INSERT INTO users(id,school_id,username,name,password_hash,must_change_password,temporary_password_expires_at) VALUES($1,$2,$3,$4,$5,true,now()+interval '7 days')", id, u.SchoolID, strings.ToLower(strings.TrimSpace(in.Username)), in.Name, string(hash)); err != nil {
			return err
		}
		switch in.Role {
		case "ADMIN", "PARENT":
			if _, err := tx.Exec(ctx, "INSERT INTO school_roles VALUES($1,$2,$3)", id, u.SchoolID, in.Role); err != nil {
				return err
			}
		case "SUBJECT_HEAD":
			if _, err := tx.Exec(ctx, "INSERT INTO subject_heads VALUES($1,$2,$3)", id, u.SchoolID, in.Subject); err != nil {
				return err
			}
		default:
			if _, err := tx.Exec(ctx, "INSERT INTO assignments(user_id,role,class_id,subject,school_id) VALUES($1,$2,$3,$4,$5)", id, in.Role, in.ClassID, in.Subject, u.SchoolID); err != nil {
				return err
			}
		}
		if in.Role == "PARENT" {
			var child bool
			if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM users s JOIN effective_assignments a ON a.user_id=s.id WHERE s.id=$1 AND s.school_id=$2 AND a.role='STUDENT')", in.StudentID, u.SchoolID).Scan(&child); err != nil {
				return err
			}
			if !child {
				return Fail(400, "PARENT_LINK_REQUIRED", "Chọn học sinh để liên kết phụ huynh.")
			}
			_, err := tx.Exec(ctx, "INSERT INTO parent_links(parent_id,student_id,school_id) VALUES($1,$2,$3)", id, in.StudentID, u.SchoolID)
			return err
		}
		return nil
	}, map[string]string{"role": in.Role, "subject": in.Subject, "classId": in.ClassID, "studentId": in.StudentID})
	return id, err
}
