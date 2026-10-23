package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"fmt"
	"github.com/jackc/pgx/v5"
	"strconv"
	"strings"
	"time"
)

type setupMap = map[string]any

func setupObjects(v any) []setupMap {
	var out []setupMap
	_ = json.Unmarshal(JSON(v), &out)
	if out == nil {
		return []setupMap{}
	}
	return out
}
func setupStrings(v any) []string { var out []string; _ = json.Unmarshal(JSON(v), &out); return out }
func setupObject(v any) setupMap {
	var out setupMap
	_ = json.Unmarshal(JSON(v), &out)
	if out == nil {
		return setupMap{}
	}
	return out
}
func setupFind(rows []setupMap, id string) (setupMap, error) {
	for _, r := range rows {
		if stringValue(r, "id") == id {
			return r, nil
		}
	}
	return nil, Forbidden
}
func setupMeta(ctx context.Context, db Queryer, school string) (setupMap, error) {
	rows, err := Rows(ctx, db, `SELECT value FROM school_setup_metadata WHERE school_id=$1`, school)
	if err != nil {
		return nil, err
	}
	m := setupMap{}
	if len(rows) > 0 {
		m = setupObject(rows[0]["value"])
	}
	for _, key := range []string{"grades", "templates", "teaching", "heads", "eligibility"} {
		if m[key] == nil {
			m[key] = []setupMap{}
		}
	}
	if len(setupObjects(m["grades"])) == 0 {
		for i := 6; i <= 9; i++ {
			m["grades"] = append(setupObjects(m["grades"]), setupMap{"id": strconv.Itoa(i), "name": fmt.Sprintf("Khối %d", i)})
		}
	}
	if m["curriculum"] == nil {
		m["curriculum"] = setupMap{}
	}
	curriculum := setupObject(m["curriculum"])
	subjects, e := Rows(ctx, db, `SELECT code FROM subjects WHERE school_id=$1`, school)
	if e != nil {
		return nil, e
	}
	for _, g := range setupObjects(m["grades"]) {
		id := stringValue(g, "id")
		if curriculum[id] == nil {
			codes := []string{}
			for _, subject := range subjects {
				codes = append(codes, stringValue(subject, "code"))
			}
			curriculum[id] = codes
		}
	}
	m["curriculum"] = curriculum
	if m["staff"] == nil {
		m["staff"] = setupMap{}
	}
	return m, nil
}
func setupYear(ctx context.Context, db Queryer, school, id string) (setupMap, error) {
	return One(ctx, db, `SELECT *,end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date expired FROM academic_years WHERE id=$1 AND school_id=$2`, id, school)
}
func setupWritable(y setupMap) error {
	if y["expired"] == true || y["status"] == "CLOSED" {
		return Fail(409, "YEAR_READ_ONLY", "Năm học đã kết thúc, chỉ được xem dữ liệu.")
	}
	return nil
}
func (a *App) SetupCatalog(ctx context.Context, u domain.User) (setupMap, error) {
	if !u.Can("ADMIN", "", "") {
		return nil, Forbidden
	}
	return a.setupCatalog(ctx, a.DB, u)
}
func (a *App) setupCatalog(ctx context.Context, db Queryer, u domain.User) (setupMap, error) {
	m, err := setupMeta(ctx, db, u.SchoolID)
	if err != nil {
		return nil, err
	}
	queries := map[string]string{
		"classes":       `SELECT c.*,c.setup_revision revision,c.setup_status status,y.name year_name,(SELECT count(*) FROM enrollments e WHERE e.class_id=c.id AND e.ended_at IS NULL) student_count FROM classes c JOIN academic_years y ON y.id=c.academic_year_id WHERE c.school_id=$1 ORDER BY c.grade,c.name`,
		"years":         `SELECT * FROM academic_years WHERE school_id=$1 ORDER BY start_date DESC`,
		"subjects":      `SELECT * FROM subjects WHERE school_id=$1 ORDER BY name`,
		"cohorts":       `SELECT *,intake_status "intakeStatus" FROM cohorts WHERE school_id=$1 ORDER BY entry_year,code`,
		"profiles":      `SELECT u.id,u.name,u.username,p.student_code,p.cohort_id "cohortId",h.name cohort_name,p.credentials_issued "credentialsIssued",p.profile_details FROM student_profiles p JOIN users u ON u.id=p.user_id JOIN cohorts h ON h.id=p.cohort_id WHERE p.school_id=$1 ORDER BY p.student_code`,
		"users":         `SELECT id,name,username,active,must_change_password "mustChangePassword" FROM users WHERE school_id=$1 ORDER BY name,id`,
		"assignments":   `SELECT a.*,u.name user_name,c.name class_name FROM effective_assignments a JOIN users u ON u.id=a.user_id LEFT JOIN classes c ON c.id=a.class_id WHERE u.school_id=$1`,
		"enrollments":   `SELECT e.*,c.grade,c.academic_year_id year_id,c.name class_name,y.name year_name FROM enrollments e JOIN classes c ON c.id=e.class_id JOIN academic_years y ON y.id=c.academic_year_id WHERE e.school_id=$1`,
		"parentLinks":   `SELECT * FROM parent_links WHERE school_id=$1`,
		"classSubjects": `SELECT * FROM class_subjects WHERE school_id=$1`,
		"sources":       `SELECT id,subject,grade,status FROM knowledge_versions WHERE school_id=$1`,
	}
	for k, q := range queries {
		rows, e := Rows(ctx, db, q, u.SchoolID)
		if e != nil {
			return nil, e
		}
		m[k] = rows
	}
	years := setupObjects(m["years"])
	for _, y := range years {
		details := setupObject(y["setup_details"])
		for k, v := range details {
			y[k] = v
		}
		if y["status"] == "PREPARING" {
			y["status"] = "PLANNING"
		}
		y["active"] = y["status"] == "ACTIVE"
	}
	m["years"] = years
	users := setupObjects(m["users"])
	staff := setupObject(m["staff"])
	assignments := setupObjects(m["assignments"])
	for _, person := range users {
		roles := []string{}
		seen := map[string]bool{}
		for _, assignment := range assignments {
			if assignment["user_id"] == person["id"] {
				r := stringValue(assignment, "role")
				if !seen[r] {
					roles = append(roles, r)
					seen[r] = true
				}
			}
		}
		extra := setupObject(staff[stringValue(person, "id")])
		for k, v := range extra {
			if k != "role" {
				person[k] = v
			}
		}
		if role := stringValue(extra, "role"); role != "" && !seen[role] {
			roles = append(roles, role)
		}
		person["roles"] = roles
	}
	m["users"] = users
	profiles := setupObjects(m["profiles"])
	for _, p := range profiles {
		for k, v := range setupObject(p["profile_details"]) {
			p[k] = v
		}
		delete(p, "profile_details")
		if p["entryGrade"] == nil {
			p["entryGrade"] = "6"
		}
		if p["dob"] == nil {
			p["dob"] = ""
		}
	}
	m["profiles"] = profiles
	drafts, homeroom := setupMap{}, setupMap{}
	classes := setupObjects(m["classes"])
	teaching := setupObjects(m["teaching"])
	heads := setupObjects(m["heads"])
	for _, c := range classes {
		id := stringValue(c, "id")
		homeroom[id] = c["homeroom_teacher_id"]
		d := setupObject(c["setup_draft"])
		if len(d) == 0 {
			students := []string{}
			teachers := setupMap{}
			for _, e := range setupObjects(m["enrollments"]) {
				if e["class_id"] == id && e["ended_at"] == nil {
					students = append(students, stringValue(e, "student_id"))
				}
			}
			for _, as := range assignments {
				if as["class_id"] == id && as["role"] == "TEACHER" {
					teachers[stringValue(as, "subject")] = as["user_id"]
				}
			}
			d = setupMap{"studentIds": students, "teachers": teachers, "homeroom": c["homeroom_teacher_id"], "sourceClassId": ""}
		}
		drafts[id] = d
	}
	for _, as := range assignments {
		if as["role"] == "TEACHER" || as["role"] == "SUBJECT_HEAD" {
			target := &teaching
			if as["role"] == "SUBJECT_HEAD" {
				target = &heads
			}
			found := false
			for _, s := range *target {
				if s["userId"] == as["user_id"] && s["subject"] == as["subject"] {
					found = true
				}
			}
			if !found {
				grades := []string{"6", "7", "8", "9"}
				if as["class_id"] != nil {
					if c, e := setupFind(classes, stringValue(as, "class_id")); e == nil {
						grades = []string{fmt.Sprint(c["grade"])}
					}
				}
				*target = append(*target, setupMap{"userId": as["user_id"], "subject": as["subject"], "grades": grades})
			}
		}
	}
	m["teaching"], m["heads"], m["drafts"], m["homeroom"] = teaching, heads, drafts, homeroom
	curriculum := setupObject(m["curriculum"])
	for _, g := range setupObjects(m["grades"]) {
		id := stringValue(g, "id")
		if curriculum[id] == nil {
			codes := []string{}
			for _, s := range setupObjects(m["subjects"]) {
				codes = append(codes, stringValue(s, "code"))
			}
			curriculum[id] = codes
		}
	}
	m["curriculum"] = curriculum
	summaries := []setupMap{}
	for _, year := range years {
		metrics, e := a.setupMetrics(ctx, db, u.SchoolID, stringValue(year, "id"))
		if e != nil {
			return nil, e
		}
		summaries = append(summaries, setupMap{"yearId": year["id"], "metrics": metrics})
	}
	m["yearSummaries"] = summaries
	return m, nil
}

func (a *App) SetupChange(ctx context.Context, u domain.User, action string, v setupMap) (any, error) {
	if !u.Can("ADMIN", "", "") {
		return nil, Forbidden
	}
	if action == "reset-account" {
		out, err := a.ResetPassword(ctx, u, stringValue(v, "userId"))
		if err != nil {
			return nil, err
		}
		out["password"] = out["temporaryPassword"]
		return out, nil
	}
	for _, key := range []string{"entryYear", "start", "end", "revision"} {
		if value, ok := v[key].(string); ok {
			n, e := strconv.Atoi(value)
			if e != nil {
				return nil, Fail(400, "VALIDATION", "Giá trị số không hợp lệ.")
			}
			v[key] = n
		}
	}
	var result any = setupMap{}
	err := a.Change(ctx, u, "SCHOOL_SETUP_"+strings.ToUpper(strings.ReplaceAll(action, "-", "_")), u.SchoolID, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `SELECT id FROM schools WHERE id=$1 FOR UPDATE`, u.SchoolID); err != nil {
			return err
		}
		m, err := setupMeta(ctx, tx, u.SchoolID)
		if err != nil {
			return err
		}
		switch action {
		case "grades":
			code := stringValue(v, "code")
			n, e := strconv.Atoi(code)
			if e != nil || n < 6 || n > 9 {
				return Fail(400, "VALIDATION", "Chọn khối 6–9.")
			}
			for _, g := range setupObjects(m["grades"]) {
				if g["id"] == code {
					return Fail(409, "DUPLICATE_GRADE", "Khối đã tồn tại.")
				}
			}
			m["grades"] = append(setupObjects(m["grades"]), setupMap{"id": code, "name": stringValue(v, "name")})
		case "templates", "template-range":
			templates := setupObjects(m["templates"])
			if action == "templates" {
				grade := stringValue(v, "grade")
				name := strings.TrimSpace(stringValue(v, "name"))
				id := stringValue(v, "id")
				if len(name) < 2 || len(name) > 50 {
					return Fail(400, "VALIDATION", "Nhập tên mẫu lớp hợp lệ.")
				}
				if _, e := setupFind(setupObjects(m["grades"]), grade); e != nil {
					return e
				}
				for _, t := range templates {
					if t["id"] != id && strings.EqualFold(stringValue(t, "name"), name) {
						return Fail(409, "DUPLICATE_TEMPLATE", "Mẫu lớp đã tồn tại.")
					}
				}
				if id != "" {
					t, e := setupFind(templates, id)
					if e != nil {
						return e
					}
					t["name"] = name
					t["grade"] = grade
					t["sourceId"] = stringValue(v, "sourceId")
				} else {
					templates = append(templates, setupMap{"id": ID(), "name": name, "grade": grade, "sourceId": stringValue(v, "sourceId")})
				}
			} else {
				start, end := intValue(v, "start"), intValue(v, "end")
				prefix := strings.ToUpper(stringValue(v, "prefix"))
				if start < 1 || end < start || end-start > 25 || !setupPrefix.MatchString(prefix) {
					return Fail(400, "VALIDATION", "Dãy mẫu lớp không hợp lệ.")
				}
				grades := setupStrings(v["grades"])
				if len(grades) == 0 {
					return Fail(400, "VALIDATION", "Chọn khối.")
				}
				for _, g := range grades {
					if _, e := setupFind(setupObjects(m["grades"]), g); e != nil {
						return e
					}
					for n := start; n <= end; n++ {
						name := fmt.Sprintf("%s%s%d", g, prefix, n)
						found := false
						for _, t := range templates {
							if strings.EqualFold(stringValue(t, "name"), name) {
								found = true
							}
						}
						if !found {
							templates = append(templates, setupMap{"id": ID(), "name": name, "grade": g, "sourceId": ""})
						}
					}
				}
			}
			m["templates"] = templates
		case "cohorts":
			code := strings.ToLower(strings.TrimSpace(stringValue(v, "code")))
			name := strings.TrimSpace(stringValue(v, "name"))
			entry := intValue(v, "entryYear")
			if !setupCohortCode.MatchString(code) || len(name) < 2 || len(name) > 100 || entry < 2000 || entry > 2200 {
				return Fail(400, "VALIDATION", "Nhập mã khóa k1, tên và năm hợp lệ.")
			}
			id := ID()
			if _, err = tx.Exec(ctx, `UPDATE cohorts SET intake_status='CLOSED' WHERE school_id=$1 AND entry_year<=$2`, u.SchoolID, entry); err != nil {
				return err
			}
			if _, err = tx.Exec(ctx, `INSERT INTO cohorts(id,school_id,code,name,entry_year,intake_status) VALUES($1,$2,$3,$4,$5,CASE WHEN EXISTS(SELECT 1 FROM cohorts WHERE school_id=$2 AND entry_year>$5) THEN 'CLOSED' ELSE 'OPEN' END)`, id, u.SchoolID, code, name, entry); err != nil {
				return err
			}
			result = setupMap{"id": id}
		case "close-cohort":
			if err = checkChanged(tx.Exec(ctx, `UPDATE cohorts SET intake_status='CLOSED' WHERE id=$1 AND school_id=$2 AND intake_status='OPEN'`, stringValue(v, "cohortId"), u.SchoolID)); err != nil {
				return err
			}
		default:
			result, err = a.setupWorkflow(ctx, tx, u, m, action, v)
			if err != nil {
				return err
			}
		}
		_, err = tx.Exec(ctx, `INSERT INTO school_setup_metadata(school_id,value) VALUES($1,$2) ON CONFLICT(school_id) DO UPDATE SET value=EXCLUDED.value`, u.SchoolID, JSON(m))
		return err
	}, setupMap{"operation": action})
	return result, err
}
func setupDate(value string) bool {
	t, e := time.Parse("2006-01-02", value)
	return e == nil && t.Format("2006-01-02") == value && value <= time.Now().Format("2006-01-02")
}
