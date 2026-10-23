package app

import (
	"context"
	"edupath/internal/domain"
	"fmt"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
	"net/mail"
	"regexp"
	"strconv"
	"strings"
)

func (a *App) setupImportProfiles(ctx context.Context, tx pgx.Tx, u domain.User, m setupMap, v setupMap) (any, error) {
	cohort, err := One(ctx, tx, `SELECT * FROM cohorts WHERE id=$1 AND school_id=$2`, stringValue(v, "cohortId"), u.SchoolID)
	if err != nil {
		return nil, Forbidden
	}
	if cohort["intake_status"] != "OPEN" {
		return nil, Fail(409, "COHORT_CLOSED", "Khóa đã đóng tiếp nhận.")
	}
	var past bool
	if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM academic_years WHERE school_id=$1 AND extract(year FROM start_date)=$2 AND (status='CLOSED' OR end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date))`, u.SchoolID, cohort["entry_year"]).Scan(&past); err != nil {
		return nil, err
	}
	if past {
		return nil, Fail(409, "COHORT_CLOSED", "Năm tiếp nhận của khóa đã kết thúc.")
	}
	grade := stringValue(v, "entryGrade")
	if _, err = setupFind(setupObjects(m["grades"]), grade); err != nil {
		return nil, err
	}
	year := stringValue(v, "entryYearId")
	if year != "" {
		y, e := setupYear(ctx, tx, u.SchoolID, year)
		if e != nil {
			return nil, e
		}
		if e = setupWritable(y); e != nil {
			return nil, e
		}
	}
	text := strings.TrimSpace(stringValue(v, "text"))
	lines := strings.Split(strings.ReplaceAll(text, "\r\n", "\n"), "\n")
	if text == "" || len(lines) > 200 {
		return nil, Fail(400, "VALIDATION", "Nhập 1–200 hồ sơ.")
	}
	existing, err := Rows(ctx, tx, `SELECT u.name,p.profile_details,p.student_code FROM student_profiles p JOIN users u ON u.id=p.user_id WHERE p.cohort_id=$1`, cohort["id"])
	if err != nil {
		return nil, err
	}
	next := 1
	seen := map[string]bool{}
	prefix := stringValue(cohort, "code")
	for _, p := range existing {
		code := stringValue(p, "student_code")
		if strings.HasPrefix(code, prefix) {
			if n, e := strconv.Atoi(strings.TrimPrefix(code, prefix)); e == nil && n >= next {
				next = n + 1
			}
		}
		details := setupObject(p["profile_details"])
		if dob := stringValue(details, "dob"); dob != "" {
			seen[strings.ToLower(stringValue(p, "name"))+"\x00"+dob] = true
		}
	}
	preview := []setupMap{}
	invalid := false
	for i, line := range lines {
		fields := strings.Split(line, "\t")
		row := setupMap{"line": i + 1, "error": ""}
		for j, key := range []string{"name", "dob", "guardianName", "guardianPhone"} {
			if j < len(fields) {
				row[key] = strings.TrimSpace(fields[j])
			} else {
				row[key] = ""
			}
		}
		name, dob := stringValue(row, "name"), stringValue(row, "dob")
		code := fmt.Sprintf("%s%03d", prefix, next+i)
		row["code"], row["username"] = code, studentLoginName(name, code)
		message := ""
		if len(fields) > 4 || len(name) < 2 || len(name) > 100 || !setupDate(dob) {
			message = "Kiểm tra họ tên, ngày sinh YYYY-MM-DD và tối đa 4 cột."
		}
		if next+i > 999 {
			message = "Khóa đã dùng hết mã 001–999."
		}
		key := strings.ToLower(name) + "\x00" + dob
		if seen[key] {
			message = "Trùng tên/ngày sinh/khóa; cần đối chiếu hồ sơ."
		}
		seen[key] = true
		phone := stringValue(row, "guardianPhone")
		if phone != "" && (stringValue(row, "guardianName") == "" || !regexp.MustCompile(`^[+0-9() .-]{8,20}$`).MatchString(phone)) {
			message = "Kiểm tra người giám hộ và số điện thoại."
		}
		row["error"] = message
		if message != "" {
			invalid = true
		}
		preview = append(preview, row)
	}
	token := contextHash(string(JSON(preview)) + stringValue(v, "cohortId") + grade + year)
	if v["confirm"] != true {
		return setupMap{"rows": preview, "previewToken": token}, nil
	}
	if stringValue(v, "previewToken") != token {
		return nil, Fail(409, "PREVIEW_CHANGED", "Danh sách hoặc mã dự kiến đã thay đổi. Xem trước lại trước khi xác nhận.")
	}
	if invalid {
		return nil, Fail(400, "INVALID_PROFILES", "Sửa các dòng lỗi trước khi xác nhận; chưa ghi hồ sơ.")
	}
	for _, row := range preview {
		id := ID()
		details := setupMap{"dob": row["dob"], "guardianName": row["guardianName"], "guardianPhone": row["guardianPhone"], "entryGrade": grade, "entryYearId": year, "guardianRelationship": "Người giám hộ"}
		if _, err = tx.Exec(ctx, `INSERT INTO users(id,school_id,username,name,password_hash,active) VALUES($1,$2,$3,$4,'account-not-issued',false)`, id, u.SchoolID, row["username"], row["name"]); err != nil {
			return nil, err
		}
		if _, err = tx.Exec(ctx, `INSERT INTO student_profiles(user_id,school_id,cohort_id,student_code,profile_details,credentials_issued) VALUES($1,$2,$3,$4,$5,false)`, id, u.SchoolID, cohort["id"], row["code"], JSON(details)); err != nil {
			return nil, err
		}
	}
	return setupMap{"count": len(preview)}, nil
}
func (a *App) setupClass(ctx context.Context, tx pgx.Tx, u domain.User, m, v setupMap) (any, error) {
	c, err := One(ctx, tx, `SELECT c.*,y.status year_status,y.end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date expired,y.setup_details year_details FROM classes c JOIN academic_years y ON y.id=c.academic_year_id WHERE c.id=$1 AND c.school_id=$2 FOR UPDATE OF c`, stringValue(v, "classId"), u.SchoolID)
	if err != nil {
		return nil, Forbidden
	}
	if c["expired"] == true || c["year_status"] == "CLOSED" {
		return nil, Fail(409, "YEAR_READ_ONLY", "Năm học đã kết thúc.")
	}
	if intValue(c, "setup_revision") != intValue(v, "revision") {
		return nil, Fail(409, "STALE_REVISION", "Danh sách lớp đã thay đổi. Mở lại để đối chiếu.")
	}
	id := stringValue(c, "id")
	if err = setupNoOpenExams(ctx, tx, id); err != nil {
		return nil, err
	}
	students := setupStrings(v["studentIds"])
	seen := map[string]bool{}
	for _, student := range students {
		if seen[student] {
			return nil, Fail(400, "DUPLICATE_STUDENT", "Danh sách lặp học sinh.")
		}
		seen[student] = true
		p, e := One(ctx, tx, `SELECT p.profile_details,e.class_id,c.academic_year_id year_id FROM student_profiles p LEFT JOIN enrollments e ON e.student_id=p.user_id AND e.ended_at IS NULL LEFT JOIN classes c ON c.id=e.class_id WHERE p.user_id=$1 AND p.school_id=$2`, student, u.SchoolID)
		if e != nil {
			return nil, Forbidden
		}
		if p["class_id"] == id {
			continue
		}
		if p["year_id"] == c["academic_year_id"] {
			return nil, Fail(409, "ALREADY_ENROLLED", "Học sinh đã thuộc lớp khác trong năm; dùng luồng chuyển lớp.")
		}
		details := setupObject(p["profile_details"])
		eligible := details["entryGrade"] == fmt.Sprint(c["grade"]) && (details["entryYearId"] == "" || details["entryYearId"] == c["academic_year_id"])
		for _, r := range setupObjects(m["eligibility"]) {
			if r["studentId"] == student && r["yearId"] == c["academic_year_id"] && fmt.Sprint(r["grade"]) == fmt.Sprint(c["grade"]) {
				eligible = true
			}
		}
		if !eligible {
			return nil, Fail(409, "ELIGIBILITY_REQUIRED", "Xác nhận điều kiện vào khối trước khi xếp lớp.")
		}
	}
	oldSubjects, err := Rows(ctx, tx, "SELECT subject FROM class_subjects WHERE class_id=$1 ORDER BY subject", id)
	if err != nil {
		return nil, err
	}
	allowedSubjects := map[string]bool{}
	for _, row := range oldSubjects {
		allowedSubjects[stringValue(row, "subject")] = true
	}
	courses := []string{}
	for _, row := range oldSubjects {
		courses = append(courses, stringValue(row, "subject"))
	}
	if requested, supplied := v["subjects"]; supplied {
		courses = setupStrings(requested)
		if courses == nil || len(courses) > 40 {
			return nil, Fail(400, "VALIDATION", "Chọn tối đa 40 môn học.")
		}
		allowedSubjects = map[string]bool{}
		for _, code := range courses {
			if allowedSubjects[code] {
				return nil, Fail(400, "VALIDATION", "Môn học bị trùng.")
			}
			if _, e := One(ctx, tx, "SELECT code FROM subjects WHERE school_id=$1 AND code=$2", u.SchoolID, code); e != nil {
				return nil, Forbidden
			}
			allowedSubjects[code] = true
		}
	}
	coursesChanged := len(courses) != len(oldSubjects)
	for _, row := range oldSubjects {
		if !allowedSubjects[stringValue(row, "subject")] {
			coursesChanged = true
		}
	}
	teachers := setupObject(v["teachers"])
	for subject, value := range teachers {
		teacher, _ := value.(string)
		if teacher == "" {
			continue
		}
		if !allowedSubjects[subject] {
			return nil, Fail(400, "TEACHER_SUBJECT", "Chọn môn cho lớp trước khi phân công giáo viên.")
		}
		var valid bool
		if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users WHERE id=$1 AND school_id=$2 AND active)`, teacher, u.SchoolID).Scan(&valid); err != nil {
			return nil, err
		}
		if !valid {
			return nil, Forbidden
		}
		competent := false
		for _, scope := range setupObjects(m["teaching"]) {
			if scope["userId"] == teacher && scope["subject"] == subject {
				for _, g := range setupStrings(scope["grades"]) {
					if g == fmt.Sprint(c["grade"]) {
						competent = true
					}
				}
			}
		}
		if !competent {
			var existing bool
			if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM effective_assignments a JOIN classes c ON c.id=a.class_id WHERE a.user_id=$1 AND a.subject=$2 AND a.role='TEACHER' AND c.grade=$3)`, teacher, subject, c["grade"]).Scan(&existing); err != nil {
				return nil, err
			}
			competent = existing
		}
		if !competent {
			return nil, Fail(400, "TEACHER_SCOPE", "Giáo viên chưa có chuyên môn trong môn/khối này.")
		}
	}
	homeroom := stringValue(v, "homeroom")
	if homeroom != "" {
		person, e := One(ctx, tx, `SELECT id FROM users WHERE id=$1 AND school_id=$2 AND active`, homeroom, u.SchoolID)
		if e != nil {
			return nil, Forbidden
		}
		_ = person
		qualified := stringValue(setupObject(setupObject(m["staff"])[homeroom]), "role") == "TEACHER"
		if !qualified {
			if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM effective_assignments WHERE user_id=$1 AND role='TEACHER')`, homeroom).Scan(&qualified); err != nil {
				return nil, err
			}
		}
		if !qualified {
			return nil, Fail(400, "HOMEROOM_TEACHER", "Chọn giáo viên đang hoạt động làm chủ nhiệm.")
		}
		var conflict bool
		if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM classes WHERE academic_year_id=$1 AND homeroom_teacher_id=$2 AND id<>$3)`, c["academic_year_id"], homeroom, id).Scan(&conflict); err != nil {
			return nil, err
		}
		if conflict {
			return nil, Fail(409, "HOMEROOM_ASSIGNED", "Giáo viên đã chủ nhiệm lớp khác trong năm.")
		}
	}
	draft := setupMap{"studentIds": students, "teachers": teachers, "homeroom": homeroom, "subjects": courses, "sourceClassId": stringValue(v, "sourceClassId")}
	if v["confirm"] != true {
		_, err = tx.Exec(ctx, `UPDATE classes SET setup_draft=$2,setup_revision=setup_revision+1 WHERE id=$1`, id, JSON(draft))
		return setupMap{}, err
	}
	if c["setup_status"] != "DRAFT" && v["staffOnly"] != true {
		return nil, Fail(409, "CLASS_ACTIVE", "Lớp đã hoạt động; thay đổi học vụ cần luồng riêng.")
	}
	if c["setup_status"] == "DRAFT" {
		if len(students) == 0 {
			return nil, Fail(400, "STUDENTS_REQUIRED", "Chọn ít nhất một học sinh.")
		}
		for _, student := range students {
			if _, err = tx.Exec(ctx, `UPDATE enrollments SET ended_at=now() WHERE student_id=$1 AND ended_at IS NULL AND class_id<>$2`, student, id); err != nil {
				return nil, err
			}
			if _, err = tx.Exec(ctx, `INSERT INTO enrollments(id,school_id,student_id,class_id) VALUES($1,$2,$3,$4)`, ID(), u.SchoolID, student, id); err != nil {
				return nil, err
			}
		}
	}
	affected, err := Rows(ctx, tx, `DELETE FROM assignments WHERE class_id=$1 AND role='TEACHER' RETURNING user_id`, id)
	if err != nil {
		return nil, err
	}
	if coursesChanged {
		if _, err = tx.Exec(ctx, "DELETE FROM class_subjects WHERE class_id=$1", id); err != nil {
			return nil, err
		}
		for _, code := range courses {
			if _, err = tx.Exec(ctx, "INSERT INTO class_subjects(class_id,school_id,subject) VALUES($1,$2,$3)", id, u.SchoolID, code); err != nil {
				return nil, err
			}
		}
		if _, err = tx.Exec(ctx, "UPDATE users SET token_version=token_version+1 WHERE id IN (SELECT student_id FROM enrollments WHERE class_id=$1 AND ended_at IS NULL)", id); err != nil {
			return nil, err
		}
	}
	if coursesChanged {
		if err = a.Audit(ctx, tx, u, "CLASS_CURRICULUM_VALUES", id, map[string]any{"before": oldSubjects, "after": courses}); err != nil {
			return nil, err
		}
	}

	for subject, value := range teachers {
		teacher, _ := value.(string)
		if teacher != "" {
			if _, err = tx.Exec(ctx, `INSERT INTO assignments(user_id,role,class_id,subject,school_id) VALUES($1,'TEACHER',$2,$3,$4)`, teacher, id, subject, u.SchoolID); err != nil {
				return nil, err
			}
			affected = append(affected, setupMap{"user_id": teacher})
		}
	}
	for _, person := range affected {
		if _, err = tx.Exec(ctx, `UPDATE users SET token_version=token_version+1 WHERE id=$1`, person["user_id"]); err != nil {
			return nil, err
		}
	}
	_, err = tx.Exec(ctx, `UPDATE classes SET setup_status='READY',setup_draft=$2,setup_revision=setup_revision+1,homeroom_teacher_id=NULLIF($3,'') WHERE id=$1`, id, JSON(draft), homeroom)
	return setupMap{}, err
}
func (a *App) setupStaff(ctx context.Context, tx pgx.Tx, u domain.User, m, v setupMap) (any, error) {
	name, username, role := strings.TrimSpace(stringValue(v, "name")), strings.ToLower(strings.TrimSpace(stringValue(v, "username"))), stringValue(v, "role")
	if len(name) < 2 || len(name) > 100 || !setupUsername.MatchString(username) || (role != "TEACHER" && role != "SUBJECT_HEAD" && role != "ADMIN") {
		return nil, Fail(400, "VALIDATION", "Kiểm tra họ tên, tên đăng nhập và vai trò.")
	}
	subjects := setupStrings(v["subjects"])
	if len(subjects) == 0 && stringValue(v, "subject") != "" {
		subjects = []string{stringValue(v, "subject")}
	}
	grades := setupStrings(v["grades"])
	if role == "TEACHER" {
		grades = []string{"6", "7", "8", "9"}
	}
	if role != "ADMIN" && (len(subjects) == 0 || len(subjects) > 2 || len(grades) == 0) {
		return nil, Fail(400, "VALIDATION", "Chọn môn chuyên môn và phạm vi khối.")
	}
	for _, s := range subjects {
		if _, e := One(ctx, tx, `SELECT code FROM subjects WHERE school_id=$1 AND code=$2`, u.SchoolID, s); e != nil {
			return nil, Forbidden
		}
	}
	for _, g := range grades {
		if _, e := setupFind(setupObjects(m["grades"]), g); e != nil {
			return nil, e
		}
	}
	dob := stringValue(v, "dob")
	if dob != "" && !setupDate(dob) {
		return nil, Fail(400, "VALIDATION", "Ngày sinh không hợp lệ.")
	}
	phone, email, address := stringValue(v, "phone"), stringValue(v, "email"), stringValue(v, "address")
	if len(address) > 300 || len(email) > 254 || len(phone) > 20 {
		return nil, Fail(400, "VALIDATION", "Thông tin liên hệ quá dài.")
	}
	if phone != "" && !regexp.MustCompile(`^[+0-9() .-]{8,20}$`).MatchString(phone) {
		return nil, Fail(400, "VALIDATION", "Số điện thoại không hợp lệ.")
	}
	if email != "" {
		if _, e := mail.ParseAddress(email); e != nil {
			return nil, Fail(400, "VALIDATION", "Email không hợp lệ.")
		}
	}
	password, err := temporaryPassword()
	if err != nil {
		return nil, err
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), 12)
	if err != nil {
		return nil, err
	}
	id := ID()
	if _, err = tx.Exec(ctx, `INSERT INTO users(id,school_id,username,name,password_hash,must_change_password,temporary_password_expires_at) VALUES($1,$2,$3,$4,$5,true,now()+interval '7 days')`, id, u.SchoolID, username, name, string(hash)); err != nil {
		return nil, err
	}
	staff := setupObject(m["staff"])
	staff[id] = setupMap{"role": role, "dob": dob, "phone": phone, "email": email, "address": address}
	m["staff"] = staff
	if role == "ADMIN" {
		if _, err = tx.Exec(ctx, `INSERT INTO school_roles(user_id,school_id,role) VALUES($1,$2,'ADMIN')`, id, u.SchoolID); err != nil {
			return nil, err
		}
	}
	for _, subject := range subjects {
		scope := setupMap{"userId": id, "subject": subject, "grades": grades}
		if role == "TEACHER" {
			m["teaching"] = append(setupObjects(m["teaching"]), scope)
		}
		if role == "SUBJECT_HEAD" {
			m["heads"] = append(setupObjects(m["heads"]), scope)
			if _, err = tx.Exec(ctx, `INSERT INTO subject_heads(user_id,school_id,subject) VALUES($1,$2,$3)`, id, u.SchoolID, subject); err != nil {
				return nil, err
			}
		}
	}
	return setupMap{"id": id, "name": name, "username": username, "password": password, "mustChangePassword": true}, nil
}
func (a *App) setupParent(ctx context.Context, tx pgx.Tx, u domain.User, v setupMap) (any, error) {
	if v["verified"] != true {
		return nil, Fail(400, "VERIFICATION_REQUIRED", "Xác nhận đã đối chiếu quan hệ phụ huynh–học sinh.")
	}
	student := stringValue(v, "studentId")
	if _, err := One(ctx, tx, `SELECT user_id FROM student_profiles WHERE user_id=$1 AND school_id=$2 AND credentials_issued`, student, u.SchoolID); err != nil {
		return nil, Forbidden
	}
	parent := stringValue(v, "parentId")
	var out any = nil
	if parent != "" {
		if _, err := One(ctx, tx, `SELECT u.id FROM users u JOIN school_roles r ON r.user_id=u.id WHERE u.id=$1 AND u.school_id=$2 AND u.active AND r.role='PARENT'`, parent, u.SchoolID); err != nil {
			return nil, Forbidden
		}
	} else {
		name := strings.TrimSpace(stringValue(v, "name"))
		username := strings.ToLower(strings.TrimSpace(stringValue(v, "username")))
		if username == "" {
			username = "ph." + ID()
		}
		if len(name) < 2 || len(name) > 100 || !setupUsername.MatchString(username) {
			return nil, Fail(400, "VALIDATION", "Kiểm tra họ tên và tên đăng nhập phụ huynh.")
		}
		password, err := temporaryPassword()
		if err != nil {
			return nil, err
		}
		hash, err := bcrypt.GenerateFromPassword([]byte(password), 12)
		if err != nil {
			return nil, err
		}
		parent = ID()
		if _, err = tx.Exec(ctx, `INSERT INTO users(id,school_id,username,name,password_hash,must_change_password,temporary_password_expires_at) VALUES($1,$2,$3,$4,$5,true,now()+interval '7 days')`, parent, u.SchoolID, username, name, string(hash)); err != nil {
			return nil, err
		}
		if _, err = tx.Exec(ctx, `INSERT INTO school_roles(user_id,school_id,role) VALUES($1,$2,'PARENT')`, parent, u.SchoolID); err != nil {
			return nil, err
		}
		out = setupMap{"name": name, "username": username, "password": password, "mustChangePassword": true}
	}
	if _, err := tx.Exec(ctx, `INSERT INTO parent_links(parent_id,student_id,school_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING`, parent, student, u.SchoolID); err != nil {
		return nil, err
	}
	return out, nil
}
