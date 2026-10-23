package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"strings"
)

type KnowledgeRights struct {
	View      bool `json:"view"`
	Edit      bool `json:"edit"`
	Review    bool `json:"review"`
	Structure bool `json:"structure"`
	Manage    bool `json:"manage"`
}

func (a *App) CheckKnowledgeEdit(ctx context.Context, u domain.User) error {
	return a.requireKnowledge(ctx, u, "edit")
}

func (a *App) KnowledgeRights(ctx context.Context, u domain.User) (KnowledgeRights, error) {
	admin := u.Can("ADMIN", "", "")
	head := u.Can("SUBJECT_HEAD", u.SubjectCode(), "")
	r := KnowledgeRights{View: admin || head || u.CanCourse("TEACHER", ""), Edit: head, Review: admin || head, Structure: admin, Manage: admin || head}
	if !r.View {
		return r, nil
	}
	rows, err := Rows(ctx, a.DB, `SELECT can_edit,can_review FROM knowledge_permissions WHERE school_id=$1 AND user_id=$2 AND subject=$3 AND grade=$4`, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return r, err
	}
	if len(rows) > 0 {
		r.Edit = r.Edit || rows[0]["can_edit"] == true
		r.Review = r.Review || rows[0]["can_review"] == true
	}
	var assigned bool
	if err = a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM knowledge_lesson_editors e JOIN lessons l ON l.id=e.lesson_id WHERE e.user_id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4)`, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&assigned); err != nil {
		return r, err
	}
	r.Edit = r.Edit || assigned
	return r, nil
}
func (a *App) requireKnowledge(ctx context.Context, u domain.User, cap string) error {
	r, err := a.KnowledgeRights(ctx, u)
	if err != nil {
		return err
	}
	if (cap == "view" && r.View) || (cap == "edit" && r.Edit) || (cap == "review" && r.Review) || (cap == "structure" && r.Structure) {
		return nil
	}
	return Forbidden
}

type KnowledgeGrant struct {
	UserID string `json:"userId"`
	Edit   bool   `json:"edit"`
	Review bool   `json:"review"`
}

func (a *App) GrantKnowledge(ctx context.Context, u domain.User, in KnowledgeGrant) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	return a.Change(ctx, u, "KNOWLEDGE_PERMISSION_CHANGED", in.UserID, func(tx pgx.Tx) error {
		var valid bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users t WHERE t.id=$1 AND t.school_id=$2 AND t.active AND EXISTS(SELECT 1 FROM effective_assignments e LEFT JOIN classes c ON c.id=e.class_id WHERE e.user_id=t.id AND e.subject=$3 AND ((e.role='TEACHER' AND c.grade=$4) OR e.role='SUBJECT_HEAD')))`, in.UserID, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&valid); err != nil {
			return err
		}
		if !valid {
			return Forbidden
		}
		_, err := tx.Exec(ctx, `INSERT INTO knowledge_permissions(school_id,user_id,subject,grade,can_edit,can_review,granted_by) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(school_id,user_id,subject,grade) DO UPDATE SET can_edit=EXCLUDED.can_edit,can_review=EXCLUDED.can_review,granted_by=EXCLUDED.granted_by,updated_at=now()`, u.SchoolID, in.UserID, u.SubjectCode(), u.GradeLevel(), in.Edit, in.Review, u.ID)
		return err
	}, map[string]any{"subject": u.SubjectCode(), "grade": u.GradeLevel(), "permissions": in})
}
func (a *App) KnowledgeWorkspace(ctx context.Context, u domain.User) (map[string]any, error) {
	r, err := a.KnowledgeRights(ctx, u)
	if err != nil {
		return nil, err
	}
	if !r.View {
		return nil, Forbidden
	}
	lessons, err := a.Curriculum(ctx, u)
	if err != nil {
		return nil, err
	}
	chapters, err := Rows(ctx, a.DB, `SELECT id,title,position FROM curriculum_chapters WHERE school_id=$1 AND subject=$2 AND grade=$3 ORDER BY position,title`, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	sections, err := Rows(ctx, a.DB, `SELECT s.* FROM lesson_sections s JOIN lessons l ON l.id=s.lesson_id WHERE l.school_id=$1 AND l.subject=$2 AND l.grade=$3 ORDER BY s.position,s.id`, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	books, err := a.Books(ctx, u)
	if err != nil {
		return nil, err
	}
	people := []map[string]any{}
	if r.Manage {
		people, err = Rows(ctx, a.DB, `SELECT DISTINCT t.id,t.name,(COALESCE(p.can_edit,false) OR EXISTS(SELECT 1 FROM effective_assignments h WHERE h.user_id=t.id AND h.role='SUBJECT_HEAD' AND h.subject=$2)) can_edit,EXISTS(SELECT 1 FROM effective_assignments h WHERE h.user_id=t.id AND h.role='SUBJECT_HEAD' AND h.subject=$2) inherited_edit,(COALESCE(p.can_review,false) OR EXISTS(SELECT 1 FROM effective_assignments h WHERE h.user_id=t.id AND h.role='SUBJECT_HEAD' AND h.subject=$2)) can_review FROM users t JOIN effective_assignments e ON e.user_id=t.id LEFT JOIN classes c ON c.id=e.class_id LEFT JOIN knowledge_permissions p ON p.user_id=t.id AND p.school_id=t.school_id AND p.subject=$2 AND p.grade=$3 WHERE t.school_id=$1 AND t.active AND e.subject=$2 AND ((e.role='TEACHER' AND c.grade=$3) OR e.role='SUBJECT_HEAD') ORDER BY t.name,t.id`, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return nil, err
		}
	}
	editors, err := Rows(ctx, a.DB, `SELECT e.lesson_id,e.user_id,u.name FROM knowledge_lesson_editors e JOIN lessons l ON l.id=e.lesson_id JOIN users u ON u.id=e.user_id WHERE l.school_id=$1 AND l.subject=$2 AND l.grade=$3`, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	links, err := Rows(ctx, a.DB, `SELECT p.*,v.title,v.status FROM knowledge_section_pages p JOIN knowledge_versions v ON v.id=p.version_id WHERE v.school_id=$1 AND v.subject=$2 AND v.grade=$3 AND v.status<>'ARCHIVED' AND (v.active AND v.status='PUBLISHED' OR $4 OR EXISTS(SELECT 1 FROM knowledge_permissions k WHERE k.user_id=$5 AND k.school_id=$1 AND k.subject=$2 AND k.grade=$3 AND k.can_edit) OR EXISTS(SELECT 1 FROM knowledge_documents d JOIN knowledge_lesson_editors e ON e.lesson_id=d.lesson_id WHERE d.id=v.document_id AND e.user_id=$5))`, u.SchoolID, u.SubjectCode(), u.GradeLevel(), r.Review, u.ID)
	if err != nil {
		return nil, err
	}
	editableLessons := []string{}
	for _, l := range lessons {
		if a.requireLessonEditor(ctx, u, stringValue(l, "id")) == nil {
			editableLessons = append(editableLessons, stringValue(l, "id"))
		}
	}
	return map[string]any{"rights": r, "chapters": chapters, "lessons": lessons, "sections": sections, "sources": books, "people": people, "editors": editors, "sectionPages": links, "editableLessons": editableLessons, "canEditShared": a.requireLessonEditor(ctx, u, "") == nil}, nil
}

func (a *App) requireLessonEditor(ctx context.Context, u domain.User, lesson string) error {
	if !(u.CanCourse("TEACHER", "") || u.Can("SUBJECT_HEAD", u.SubjectCode(), "") || u.Can("ADMIN", "", "")) {
		return Forbidden
	}
	var allowed bool
	err := a.DB.QueryRow(ctx, `SELECT $5 OR EXISTS(SELECT 1 FROM knowledge_permissions p WHERE p.school_id=$2 AND p.user_id=$1 AND p.subject=$3 AND p.grade=$4 AND p.can_edit) OR EXISTS(SELECT 1 FROM knowledge_lesson_editors e JOIN lessons l ON l.id=e.lesson_id WHERE e.user_id=$1 AND e.lesson_id=$6 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4)`, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel(), u.Can("SUBJECT_HEAD", u.SubjectCode(), ""), lesson).Scan(&allowed)
	if err != nil {
		return err
	}
	if !allowed {
		return Forbidden
	}
	return nil
}
func (a *App) requireSourceEditor(ctx context.Context, u domain.User, id string) error {
	m, err := One(ctx, a.DB, `SELECT d.lesson_id FROM knowledge_versions v LEFT JOIN knowledge_documents d ON d.id=v.document_id WHERE v.id=$1 AND v.school_id=$2 AND v.subject=$3 AND v.grade=$4`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return Forbidden
	}
	return a.requireLessonEditor(ctx, u, stringValue(m, "lesson_id"))
}
func (a *App) AssignLessonEditor(ctx context.Context, u domain.User, lesson, user string, assigned bool) error {
	r, err := a.KnowledgeRights(ctx, u)
	if err != nil {
		return err
	}
	if !r.Manage {
		return Forbidden
	}
	return a.Change(ctx, u, "LESSON_EDITOR_ASSIGNED", lesson, func(tx pgx.Tx) error {
		var valid bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM lessons l JOIN users t ON t.school_id=l.school_id WHERE l.id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4 AND t.id=$5 AND t.active AND EXISTS(SELECT 1 FROM effective_assignments e JOIN classes c ON c.id=e.class_id WHERE e.user_id=t.id AND e.role='TEACHER' AND e.subject=l.subject AND c.grade=l.grade))`, lesson, u.SchoolID, u.SubjectCode(), u.GradeLevel(), user).Scan(&valid); err != nil {
			return err
		}
		if !valid {
			return Forbidden
		}
		if assigned {
			_, err = tx.Exec(ctx, `INSERT INTO knowledge_lesson_editors(lesson_id,user_id,assigned_by) VALUES($1,$2,$3) ON CONFLICT(lesson_id,user_id) DO NOTHING`, lesson, user, u.ID)
		} else {
			_, err = tx.Exec(ctx, `DELETE FROM knowledge_lesson_editors WHERE lesson_id=$1 AND user_id=$2`, lesson, user)
		}
		return err
	}, map[string]any{"userId": user, "assigned": assigned})
}

type ChapterInput struct {
	Title    string `json:"title"`
	Position int    `json:"position"`
}

func (a *App) SaveChapter(ctx context.Context, u domain.User, id string, in ChapterInput) (string, error) {
	if err := a.requireKnowledge(ctx, u, "structure"); err != nil {
		return "", err
	}
	in.Title = strings.TrimSpace(in.Title)
	if len(in.Title) < 2 || len(in.Title) > 200 || in.Position < 1 || in.Position > 100 {
		return "", Fail(400, "VALIDATION", "Nhập tên và thứ tự chủ đề hợp lệ.")
	}
	fresh := id == ""
	if fresh {
		id = ID()
	}
	err := a.Change(ctx, u, "CURRICULUM_CHAPTER_SAVED", id, func(tx pgx.Tx) error {
		if fresh {
			_, err := tx.Exec(ctx, `INSERT INTO curriculum_chapters(id,school_id,subject,grade,title,position) VALUES($1,$2,$3,$4,$5,$6)`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel(), in.Title, in.Position)
			return err
		}
		if err := checkChanged(tx.Exec(ctx, `UPDATE curriculum_chapters SET title=$5,position=$6 WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel(), in.Title, in.Position)); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `UPDATE lessons SET chapter=$2 WHERE chapter_id=$1`, id, in.Title)
		return err
	})
	return id, err
}

type SectionInput struct {
	ID       string `json:"id"`
	Title    string `json:"title"`
	Position int    `json:"position"`
}
type WorkspaceLessonInput struct {
	ChapterID string         `json:"chapterId"`
	Title     string         `json:"title"`
	Position  int            `json:"position"`
	Units     []string       `json:"units"`
	Sections  []SectionInput `json:"sections"`
}

func (a *App) SaveWorkspaceLesson(ctx context.Context, u domain.User, id string, in WorkspaceLessonInput) (string, error) {
	if err := a.requireKnowledge(ctx, u, "structure"); err != nil {
		return "", err
	}
	in.Title = strings.TrimSpace(in.Title)
	fresh := id == ""
	if fresh {
		id = ID()
	}
	if len(in.Title) < 2 || len(in.Title) > 200 || in.Position < 1 || in.Position > 1000 || len(in.Sections) > 50 || len(in.Units) > 20 || (fresh && len(in.Units) == 0) {
		return "", Fail(400, "VALIDATION", "Nhập bài học, thứ tự và đơn vị kiến thức hợp lệ.")
	}
	err := a.Change(ctx, u, "CURRICULUM_LESSON_SAVED", id, func(tx pgx.Tx) error {
		ch, err := One(ctx, tx, `SELECT title FROM curriculum_chapters WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4`, in.ChapterID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return Forbidden
		}
		if fresh {
			_, err = tx.Exec(ctx, `INSERT INTO lessons(id,school_id,subject,grade,chapter,chapter_id,title,position) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel(), ch["title"], in.ChapterID, in.Title, in.Position)
		} else {
			err = checkChanged(tx.Exec(ctx, `UPDATE lessons SET chapter=$5,chapter_id=$6,title=$7,position=$8 WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel(), ch["title"], in.ChapterID, in.Title, in.Position))
		}
		if err != nil {
			return err
		}
		if fresh {
			for _, title := range in.Units {
				title = strings.TrimSpace(title)
				if len(title) < 2 || len(title) > 200 {
					return Fail(400, "VALIDATION", "Tên đơn vị kiến thức cần từ 2–200 ký tự.")
				}
				if _, err = tx.Exec(ctx, `INSERT INTO knowledge_units(id,lesson_id,title) VALUES($1,$2,$3)`, ID(), id, title); err != nil {
					return err
				}
			}
		}
		seen := map[string]bool{}
		for i, s := range in.Sections {
			s.Title = strings.TrimSpace(s.Title)
			if len(s.Title) < 2 || len(s.Title) > 200 || seen[s.ID] && s.ID != "" {
				return Fail(400, "VALIDATION", "Phần học cần tên hợp lệ, không lặp.")
			}
			seen[s.ID] = true
			if s.Position < 1 {
				s.Position = i + 1
			}
			if s.ID == "" {
				_, err = tx.Exec(ctx, `INSERT INTO lesson_sections(id,lesson_id,title,position) VALUES($1,$2,$3,$4)`, ID(), id, s.Title, s.Position)
			} else {
				err = checkChanged(tx.Exec(ctx, `UPDATE lesson_sections SET title=$3,position=$4 WHERE id=$1 AND lesson_id=$2`, s.ID, id, s.Title, s.Position))
			}
			if err != nil {
				return err
			}
		}
		return nil
	})
	return id, err
}
