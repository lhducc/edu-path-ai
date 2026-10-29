package app

import (
	"context"
	"crypto/sha256"
	"edupath/internal/domain"
	"encoding/hex"
	"github.com/jackc/pgx/v5"
	"regexp"
	"strings"
)

type GradeRow struct {
	Code     string   `json:"code"`
	Score    *float64 `json:"score"`
	MaxScore *float64 `json:"maxScore"`
}
type GradeImport struct {
	ClassID  string     `json:"classId"`
	Title    string     `json:"title"`
	Semester int        `json:"semester"`
	Rows     []GradeRow `json:"rows"`
	BatchID  string     `json:"batchId"`
	Confirm  bool       `json:"confirm"`
	Category string     `json:"category"`
}

func (a *App) ImportGrades(ctx context.Context, u domain.User, in GradeImport) (map[string]any, error) {
	if !u.CanCourse("TEACHER", in.ClassID) {
		return nil, Forbidden
	}
	if len(in.Rows) < 1 || len(in.Rows) > 100 {
		return nil, Fail(400, "VALIDATION", "Nhập 1–100 dòng điểm.")
	}
	if !validGrade(GradeInput{Title: in.Title, Semester: in.Semester, MaxScore: 10, Category: in.Category}) {
		return nil, Fail(400, "VALIDATION", "Chọn tiêu đề và học kỳ hợp lệ.")
	}
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, "SELECT id FROM users WHERE id=$1 FOR UPDATE", u.ID); err != nil {
		return nil, err
	}
	var year string
	if err = tx.QueryRow(ctx, "SELECT academic_year_id FROM classes WHERE id=$1 AND school_id=$2 AND grade=$3 AND academic_year_id IS NOT NULL", in.ClassID, u.SchoolID, u.GradeLevel()).Scan(&year); err != nil {
		return nil, Fail(409, "YEAR_REQUIRED", "Xác nhận năm học của lớp trước khi nhập điểm.")
	}
	rows := []map[string]any{}
	seen := map[string]bool{}
	valid := true
	for i, r := range in.Rows {
		code := strings.ToLower(strings.TrimSpace(r.Code))
		in.Rows[i].Code = code
		message := ""
		var id, name string
		if seen[code] {
			message = "Mã trùng trong danh sách."
		}
		seen[code] = true
		err = tx.QueryRow(ctx, "SELECT u.id,u.name FROM student_profiles p JOIN users u ON u.id=p.user_id WHERE p.school_id=$1 AND p.student_code=$2 AND EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=u.id AND a.role='STUDENT' AND a.class_id=$3 AND a.subject=$4)", u.SchoolID, code, in.ClassID, u.SubjectCode()).Scan(&id, &name)
		if err == pgx.ErrNoRows {
			message = "Không tìm thấy mã học sinh trong lớp/môn."
		} else if err != nil {
			return nil, err
		}
		if r.Score == nil || r.MaxScore == nil {
			message = "Thiếu điểm đạt hoặc điểm tối đa."
		} else if !validGrade(GradeInput{Title: in.Title, Semester: in.Semester, Score: *r.Score, MaxScore: *r.MaxScore}) {
			message = "Điểm không hợp lệ."
		}
		if message != "" {
			valid = false
		}
		rows = append(rows, map[string]any{"row": i + 1, "studentId": id, "name": name, "code": code, "score": r.Score, "maxScore": r.MaxScore, "error": message})
	}
	if !in.Confirm {
		return map[string]any{"rows": rows, "valid": valid, "batchId": ID()}, nil
	}
	if !valid || !regexp.MustCompile(`^[a-f0-9]{32}$`).MatchString(in.BatchID) {
		return nil, Fail(409, "IMPORT_CONFLICT", "Danh sách chưa hợp lệ. Kiểm tra và xem trước lại.")
	}
	digestInput := struct {
		Class, Subject, Title string
		Grade, Semester       int
		Rows                  []GradeRow
		Category              string `json:"category,omitempty"`
	}{in.ClassID, u.SubjectCode(), strings.TrimSpace(in.Title), u.GradeLevel(), in.Semester, in.Rows, in.Category}
	h := sha256.Sum256(JSON(digestInput))
	checksum := hex.EncodeToString(h[:])
	var previous string
	err = tx.QueryRow(ctx, "SELECT checksum FROM grade_imports WHERE id=$1 AND school_id=$2 AND teacher_id=$3", in.BatchID, u.SchoolID, u.ID).Scan(&previous)
	if err == nil {
		if previous != checksum {
			return nil, Fail(409, "IMPORT_CONFLICT", "Mã đợt nhập đã được dùng với dữ liệu khác.")
		}
		return map[string]any{"ok": true, "alreadyImported": true}, nil
	}
	if err != pgx.ErrNoRows {
		return nil, err
	}
	var duplicate bool
	if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM grade_imports WHERE school_id=$1 AND teacher_id=$2 AND checksum=$3)", u.SchoolID, u.ID, checksum).Scan(&duplicate); err != nil {
		return nil, err
	}
	if duplicate {
		return nil, Fail(409, "DUPLICATE_IMPORT", "Danh sách điểm này đã được nhập. Không tạo điểm trùng.")
	}
	if _, err = tx.Exec(ctx, "INSERT INTO grade_imports(id,school_id,teacher_id,checksum) VALUES($1,$2,$3,$4)", in.BatchID, u.SchoolID, u.ID, checksum); err != nil {
		return nil, err
	}
	for _, r := range rows {
		if _, err = tx.Exec(ctx, "INSERT INTO grade_entries(id,school_id,student_id,teacher_id,class_id,subject,grade,academic_year_id,semester,title,score,max_score,category) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NULLIF($13,''))", ID(), u.SchoolID, r["studentId"], u.ID, in.ClassID, u.SubjectCode(), u.GradeLevel(), year, in.Semester, strings.TrimSpace(in.Title), r["score"], r["maxScore"], in.Category); err != nil {
			return nil, err
		}
	}
	if err = a.Audit(ctx, tx, u, "GRADES_IMPORTED", in.BatchID, map[string]any{"classId": in.ClassID, "count": len(rows), "category": in.Category}); err != nil {
		return nil, err
	}
	if err = tx.Commit(ctx); err != nil {
		return nil, err
	}
	return map[string]any{"ok": true}, nil
}
