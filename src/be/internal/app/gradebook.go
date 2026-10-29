package app

import (
	"bytes"
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"math"
	"strings"
)

type GradeInput struct {
	StudentID string  `json:"studentId"`
	ClassID   string  `json:"classId"`
	Semester  int     `json:"semester"`
	Title     string  `json:"title"`
	Score     float64 `json:"score"`
	MaxScore  float64 `json:"maxScore"`
	Reason    string  `json:"reason"`
	Revision  int     `json:"revision"`
	Category  string  `json:"category"`
}

func (in *GradeInput) UnmarshalJSON(data []byte) error {
	type raw GradeInput
	var fields map[string]json.RawMessage
	if err := json.Unmarshal(data, &fields); err != nil {
		return err
	}
	for _, key := range []string{"score", "maxScore"} {
		if len(fields[key]) == 0 || string(fields[key]) == "null" {
			return errors.New("explicit score and maxScore required")
		}
	}
	var value raw
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&value); err != nil {
		return err
	}
	*in = GradeInput(value)
	return nil
}

func validGrade(in GradeInput) bool {
	return validGradeCategory(in.Category) && len(strings.TrimSpace(in.Title)) >= 3 && len(in.Title) <= 200 && (in.Semester == 1 || in.Semester == 2) && !math.IsNaN(in.Score) && !math.IsNaN(in.MaxScore) && !math.IsInf(in.Score, 0) && !math.IsInf(in.MaxScore, 0) && in.Score >= 0 && in.MaxScore > 0 && in.MaxScore <= 10000 && in.Score <= in.MaxScore
}

func validGradeCategory(category string) bool {
	return category == "" || category == "REGULAR" || category == "MIDTERM" || category == "FINAL"
}
func (a *App) SaveGrade(ctx context.Context, u domain.User, id string, in GradeInput) (string, error) {
	if !u.CanCourse("TEACHER", in.ClassID) {
		return "", Forbidden
	}
	if !validGrade(in) {
		return "", Fail(400, "VALIDATION", "Chọn học kỳ, tiêu đề và điểm đạt/điểm tối đa hợp lệ.")
	}
	fresh := id == ""
	if fresh {
		id = ID()
	}
	err := a.Change(ctx, u, "GRADE_SAVED", id, func(tx pgx.Tx) error {
		var year string
		if err := tx.QueryRow(ctx, "SELECT academic_year_id FROM classes WHERE id=$1 AND school_id=$2 AND grade=$3 AND academic_year_id IS NOT NULL", in.ClassID, u.SchoolID, u.GradeLevel()).Scan(&year); err != nil {
			return Fail(409, "YEAR_REQUIRED", "Lớp cần được xác nhận năm học trước khi ghi sổ điểm.")
		}
		if fresh {
			var enrolled bool
			if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM effective_assignments WHERE user_id=$1 AND role='STUDENT' AND class_id=$2 AND subject=$3 AND school_id=$4)", in.StudentID, in.ClassID, u.SubjectCode(), u.SchoolID).Scan(&enrolled); err != nil {
				return err
			}
			if !enrolled {
				return Forbidden
			}
			_, err := tx.Exec(ctx, "INSERT INTO grade_entries(id,school_id,student_id,teacher_id,class_id,subject,grade,academic_year_id,semester,title,score,max_score,category) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NULLIF($13,''))", id, u.SchoolID, in.StudentID, u.ID, in.ClassID, u.SubjectCode(), u.GradeLevel(), year, in.Semester, strings.TrimSpace(in.Title), in.Score, in.MaxScore, in.Category)
			return err
		}
		old, err := One(ctx, tx, "SELECT *,score::float8 score,max_score::float8 max_score FROM grade_entries WHERE id=$1 AND school_id=$2 AND teacher_id=$3 AND subject=$4 AND grade=$5 FOR UPDATE", id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		if old["student_id"] != in.StudentID || old["class_id"] != in.ClassID || intValue(old, "semester") != in.Semester {
			return Fail(400, "IMMUTABLE_SCOPE", "Không đổi học sinh, lớp hoặc học kỳ của điểm đã ghi.")
		}
		if intValue(old, "revision") != in.Revision {
			return Fail(409, "STALE_REVISION", "Điểm đã thay đổi. Tải lại trước khi sửa.")
		}
		if old["published_at"] != nil && (len(strings.TrimSpace(in.Reason)) < 5 || len(in.Reason) > 500) {
			return Fail(400, "REASON_REQUIRED", "Sửa điểm công bố cần lý do 5–500 ký tự.")
		}
		if old["session_id"] != nil && (in.Score != numberValue(old["score"]) || in.MaxScore != numberValue(old["max_score"])) {
			return Fail(409, "SOURCE_RESULT_LOCKED", "Điểm lấy từ bài kiểm tra giữ nguyên kết quả nguồn; chưa có chính sách chấm lại.")
		}
		if err = a.Audit(ctx, tx, u, "GRADE_BEFORE_CHANGE", id, map[string]any{"before": old, "reason": in.Reason}); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, "UPDATE grade_entries SET title=$2,score=$3,max_score=$4,category=COALESCE(NULLIF($5,''),category),revision=revision+1 WHERE id=$1", id, strings.TrimSpace(in.Title), in.Score, in.MaxScore, in.Category)
		return err
	}, map[string]any{"studentId": in.StudentID, "classId": in.ClassID, "reason": in.Reason, "category": in.Category})
	return id, err
}
func numberValue(v any) float64 {
	switch n := v.(type) {
	case float64:
		return n
	case int32:
		return float64(n)
	case int64:
		return float64(n)
	case pgtype.Numeric:
		v, err := n.Float64Value()
		if err == nil && v.Valid {
			return v.Float64
		}
	}
	return 0
}
func (a *App) PublishGrade(ctx context.Context, u domain.User, id string, revision int) error {
	return a.Change(ctx, u, "GRADE_PUBLISHED", id, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, "SELECT class_id,revision,published_at,category FROM grade_entries WHERE id=$1 AND school_id=$2 AND teacher_id=$3 AND subject=$4 AND grade=$5 FOR UPDATE", id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		if !u.CanCourse("TEACHER", stringValue(m, "class_id")) {
			return Forbidden
		}
		if revision != intValue(m, "revision") {
			return Fail(409, "STALE_REVISION", "Điểm đã thay đổi. Kiểm tra lại trước khi công bố.")
		}
		if m["published_at"] != nil {
			return nil
		}
		if stringValue(m, "category") == "" {
			return Fail(409, "GRADE_CATEGORY_REQUIRED", "Thầy cô chọn loại điểm trước khi công bố.")
		}
		_, err = tx.Exec(ctx, "UPDATE grade_entries SET published_at=now(),revision=revision+1 WHERE id=$1", id)
		return err
	})
}
func (a *App) RecordSessionGrades(ctx context.Context, u domain.User, session string, semester int, categories ...string) error {
	category := ""
	if len(categories) > 0 {
		category = categories[0]
	}
	if !validGradeCategory(category) {
		return Fail(400, "VALIDATION", "Chọn loại điểm hợp lệ.")
	}
	if semester != 1 && semester != 2 {
		return Fail(400, "VALIDATION", "Chọn học kỳ 1 hoặc 2.")
	}
	return a.Change(ctx, u, "SESSION_GRADES_RECORDED", session, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, `SELECT s.state,a.*,c.academic_year_id FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id JOIN classes c ON c.id=a.class_id WHERE s.id=$1 AND a.school_id=$2 AND a.subject=$3 AND a.grade=$4 FOR UPDATE OF s`, session, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		if m["teacher_id"] != u.ID || !u.CanCourse("TEACHER", stringValue(m, "class_id")) {
			return Forbidden
		}
		if m["state"] != "COMPLETED" {
			return InvalidState
		}
		if m["academic_year_id"] == nil {
			return Fail(409, "YEAR_REQUIRED", "Lớp chưa được xác nhận năm học.")
		}
		var different bool
		if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM grade_entries WHERE session_id=$1 AND semester<>$2)", session, semester).Scan(&different); err != nil {
			return err
		}
		if different {
			return Fail(409, "SEMESTER_CONFLICT", "Bài kiểm tra đã ghi ở học kỳ khác.")
		}
		if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM grade_entries WHERE session_id=$1 AND category IS DISTINCT FROM NULLIF($2,''))", session, category).Scan(&different); err != nil {
			return err
		}
		if different {
			return Fail(409, "CATEGORY_CONFLICT", "Bài kiểm tra đã ghi ở loại điểm khác. Thầy cô điều chỉnh trong sổ điểm.")
		}
		_, err = tx.Exec(ctx, `INSERT INTO grade_entries(id,school_id,student_id,teacher_id,class_id,subject,grade,academic_year_id,semester,title,score,max_score,session_id,category) SELECT $1||'-'||p.student_id,$2,p.student_id,$3,$4,$5,$6,$7,$8,$9,p.score,p.max_score,$10,NULLIF($11,'') FROM participants p WHERE p.session_id=$10 AND p.submitted_at IS NOT NULL ON CONFLICT(session_id,student_id) DO NOTHING`, ID(), u.SchoolID, u.ID, m["class_id"], u.SubjectCode(), u.GradeLevel(), m["academic_year_id"], semester, m["title"], session, category)
		return err
	}, map[string]any{"semester": semester, "category": category})
}
func (a *App) Gradebook(ctx context.Context, u domain.User, student string) ([]map[string]any, error) {
	if student == "" {
		if !u.CanCourse("TEACHER", "") {
			return nil, Forbidden
		}
		return Rows(ctx, a.DB, `SELECT g.*,g.score::float8 score,g.max_score::float8 max_score,s.name student_name,p.student_code,y.name year_name,c.name class_name FROM grade_entries g JOIN users s ON s.id=g.student_id LEFT JOIN student_profiles p ON p.user_id=s.id JOIN academic_years y ON y.id=g.academic_year_id JOIN classes c ON c.id=g.class_id WHERE g.school_id=$1 AND g.teacher_id=$2 AND g.subject=$3 AND g.grade=$4 AND EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=$2 AND a.role='TEACHER' AND a.class_id=g.class_id AND a.subject=g.subject) ORDER BY g.created_at DESC LIMIT 500`, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
	}
	if u.ID != student {
		if !u.Can("PARENT", "", "") {
			return nil, Forbidden
		}
		var linked bool
		if err := a.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM parent_links WHERE parent_id=$1 AND student_id=$2 AND school_id=$3)", u.ID, student, u.SchoolID).Scan(&linked); err != nil {
			return nil, err
		}
		if !linked {
			return nil, Forbidden
		}
	}
	return Rows(ctx, a.DB, `SELECT g.id,g.title,g.category,g.score::float8 score,g.max_score::float8 max_score,g.semester,g.grade,g.subject,s.name subject_name,g.academic_year_id,y.name year_name,c.name class_name,g.published_at,g.revision,g.session_id FROM grade_entries g JOIN subjects s ON s.school_id=g.school_id AND s.code=g.subject JOIN academic_years y ON y.id=g.academic_year_id JOIN classes c ON c.id=g.class_id WHERE g.school_id=$1 AND g.student_id=$2 AND g.published_at IS NOT NULL ORDER BY y.start_date DESC,g.semester,g.subject,g.created_at`, u.SchoolID, student)
}

func (a *App) ReportCard(ctx context.Context, u domain.User, student string) (map[string]any, error) {
	if student == "" {
		return nil, Forbidden
	}
	entries, err := a.Gradebook(ctx, u, student)
	if err != nil {
		return nil, err
	}
	courses, err := Rows(ctx, a.DB, `SELECT DISTINCT c.id class_id,c.name class_name,c.grade,c.academic_year_id,y.name year_name,y.status year_status,y.start_date,cs.subject,s.name subject_name FROM enrollments e JOIN classes c ON c.id=e.class_id AND c.school_id=e.school_id JOIN academic_years y ON y.id=c.academic_year_id AND y.school_id=c.school_id JOIN class_subjects cs ON cs.class_id=c.id AND cs.school_id=c.school_id JOIN subjects s ON s.code=cs.subject AND s.school_id=cs.school_id WHERE e.student_id=$1 AND e.school_id=$2 ORDER BY y.start_date DESC,s.name,c.name`, student, u.SchoolID)
	if err != nil {
		return nil, err
	}
	return map[string]any{"courses": courses, "entries": entries}, nil
}
