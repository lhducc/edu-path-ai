package app

import (
	"context"
	"strings"
	"testing"
)

func TestLessonEditorsAndReusableSourcePages(t *testing.T) {
	a := testApp(t)
	a.Config.DataDir = t.TempDir()
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	head := testUser(t, a, "head")
	teacher := testUser(t, a, "teacher")
	ch, err := a.SaveChapter(ctx, admin, "", ChapterInput{Title: "Chủ đề nguồn", Position: 2})
	if err != nil {
		t.Fatal(err)
	}
	lesson, err := a.SaveWorkspaceLesson(ctx, admin, "", WorkspaceLessonInput{ChapterID: ch, Title: "Bài nguồn", Position: 2, Units: []string{"Bit"}, Sections: []SectionInput{{Title: "Phần thứ nhất"}, {Title: "Phần thứ hai"}}})
	if err != nil {
		t.Fatal(err)
	}
	other, err := a.SaveWorkspaceLesson(ctx, admin, "", WorkspaceLessonInput{ChapterID: ch, Title: "Bài khác", Position: 3, Units: []string{"Byte"}})
	if err != nil {
		t.Fatal(err)
	}
	if err = a.AssignLessonEditor(ctx, teacher, lesson, teacher.ID, true); err == nil {
		t.Fatal("teacher self assigned")
	}
	if err = a.AssignLessonEditor(ctx, head, lesson, teacher.ID, true); err != nil {
		t.Fatal(err)
	}
	in := BookInput{Title: "Trang sách", Publisher: "Fixture", Series: "Fixture", Version: "1", LessonID: lesson}
	wrong := in
	wrong.LessonID = other
	if _, err = a.UploadBook(ctx, teacher, wrong, "other.pdf", strings.NewReader("%PDF-1.4 fixture")); err == nil {
		t.Fatal("lesson assignment allowed other lesson")
	}
	id, err := a.UploadBook(ctx, teacher, in, "page.pdf", strings.NewReader("%PDF-1.4 fixture"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, `UPDATE knowledge_versions SET pdf_pages=1 WHERE id=$1`, id); err != nil {
		t.Fatal(err)
	}
	parts, err := Rows(ctx, a.DB, `SELECT id FROM lesson_sections WHERE lesson_id=$1 ORDER BY position`, lesson)
	if err != nil {
		t.Fatal(err)
	}
	pages := []SectionPageInput{{VersionID: id, Page: 1, PrintedPage: 15}}
	for _, s := range parts {
		if err = a.SetSectionPages(ctx, teacher, stringValue(s, "id"), pages, 1); err != nil {
			t.Fatal(err)
		}
	}
	if err = a.SetSectionPages(ctx, teacher, stringValue(parts[0], "id"), nil, 1); err == nil {
		t.Fatal("stale selection accepted")
	}
	if err = a.SetSectionPages(ctx, teacher, stringValue(parts[0], "id"), []SectionPageInput{{VersionID: id, Page: 2}}, 2); err == nil {
		t.Fatal("nonexistent page accepted")
	}
	if err = a.SaveReviewedPages(ctx, teacher, id, []ReviewedPage{{Page: 1, PrintedPage: 15, Content: "Nội dung trang sách đã được đối chiếu."}}, 1); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, teacher, id, "submit", ""); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, teacher, id, "publish", ""); err == nil {
		t.Fatal("lesson author published")
	}
	if err = a.ReviewKnowledge(ctx, head, id, "publish", ""); err != nil {
		t.Fatal("head publication denied", err)
	}
	if err = a.SetSectionPages(ctx, teacher, stringValue(parts[0], "id"), nil, 2); err == nil {
		t.Fatal("published selection changed without review")
	}
	next, err := a.ReviseKnowledge(ctx, teacher, id)
	if err != nil {
		t.Fatal(err)
	}
	var count int
	if err = a.DB.QueryRow(ctx, `SELECT count(*) FROM knowledge_section_pages WHERE version_id=$1`, next).Scan(&count); err != nil || count != 2 {
		t.Fatal("revision lost reused page", count, err)
	}
	if err = a.AssignLessonEditor(ctx, head, lesson, teacher.ID, false); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Book(ctx, teacher, next); err == nil {
		t.Fatal("revoked editor saw draft")
	}
	if err = a.SaveReviewedPages(ctx, teacher, next, []ReviewedPage{{Page: 1, Content: "Forbidden"}}, 1); err == nil {
		t.Fatal("revoked editor changed content")
	}
}
