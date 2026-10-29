package app

import (
	"context"
	"edupath/internal/domain"
	"fmt"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
	"regexp"
	"strconv"
	"strings"
	"time"
)

var setupPrefix = regexp.MustCompile(`^[A-Z]{1,5}$`)
var setupCohortCode = regexp.MustCompile(`^k[1-9][0-9]{0,3}$`)
var setupUsername = regexp.MustCompile(`^[a-z0-9._-]{3,80}$`)
var setupYearName = regexp.MustCompile(`^(20[0-9]{2})\s*[-–—]\s*(20[0-9]{2})$`)

func (a *App) setupWorkflow(ctx context.Context, tx pgx.Tx, u domain.User, m setupMap, action string, v setupMap) (any, error) {
	out := any(setupMap{})
	switch action {
	case "subjects":
		code, name := strings.ToUpper(strings.TrimSpace(stringValue(v, "code"))), strings.TrimSpace(stringValue(v, "name"))
		if !regexp.MustCompile(`^[A-Z][A-Z0-9_]{1,19}$`).MatchString(code) || len(name) < 2 || len(name) > 100 {
			return nil, Fail(400, "VALIDATION", "Kiểm tra mã và tên môn học.")
		}
		grades := setupStrings(v["grades"])
		if len(grades) == 0 {
			return nil, Fail(400, "VALIDATION", "Chọn ít nhất một khối.")
		}
		for _, g := range grades {
			if _, err := setupFind(setupObjects(m["grades"]), g); err != nil {
				return nil, err
			}
		}
		if _, err := tx.Exec(ctx, `INSERT INTO subjects(school_id,code,name) VALUES($1,$2,$3)`, u.SchoolID, code, name); err != nil {
			return nil, err
		}
		curriculum := setupObject(m["curriculum"])
		for _, g := range grades {
			curriculum[g] = append(setupStrings(curriculum[g]), code)
		}
		m["curriculum"] = curriculum
		return setupMap{}, nil
	case "years", "classes":
		yearID := stringValue(v, "yearId")
		if action == "years" {
			name := strings.TrimSpace(stringValue(v, "name"))
			match := setupYearName.FindStringSubmatch(name)
			if match == nil {
				return nil, Fail(400, "VALIDATION", "Tên năm học theo dạng 2026–2027.")
			}
			n, _ := strconv.Atoi(match[1])
			endN, _ := strconv.Atoi(match[2])
			if endN != n+1 {
				return nil, Fail(400, "VALIDATION", "Hai năm phải liên tiếp.")
			}
			start, end := stringValue(v, "startDate"), stringValue(v, "endDate")
			if start == "" {
				start = fmt.Sprintf("%d-09-01", n)
			}
			if end == "" {
				end = fmt.Sprintf("%d-05-31", n+1)
			}
			st, e1 := time.Parse("2006-01-02", start)
			en, e2 := time.Parse("2006-01-02", end)
			if e1 != nil || e2 != nil || !en.After(st) {
				return nil, Fail(400, "VALIDATION", "Kiểm tra ngày bắt đầu/kết thúc.")
			}
			var duplicate bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM academic_years WHERE school_id=$1 AND replace(replace(replace(replace(name,' ',''),'–','-'),'—','-'),E'\t','')=$2)`, u.SchoolID, match[1]+"-"+match[2]).Scan(&duplicate); err != nil {
				return nil, err
			}
			if duplicate {
				return nil, Fail(409, "DUPLICATE_YEAR", "Năm học đã tồn tại.")
			}
			choices := setupObjects(v["classes"])
			if len(choices) == 0 {
				return nil, Fail(400, "VALIDATION", "Chọn ít nhất một mẫu lớp.")
			}
			previous := stringValue(v, "previousYearId")
			if previous != "" {
				if _, err := setupYear(ctx, tx, u.SchoolID, previous); err != nil {
					return nil, err
				}
			}
			yearID = ID()
			if _, err := tx.Exec(ctx, `INSERT INTO academic_years(id,school_id,name,start_date,end_date,status,setup_details) VALUES($1,$2,$3,$4,$5,'PREPARING',$6)`, yearID, u.SchoolID, name, start, end, JSON(setupMap{"previousYearId": previous})); err != nil {
				return nil, err
			}
			for _, choice := range choices {
				t, err := setupFind(setupObjects(m["templates"]), stringValue(choice, "templateId"))
				if err != nil {
					return nil, err
				}
				if _, err = a.setupCreateClass(ctx, tx, u, m, yearID, stringValue(choice, "name"), stringValue(t, "grade"), stringValue(choice, "sourceClassId"), previous); err != nil {
					return nil, err
				}
			}
			return setupMap{"id": yearID}, nil
		}
		y, err := setupYear(ctx, tx, u.SchoolID, yearID)
		if err != nil {
			return nil, err
		}
		if err = setupWritable(y); err != nil {
			return nil, err
		}
		name, grade := stringValue(v, "name"), fmt.Sprint(v["grade"])
		if template := stringValue(v, "templateId"); template != "" {
			t, e := setupFind(setupObjects(m["templates"]), template)
			if e != nil {
				return nil, e
			}
			name, grade = stringValue(t, "name"), stringValue(t, "grade")
		}
		id, err := a.setupCreateClass(ctx, tx, u, m, yearID, name, grade, "", "")
		return setupMap{"id": id}, err
	case "open-year", "close-year", "year-report":
		y, err := setupYear(ctx, tx, u.SchoolID, stringValue(v, "yearId"))
		if err != nil {
			return nil, err
		}
		if err = setupWritable(y); err != nil {
			return nil, err
		}
		details := setupObject(y["setup_details"])
		if action == "open-year" {
			if y["status"] != "PREPARING" {
				return nil, InvalidState
			}
			var active bool
			if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM academic_years WHERE school_id=$1 AND status='ACTIVE' AND end_date>=(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND id<>$2)`, u.SchoolID, y["id"]).Scan(&active); err != nil {
				return nil, err
			}
			if active {
				return nil, Fail(409, "ACTIVE_YEAR", "Tổng kết năm hiện tại trước khi mở năm mới.")
			}
			_, err = tx.Exec(ctx, `UPDATE academic_years SET status='ACTIVE' WHERE id=$1`, y["id"])
			return out, err
		}
		if y["status"] != "ACTIVE" {
			return nil, InvalidState
		}
		metrics, err := a.setupMetrics(ctx, tx, u.SchoolID, stringValue(y, "id"))
		if err != nil {
			return nil, err
		}
		if action == "year-report" {
			text := strings.TrimSpace(stringValue(v, "text"))
			if text == "" {
				text = fmt.Sprintf("BÁO CÁO TỔNG KẾT NĂM HỌC %s\n\nNhà trường ghi nhận %v lớp, %v học sinh đã xếp lớp, %v giáo viên được phân công. Có %v kết quả được công bố.\n\nNhà trường rà soát số liệu và bổ sung nhận xét trước khi xác nhận báo cáo.", y["name"], metrics["classes"], metrics["students"], metrics["teachers"], metrics["publishedResults"])
			}
			if len(text) < 20 || len(text) > 30000 {
				return nil, Fail(400, "VALIDATION", "Báo cáo cần 20–30.000 ký tự.")
			}
			report := setupMap{"text": text, "metrics": metrics, "reviewed": v["reviewed"] == true, "updatedAt": time.Now().UTC()}
			details["report"] = report
			_, err = tx.Exec(ctx, `UPDATE academic_years SET setup_details=$2 WHERE id=$1`, y["id"], JSON(details))
			return report, err
		}
		report := setupObject(details["report"])
		if report["reviewed"] != true || string(JSON(report["metrics"])) != string(JSON(metrics)) {
			return nil, Fail(409, "REPORT_REVIEW_REQUIRED", "Rà soát báo cáo với số liệu hiện tại trước khi tổng kết.")
		}
		_, err = tx.Exec(ctx, `UPDATE academic_years SET status='CLOSED' WHERE id=$1`, y["id"])
		return out, err
	case "profile-import":
		return a.setupImportProfiles(ctx, tx, u, m, v)
	case "credentials":
		ids := setupStrings(v["studentIds"])
		if len(ids) == 0 || len(ids) > 200 {
			return nil, Fail(400, "VALIDATION", "Chọn 1–200 học sinh.")
		}
		credentials := []setupMap{}
		seen := map[string]bool{}
		for _, id := range ids {
			if seen[id] {
				continue
			}
			seen[id] = true
			p, err := One(ctx, tx, `SELECT p.*,u.name,u.username,c.name class_name,y.name year_name,y.status,y.end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date expired FROM student_profiles p JOIN users u ON u.id=p.user_id JOIN enrollments e ON e.student_id=p.user_id AND e.ended_at IS NULL JOIN classes c ON c.id=e.class_id JOIN academic_years y ON y.id=c.academic_year_id WHERE p.user_id=$1 AND p.school_id=$2`, id, u.SchoolID)
			if err != nil {
				return nil, Fail(409, "ENROLLMENT_REQUIRED", "Xếp lớp trước khi cấp tài khoản.")
			}
			if err = setupWritable(p); err != nil {
				return nil, err
			}
			if p["credentials_issued"] == true {
				continue
			}
			password, err := temporaryPassword()
			if err != nil {
				return nil, err
			}
			hash, err := bcrypt.GenerateFromPassword([]byte(password), 12)
			if err != nil {
				return nil, err
			}
			if _, err = tx.Exec(ctx, `UPDATE users SET active=true,password_hash=$2,must_change_password=true,temporary_password_expires_at=now()+interval '7 days',token_version=token_version+1 WHERE id=$1`, id, string(hash)); err != nil {
				return nil, err
			}
			if _, err = tx.Exec(ctx, `UPDATE student_profiles SET credentials_issued=true WHERE user_id=$1`, id); err != nil {
				return nil, err
			}
			credentials = append(credentials, setupMap{"name": p["name"], "username": p["username"], "password": password, "className": p["class_name"], "yearName": p["year_name"], "code": p["student_code"], "mustChangePassword": true})
		}
		if len(credentials) == 0 {
			return nil, Fail(409, "ALREADY_ISSUED", "Các tài khoản đã được cấp; dùng cấp lại mật khẩu nếu cần.")
		}
		return credentials, nil
	case "eligibility", "eligibility-batch":
		y, err := setupYear(ctx, tx, u.SchoolID, stringValue(v, "yearId"))
		if err != nil {
			return nil, err
		}
		if err = setupWritable(y); err != nil {
			return nil, err
		}
		ids := setupStrings(v["studentIds"])
		if action == "eligibility" {
			ids = []string{stringValue(v, "studentId")}
		}
		if len(ids) == 0 || len(ids) > 200 {
			return nil, Fail(400, "VALIDATION", "Chọn 1–200 học sinh.")
		}
		grade := stringValue(v, "grade")
		if _, err = setupFind(setupObjects(m["grades"]), grade); err != nil {
			return nil, err
		}
		reason := stringValue(v, "reason")
		if reason != "PROMOTED" && reason != "RETAINED" && reason != "TRANSFER" && reason != "INITIAL" {
			return nil, Fail(400, "VALIDATION", "Chọn căn cứ đủ điều kiện.")
		}
		records := setupObjects(m["eligibility"])
		for _, id := range ids {
			if _, err = One(ctx, tx, `SELECT user_id FROM student_profiles WHERE user_id=$1 AND school_id=$2`, id, u.SchoolID); err != nil {
				return nil, Forbidden
			}
			var assigned bool
			if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM enrollments e JOIN classes c ON c.id=e.class_id WHERE e.student_id=$1 AND c.academic_year_id=$2 AND e.ended_at IS NULL)`, id, y["id"]).Scan(&assigned); err != nil {
				return nil, err
			}
			if assigned {
				return nil, Fail(409, "ALREADY_ENROLLED", "Học sinh đã xếp lớp trong năm.")
			}
			if reason == "PROMOTED" || reason == "RETAINED" {
				previous := stringValue(setupObject(y["setup_details"]), "previousYearId")
				old, e := One(ctx, tx, `SELECT c.grade FROM enrollments e JOIN classes c ON c.id=e.class_id WHERE e.student_id=$1 AND c.academic_year_id=$2 ORDER BY e.started_at DESC LIMIT 1`, id, previous)
				if e != nil {
					return nil, Fail(409, "PREVIOUS_ENROLLMENT_REQUIRED", "Cần lớp nguồn để xác nhận lên lớp/lưu ban.")
				}
				g, _ := strconv.Atoi(grade)
				expected := intValue(old, "grade")
				if reason == "PROMOTED" {
					expected++
				}
				if g != expected {
					return nil, Fail(400, "INVALID_PROMOTION", "Khối đích không phù hợp lớp nguồn.")
				}
			}
			filtered := []setupMap{}
			for _, r := range records {
				if r["studentId"] != id || r["yearId"] != y["id"] {
					filtered = append(filtered, r)
				}
			}
			records = append(filtered, setupMap{"studentId": id, "yearId": y["id"], "grade": grade, "reason": reason})
		}
		m["eligibility"] = records
	case "class":
		return a.setupClass(ctx, tx, u, m, v)
	case "release-homeroom":
		c, err := One(ctx, tx, `SELECT c.*,y.status,y.end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date expired FROM classes c JOIN academic_years y ON y.id=c.academic_year_id WHERE c.id=$1 AND c.school_id=$2`, stringValue(v, "classId"), u.SchoolID)
		if err != nil {
			return nil, Forbidden
		}
		if err = setupWritable(c); err != nil {
			return nil, err
		}
		if err = setupNoOpenExams(ctx, tx, stringValue(c, "id")); err != nil {
			return nil, err
		}
		_, err = tx.Exec(ctx, `UPDATE classes SET homeroom_teacher_id=NULL,setup_revision=setup_revision+1,setup_draft=jsonb_set(setup_draft,'{homeroom}','""') WHERE id=$1`, c["id"])
		return out, err
	case "staff":
		return a.setupStaff(ctx, tx, u, m, v)
	case "parent":
		return a.setupParent(ctx, tx, u, v)
	default:
		return nil, Fail(404, "NOT_FOUND", "Thao tác không hợp lệ.")
	}
	return out, nil
}
func (a *App) setupCreateClass(ctx context.Context, tx pgx.Tx, u domain.User, m setupMap, year, name, grade, source, previous string) (string, error) {
	n, e := strconv.Atoi(grade)
	name = strings.TrimSpace(name)
	if e != nil || n < 6 || n > 9 || len(name) < 2 || len(name) > 50 {
		return "", Fail(400, "VALIDATION", "Kiểm tra tên lớp và khối 6–9.")
	}
	id := ID()
	draft := setupMap{"studentIds": []string{}, "teachers": setupMap{}, "homeroom": "", "sourceClassId": source, "proposedStudentIds": []string{}}
	if source != "" {
		old, err := One(ctx, tx, `SELECT grade FROM classes WHERE id=$1 AND school_id=$2 AND academic_year_id=$3`, source, u.SchoolID, previous)
		if err != nil {
			return "", Forbidden
		}
		if intValue(old, "grade") != n && intValue(old, "grade")+1 != n {
			return "", Fail(400, "SOURCE_GRADE", "Chọn lớp nguồn đúng khối.")
		}
		rows, err := Rows(ctx, tx, `SELECT student_id FROM enrollments WHERE class_id=$1`, source)
		if err != nil {
			return "", err
		}
		ids := []string{}
		for _, r := range rows {
			ids = append(ids, stringValue(r, "student_id"))
		}
		draft["proposedStudentIds"] = ids
	}
	if _, e = tx.Exec(ctx, `INSERT INTO classes(id,school_id,name,grade,academic_year_id,setup_status,setup_draft) VALUES($1,$2,$3,$4,$5,'DRAFT',$6)`, id, u.SchoolID, name, n, year, JSON(draft)); e != nil {
		return "", e
	}
	for _, subject := range setupStrings(setupObject(m["curriculum"])[grade]) {
		if _, e = tx.Exec(ctx, `INSERT INTO class_subjects(class_id,school_id,subject) VALUES($1,$2,$3)`, id, u.SchoolID, subject); e != nil {
			return "", e
		}
	}
	return id, nil
}
func (a *App) setupMetrics(ctx context.Context, db Queryer, school, year string) (setupMap, error) {
	return One(ctx, db, `SELECT (SELECT count(*) FROM classes WHERE academic_year_id=$2 AND school_id=$1) classes,(SELECT count(DISTINCT e.student_id) FROM enrollments e JOIN classes c ON c.id=e.class_id WHERE c.school_id=$1 AND c.academic_year_id=$2) students,(SELECT count(DISTINCT a.user_id) FROM effective_assignments a JOIN classes c ON c.id=a.class_id WHERE c.school_id=$1 AND c.academic_year_id=$2 AND a.role='TEACHER') teachers,(SELECT count(*) FROM classes WHERE school_id=$1 AND academic_year_id=$2 AND setup_status='READY') "readyClasses",count(*) "publishedResults",round(avg(p.score::numeric/nullif(p.max_score,0)*10),2) "averageScore" FROM grade_entries p WHERE p.school_id=$1 AND p.academic_year_id=$2 AND p.published_at IS NOT NULL`, school, year)
}
func setupNoOpenExams(ctx context.Context, db Queryer, class string) error {
	var open bool
	if err := db.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id WHERE a.class_id=$1 AND s.state IN ('CREATED','WAITING_ROOM','IN_PROGRESS','GRADING'))`, class).Scan(&open); err != nil {
		return err
	}
	if open {
		return Fail(409, "OPEN_EXAMS", "Kết thúc phòng kiểm tra trước khi thay đổi lớp/phân công.")
	}
	return nil
}
