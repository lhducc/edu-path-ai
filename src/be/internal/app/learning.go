package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

func (a *App) CanStudent(ctx context.Context, u domain.User, student string) error {
	if u.ID == student && u.CanCourse("STUDENT", "") {
		return nil
	}
	var ok bool
	err := a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users s WHERE s.id=$1 AND s.school_id=$2 AND (($5 AND EXISTS(SELECT 1 FROM parent_links p WHERE p.parent_id=$3 AND p.student_id=s.id)) OR EXISTS(SELECT 1 FROM effective_assignments t JOIN effective_assignments e ON t.class_id=e.class_id AND t.subject=e.subject JOIN classes c ON c.id=t.class_id WHERE t.user_id=$3 AND t.role='TEACHER' AND t.subject=$4 AND c.grade=$6 AND e.user_id=s.id AND e.role='STUDENT')))`, student, u.SchoolID, u.ID, u.SubjectCode(), u.Can("PARENT", "", ""), u.GradeLevel()).Scan(&ok)
	if err != nil {
		return err
	}
	if !ok {
		return Forbidden
	}
	return nil
}
func (a *App) teachesStudent(ctx context.Context, u domain.User, student string) (bool, error) {
	var allowed bool
	err := a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM effective_assignments t JOIN effective_assignments e ON e.class_id=t.class_id AND e.subject=t.subject JOIN classes c ON c.id=t.class_id JOIN users s ON s.id=e.user_id WHERE t.user_id=$1 AND t.role='TEACHER' AND e.role='STUDENT' AND s.id=$2 AND s.school_id=$3 AND c.school_id=$3 AND t.subject=$4 AND c.grade=$5)`, u.ID, student, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&allowed)
	return allowed, err
}
func (a *App) Curriculum(ctx context.Context, u domain.User) ([]map[string]any, error) {
	if !(u.CanCourse("STUDENT", "") || u.CanCourse("TEACHER", "") || u.Can("SUBJECT_HEAD", u.SubjectCode(), "") || u.Can("ADMIN", "", "")) {
		return nil, Forbidden
	}
	return Rows(ctx, a.DB, `SELECT l.*,EXISTS(SELECT 1 FROM progress p WHERE p.lesson_id=l.id AND p.student_id=$2) completed,(SELECT count(*) FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id WHERE c.lesson_id=l.id AND v.subject=l.subject AND v.grade=l.grade AND v.active AND v.status='PUBLISHED') content_count FROM lessons l WHERE school_id=$1 AND l.subject=$3 AND l.grade=$4 ORDER BY position`, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
}
func (a *App) Lesson(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	if !(u.CanCourse("STUDENT", "") || u.CanCourse("TEACHER", "") || u.Can("SUBJECT_HEAD", u.SubjectCode(), "")) {
		return nil, Forbidden
	}
	lesson, err := One(ctx, a.DB, "SELECT * FROM lessons WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4", id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	chunks, err := Rows(ctx, a.DB, `SELECT c.id,c.page,c.printed_page,c.section_id,c.content,v.title source_title,v.version_label,author.name author,reviewer.name reviewer FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id JOIN users author ON author.id=v.uploaded_by LEFT JOIN users reviewer ON reviewer.id=v.published_by WHERE c.lesson_id=$1 AND v.school_id=$2 AND v.subject=$3 AND v.grade=$4 AND v.active AND v.status='PUBLISHED' ORDER BY c.position`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	lesson["chunks"] = chunks
	sections, err := Rows(ctx, a.DB, `SELECT id,title,position FROM lesson_sections WHERE lesson_id=$1 ORDER BY position,id`, id)
	if err != nil {
		return nil, err
	}
	lesson["sections"] = sections
	sectionPages, err := Rows(ctx, a.DB, `SELECT p.section_id,p.version_id,p.page,p.printed_page,v.title FROM knowledge_section_pages p JOIN knowledge_versions v ON v.id=p.version_id JOIN knowledge_documents d ON d.id=v.document_id WHERE d.lesson_id=$1 AND v.school_id=$2 AND v.subject=$3 AND v.grade=$4 AND v.active AND v.status='PUBLISHED' ORDER BY p.section_id,p.printed_page,p.page`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	lesson["sectionPages"] = sectionPages
	shared, err := Rows(ctx, a.DB, `SELECT c.id,c.content,c.page,c.printed_page,v.title source_title,v.version_label FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id JOIN knowledge_documents d ON d.id=v.document_id WHERE d.shared AND v.school_id=$2 AND v.subject=$3 AND v.grade=$4 AND v.active AND v.status='PUBLISHED' AND `+lessonKnowledgeScope+` ORDER BY v.title,c.position LIMIT 30`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	lesson["sharedSources"] = shared
	return lesson, nil
}

type LessonInput struct {
	Title    string   `json:"title"`
	Chapter  string   `json:"chapter"`
	Position int      `json:"position"`
	Units    []string `json:"units"`
}

func (a *App) CreateLesson(ctx context.Context, u domain.User, in LessonInput) (string, error) {
	if !u.Can("ADMIN", "", "") {
		return "", Forbidden
	}
	if in.Title == "" || in.Chapter == "" || in.Position < 1 || len(in.Units) == 0 || len(in.Units) > 20 {
		return "", Fail(400, "VALIDATION", "Điền chương, tên bài, thứ tự và đơn vị kiến thức.")
	}
	id := ID()
	err := a.Change(ctx, u, "CURRICULUM_CREATED", id, func(tx pgx.Tx) error {
		var chapter string
		if err := tx.QueryRow(ctx, `INSERT INTO curriculum_chapters(id,school_id,subject,grade,title,position) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(school_id,subject,grade,title) DO UPDATE SET title=EXCLUDED.title RETURNING id`, ID(), u.SchoolID, u.SubjectCode(), u.GradeLevel(), in.Chapter, in.Position).Scan(&chapter); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, "INSERT INTO lessons(id,school_id,chapter,title,position,subject,grade,chapter_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)", id, u.SchoolID, in.Chapter, in.Title, in.Position, u.SubjectCode(), u.GradeLevel(), chapter); err != nil {
			return err
		}
		for _, title := range in.Units {
			if title == "" {
				return Fail(400, "VALIDATION", "Tên đơn vị kiến thức không được để trống.")
			}
			if _, err := tx.Exec(ctx, "INSERT INTO knowledge_units VALUES($1,$2,$3)", ID(), id, title); err != nil {
				return err
			}
		}
		return nil
	})
	return id, err
}
func (a *App) CompleteLesson(ctx context.Context, u domain.User, id string) error {
	if !u.CanCourse("STUDENT", "") {
		return Forbidden
	}
	return a.Change(ctx, u, "LESSON_COMPLETED", id, func(tx pgx.Tx) error {
		var ok bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id JOIN lessons l ON l.id=c.lesson_id WHERE l.id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4 AND v.active AND v.status='PUBLISHED')`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&ok); err != nil {
			return err
		}
		if !ok {
			return Fail(409, "KNOWLEDGE_NOT_PUBLISHED", "Bài học chưa có nội dung được xuất bản.")
		}
		_, err := tx.Exec(ctx, "INSERT INTO progress(student_id,lesson_id) VALUES($1,$2) ON CONFLICT DO NOTHING", u.ID, id)
		return err
	})
}
func (a *App) Profile(ctx context.Context, u domain.User, student string) (map[string]any, error) {
	return a.profile(ctx, u, student, false)
}
func (a *App) profile(ctx context.Context, u domain.User, student string, parentOnly bool) (map[string]any, error) {
	if parentOnly {
		var linked bool
		if err := a.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM parent_links WHERE parent_id=$1 AND student_id=$2 AND school_id=$3)", u.ID, student, u.SchoolID).Scan(&linked); err != nil {
			return nil, err
		}
		if !u.Can("PARENT", "", "") || !linked {
			return nil, Forbidden
		}
	}
	if err := a.CanStudent(ctx, u, student); err != nil {
		return nil, err
	}
	profile, err := One(ctx, a.DB, "SELECT id,name FROM users WHERE id=$1 AND school_id=$2", student, u.SchoolID)
	if err != nil {
		return nil, err
	}
	teacher, err := a.teachesStudent(ctx, u, student)
	if err != nil {
		return nil, err
	}
	teacher = teacher && !parentOnly
	mastery, err := Rows(ctx, a.DB, `SELECT k.id unit_id,k.title,l.id lesson_id,l.title lesson_title,round(100.0*sum(e.earned)/sum(e.possible),1) mastery,count(*) evidence_count,max(e.created_at) last_evidence_at,'weighted-points-v1' formula_version FROM mastery_evidence e JOIN knowledge_units k ON k.id=e.unit_id JOIN lessons l ON l.id=k.lesson_id JOIN test_sessions s ON s.id=e.session_id WHERE e.student_id=$1 AND l.subject=$3 AND l.grade=$4 AND ($2 OR s.released_at IS NOT NULL) GROUP BY k.id,l.id ORDER BY l.position,k.title`, student, teacher, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	results, err := Rows(ctx, a.DB, `SELECT p.session_id,p.score,p.max_score,p.submitted_at,a.title,s.released_at FROM participants p JOIN test_sessions s ON s.id=p.session_id JOIN assessments a ON a.id=s.assessment_id WHERE p.student_id=$1 AND a.subject=$3 AND a.grade=$4 AND p.submitted_at IS NOT NULL AND ($2 OR s.released_at IS NOT NULL) ORDER BY p.submitted_at DESC LIMIT 50`, student, teacher, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	visibility := []string{"STUDENT_VISIBLE", "STUDENT_AND_PARENT_VISIBLE"}
	if u.ID != student && !teacher {
		visibility = []string{"PARENT_VISIBLE", "STUDENT_AND_PARENT_VISIBLE"}
	}
	comments, err := Rows(ctx, a.DB, `SELECT c.id,c.body,c.visibility,c.created_at,t.name author FROM teacher_comments c JOIN users t ON t.id=c.teacher_id WHERE c.student_id=$1 AND c.subject=$4 AND c.grade=$5 AND ($2 OR c.visibility=ANY($3)) ORDER BY c.created_at DESC LIMIT 50`, student, teacher, visibility, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	paths, err := a.paths(ctx, u, student, teacher)
	if err != nil {
		return nil, err
	}
	profile["mastery"] = mastery
	history, err := Rows(ctx, a.DB, `SELECT k.id unit_id,k.title,s.id session_id,round(100.0*sum(e.earned)/sum(e.possible),1) percentage,max(e.created_at) recorded_at FROM mastery_evidence e JOIN knowledge_units k ON k.id=e.unit_id JOIN lessons l ON l.id=k.lesson_id JOIN test_sessions s ON s.id=e.session_id WHERE e.student_id=$1 AND l.subject=$3 AND l.grade=$4 AND ($2 OR s.released_at IS NOT NULL) GROUP BY k.id,s.id ORDER BY recorded_at LIMIT 200`, student, teacher, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	profile["history"] = history
	profile["results"] = results
	profile["comments"] = comments
	profile["paths"] = paths
	return profile, nil
}
func (a *App) Paths(ctx context.Context, u domain.User, student string) ([]map[string]any, error) {
	if err := a.CanStudent(ctx, u, student); err != nil {
		return nil, err
	}
	teacher, err := a.teachesStudent(ctx, u, student)
	if err != nil {
		return nil, err
	}
	return a.paths(ctx, u, student, teacher)
}
func (a *App) paths(ctx context.Context, u domain.User, student string, teacher bool) ([]map[string]any, error) {
	paths, err := Rows(ctx, a.DB, "SELECT id,summary,status,assigned_at,baseline_at,reassessment_session_id FROM learning_paths WHERE student_id=$1 AND school_id=$2 AND subject=$4 AND grade=$5 AND ($3 OR status NOT IN ('TEACHER_REVIEW','REJECTED')) ORDER BY created_at DESC", student, u.SchoolID, teacher, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	for _, p := range paths {
		items, err := Rows(ctx, a.DB, "SELECT i.*,l.title lesson_title FROM path_items i JOIN lessons l ON l.id=i.lesson_id WHERE path_id=$1 ORDER BY position", p["id"])
		if err != nil {
			return nil, err
		}
		p["items"] = items
	}
	return paths, nil
}

type PathInput struct {
	StudentID  string `json:"studentId"`
	Summary    string `json:"summary"`
	ArtifactID string `json:"artifactId,omitempty"`
	Items      []struct {
		LessonID string `json:"lessonId"`
		UnitID   string `json:"unitId"`
		Title    string `json:"title"`
		Reason   string `json:"reason"`
	} `json:"items"`
}

func (a *App) CreatePath(ctx context.Context, u domain.User, in PathInput) (string, error) {
	if !u.CanCourse("TEACHER", "") {
		return "", Forbidden
	}
	if err := a.CanStudent(ctx, u, in.StudentID); err != nil {
		return "", err
	}
	if in.Summary == "" || len(in.Items) == 0 || len(in.Items) > 10 {
		return "", Fail(400, "VALIDATION", "Lộ trình cần mục tiêu và 1–10 bước.")
	}
	id := ID()
	err := a.Change(ctx, u, "PATH_PROPOSED", id, func(tx pgx.Tx) error {
		original := string(JSON(in))
		var artifact any
		if in.ArtifactID != "" {
			if err := tx.QueryRow(ctx, "SELECT f.output FROM ai_artifacts f JOIN ai_calls c ON c.id=f.id WHERE f.id=$1 AND c.user_id=$2 AND c.task='LEARNING_PATH_PROPOSAL' AND c.subject=$3 AND c.grade=$4", in.ArtifactID, u.ID, u.SubjectCode(), u.GradeLevel()).Scan(&original); err != nil {
				return Forbidden
			}
			artifact = in.ArtifactID
			original = string(JSON(map[string]string{"aiOutput": original}))
		}
		_, err := tx.Exec(ctx, "INSERT INTO learning_paths(id,school_id,student_id,teacher_id,summary,status,original,proposed_artifact_id,subject,grade) VALUES($1,$2,$3,$4,$5,'TEACHER_REVIEW',$6,$7,$8,$9)", id, u.SchoolID, in.StudentID, u.ID, in.Summary, []byte(original), artifact, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		for i, item := range in.Items {
			var ok bool
			if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM knowledge_units k JOIN lessons l ON l.id=k.lesson_id WHERE k.id=$1 AND l.id=$2 AND l.school_id=$3 AND l.subject=$4 AND l.grade=$5)", item.UnitID, item.LessonID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&ok); err != nil {
				return err
			}
			if !ok || item.Title == "" {
				return Fail(400, "VALIDATION", "Bước lộ trình phải tham chiếu bài và đơn vị kiến thức có thật.")
			}
			if _, err = tx.Exec(ctx, "INSERT INTO path_items(id,path_id,lesson_id,unit_id,title,reason,position) VALUES($1,$2,$3,$4,$5,$6,$7)", ID(), id, item.LessonID, item.UnitID, item.Title, item.Reason, i); err != nil {
				return err
			}
		}
		return nil
	})
	return id, err
}

func (a *App) EditPath(ctx context.Context, u domain.User, id string, in PathInput) error {
	if !u.CanCourse("TEACHER", "") {
		return Forbidden
	}
	if err := a.CanStudent(ctx, u, in.StudentID); err != nil {
		return err
	}
	if in.Summary == "" || len(in.Items) < 1 || len(in.Items) > 10 {
		return Fail(400, "VALIDATION", "Lộ trình cần mục tiêu và 1–10 bước.")
	}
	return a.Change(ctx, u, "PATH_EDITED", id, func(tx pgx.Tx) error {
		p, err := One(ctx, tx, "SELECT student_id,status FROM learning_paths WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR UPDATE", id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		if stringValue(p, "student_id") != in.StudentID || stringValue(p, "status") != "TEACHER_REVIEW" {
			return InvalidState
		}
		if _, err = tx.Exec(ctx, "DELETE FROM path_items WHERE path_id=$1", id); err != nil {
			return err
		}
		for i, item := range in.Items {
			var valid bool
			if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM knowledge_units k JOIN lessons l ON l.id=k.lesson_id WHERE k.id=$1 AND l.id=$2 AND l.school_id=$3 AND l.subject=$4 AND l.grade=$5)", item.UnitID, item.LessonID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&valid); err != nil {
				return err
			}
			if !valid || item.Title == "" {
				return Fail(400, "VALIDATION", "Tham chiếu bài học không hợp lệ.")
			}
			if _, err = tx.Exec(ctx, "INSERT INTO path_items(id,path_id,lesson_id,unit_id,title,reason,position) VALUES($1,$2,$3,$4,$5,$6,$7)", ID(), id, item.LessonID, item.UnitID, item.Title, item.Reason, i); err != nil {
				return err
			}
		}
		_, err = tx.Exec(ctx, "UPDATE learning_paths SET summary=$2 WHERE id=$1", id, in.Summary)
		return err
	})
}
func (a *App) PathAction(ctx context.Context, u domain.User, id, action string) error {
	if action == "start" || action == "reassessment" {
		if !u.CanCourse("STUDENT", "") {
			return Forbidden
		}
	}
	return a.Change(ctx, u, "PATH_"+action, id, func(tx pgx.Tx) error {
		p, err := One(ctx, tx, "SELECT * FROM learning_paths WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR UPDATE", id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		student := stringValue(p, "student_id")
		status := stringValue(p, "status")
		switch action {
		case "approve", "reject":
			if !u.CanCourse("TEACHER", "") {
				return Forbidden
			}
			if err = a.CanStudent(ctx, u, student); err != nil {
				return err
			}
			if status != "TEACHER_REVIEW" {
				return InvalidState
			}
			next := "ASSIGNED"
			if action == "reject" {
				next = "REJECTED"
			}
			if action == "approve" {
				var unavailable int
				if err = tx.QueryRow(ctx, `SELECT count(*) FROM path_items i WHERE i.path_id=$1 AND NOT EXISTS(SELECT 1 FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id WHERE c.lesson_id=i.lesson_id AND v.active AND v.status='PUBLISHED')`, id).Scan(&unavailable); err != nil {
					return err
				}
				if unavailable > 0 {
					return Fail(409, "KNOWLEDGE_NOT_PUBLISHED", "Có bài học chưa xuất bản trong lộ trình.")
				}
			}
			_, err = tx.Exec(ctx, "UPDATE learning_paths SET status=$2,reviewer_id=$3,assigned_at=CASE WHEN $2='ASSIGNED' THEN now() END WHERE id=$1", id, next, u.ID)
			return err
		case "start":
			if u.ID != student || status != "ASSIGNED" {
				return InvalidState
			}
			_, err = tx.Exec(ctx, "UPDATE learning_paths SET status='IN_PROGRESS' WHERE id=$1", id)
			return err
		case "reassessment":
			if u.ID != student || status != "IN_PROGRESS" {
				return InvalidState
			}
			var remaining int
			if err = tx.QueryRow(ctx, "SELECT count(*) FROM path_items WHERE path_id=$1 AND completed_at IS NULL", id).Scan(&remaining); err != nil {
				return err
			}
			if remaining > 0 {
				return Fail(409, "PATH_INCOMPLETE", "Hoàn thành các bước ôn tập trước khi đánh giá lại.")
			}
			_, err = tx.Exec(ctx, "UPDATE learning_paths SET status='REASSESSMENT' WHERE id=$1", id)
			return err
		}
		return InvalidState
	})
}
func (a *App) CompleteItem(ctx context.Context, u domain.User, id string) error {
	if !u.CanCourse("STUDENT", "") {
		return Forbidden
	}
	return a.Change(ctx, u, "PATH_ITEM_COMPLETED", id, func(tx pgx.Tx) error {
		return checkChanged(tx.Exec(ctx, `UPDATE path_items i SET completed_at=COALESCE(i.completed_at,now()) FROM learning_paths p WHERE i.id=$1 AND i.path_id=p.id AND p.student_id=$2 AND p.subject=$3 AND p.grade=$4 AND p.status='IN_PROGRESS'`, id, u.ID, u.SubjectCode(), u.GradeLevel()))
	})
}

type CommentInput struct {
	ArtifactID string `json:"artifactId"`
	StudentID  string `json:"studentId"`
	Body       string `json:"body"`
	Visibility string `json:"visibility"`
}

func (a *App) Comment(ctx context.Context, u domain.User, in CommentInput) error {
	if !u.CanCourse("TEACHER", "") {
		return Forbidden
	}
	if err := a.CanStudent(ctx, u, in.StudentID); err != nil {
		return err
	}
	if len(in.Body) < 2 || len(in.Body) > 4000 {
		return Fail(400, "VALIDATION", "Nhận xét cần từ 2–4.000 ký tự.")
	}
	switch in.Visibility {
	case "TEACHER_ONLY", "STUDENT_VISIBLE", "PARENT_VISIBLE", "STUDENT_AND_PARENT_VISIBLE":
	default:
		return Fail(400, "VALIDATION", "Phạm vi hiển thị không hợp lệ.")
	}
	id := ID()
	return a.Change(ctx, u, "COMMENT_CREATED", id, func(tx pgx.Tx) error {
		if in.ArtifactID != "" {
			var allowed bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM ai_artifacts f JOIN ai_calls c ON c.id=f.id WHERE f.id=$1 AND c.user_id=$2 AND c.task='LEARNING_FEEDBACK' AND c.subject=$3 AND c.grade=$4 AND c.state='SETTLED' AND f.entity_ids @> $5::jsonb)`, in.ArtifactID, u.ID, u.SubjectCode(), u.GradeLevel(), string(JSON([]string{in.StudentID}))).Scan(&allowed); err != nil {
				return err
			}
			if !allowed {
				return Forbidden
			}
		}
		_, err := tx.Exec(ctx, "INSERT INTO teacher_comments(id,teacher_id,student_id,body,visibility,subject,grade,ai_artifact_id) VALUES($1,$2,$3,$4,$5,$6,$7,NULLIF($8,''))", id, u.ID, in.StudentID, in.Body, in.Visibility, u.SubjectCode(), u.GradeLevel(), in.ArtifactID)
		return err
	})
}
