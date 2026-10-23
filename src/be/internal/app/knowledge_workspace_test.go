package app

import (
	"context"
	"strings"
	"testing"
)

func TestKnowledgeWorkspaceRightsAndPublication(t *testing.T) {
	a := testApp(t)
	a.Config.DataDir = t.TempDir()
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	editor := testUser(t, a, "teacher")
	if _, err := a.DB.Exec(ctx, `INSERT INTO users(id,school_id,username,name,password_hash) VALUES('reader','school','reader','Reader','unused');INSERT INTO assignments(user_id,role,subject,class_id,school_id) VALUES('reader','TEACHER','TIN6','6A','school')`); err != nil {
		t.Fatal(err)
	}
	reader := testUser(t, a, "reader")
	if err := a.GrantKnowledge(ctx, editor, KnowledgeGrant{UserID: editor.ID, Edit: true}); err == nil {
		t.Fatal("editor granted own privilege")
	}
	if err := a.GrantKnowledge(ctx, admin, KnowledgeGrant{UserID: editor.ID, Edit: true}); err != nil {
		t.Fatal(err)
	}
	if _, err := a.SaveChapter(ctx, editor, "", ChapterInput{Title: "Forbidden", Position: 2}); err == nil {
		t.Fatal("editor changed curriculum")
	}
	ch, err := a.SaveChapter(ctx, admin, "", ChapterInput{Title: "Chủ đề thử", Position: 2})
	if err != nil {
		t.Fatal(err)
	}
	lesson, err := a.SaveWorkspaceLesson(ctx, admin, "", WorkspaceLessonInput{ChapterID: ch, Title: "Bài thử", Position: 2, Units: []string{"Bit"}, Sections: []SectionInput{{Title: "Khái niệm", Position: 1}}})
	if err != nil {
		t.Fatal(err)
	}
	parts, err := Rows(ctx, a.DB, `SELECT id FROM lesson_sections WHERE lesson_id=$1`, lesson)
	if err != nil {
		t.Fatal(err)
	}
	section := stringValue(parts[0], "id")
	input := BookInput{Title: "Nguồn thử", Publisher: "Fixture", Series: "Fixture", Version: "v1", LessonID: lesson, SectionID: section}
	if _, err = a.UploadBook(ctx, reader, input, "test.pdf", strings.NewReader("%PDF-1.4 synthetic")); err == nil {
		t.Fatal("viewer uploaded")
	}
	id, err := a.UploadBook(ctx, editor, input, "test.pdf", strings.NewReader("%PDF-1.4 synthetic"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.Book(ctx, reader, id); err == nil {
		t.Fatal("draft leaked to viewer")
	}
	if _, err = a.Book(ctx, testUser(t, a, "student"), id); err == nil {
		t.Fatal("draft leaked to student")
	}
	pages := []ReviewedPage{{Page: 1, PrintedPage: 13, Content: "Bit chỉ nhận giá trị 0 hoặc 1."}}
	if err = a.SaveReviewedPages(ctx, editor, id, pages, 1); err != nil {
		t.Fatal(err)
	}
	if err = a.SaveReviewedPages(ctx, editor, id, pages, 1); err == nil {
		t.Fatal("stale draft overwrote a collaborator")
	}
	staleMetadata := input
	staleMetadata.Revision = 1
	if err = a.EditBookMetadata(ctx, editor, id, staleMetadata); err == nil {
		t.Fatal("stale metadata overwrote a collaborator")
	}
	if err = a.ReviewKnowledge(ctx, admin, id, "publish", ""); err == nil {
		t.Fatal("unsubmitted draft published")
	}
	if err = a.ReviewKnowledge(ctx, editor, id, "submit", ""); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, reader, id, "publish", ""); err == nil {
		t.Fatal("unassigned teacher published")
	}
	if err = a.SaveReviewedPages(ctx, editor, id, pages, 2); err == nil {
		t.Fatal("submitted version mutated")
	}
	if err = a.ReviewKnowledge(ctx, admin, id, "reject", ""); err == nil {
		t.Fatal("rejected without explanation")
	}
	if err = a.ReviewKnowledge(ctx, admin, id, "reject", "Đối chiếu lại hình"); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, editor, id, "submit", ""); err != nil {
		t.Fatal(err)
	}
	if err = a.GrantKnowledge(ctx, admin, KnowledgeGrant{UserID: reader.ID, Review: true}); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, reader, id, "publish", ""); err != nil {
		t.Fatal("explicit reviewer could not publish:", err)
	}
	if err = a.GrantKnowledge(ctx, admin, KnowledgeGrant{UserID: reader.ID}); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Book(ctx, reader, id); err != nil {
		t.Fatal(err)
	}
	got, err := a.Lesson(ctx, testUser(t, a, "student"), lesson)
	if err != nil || len(got["chunks"].([]map[string]any)) != 1 {
		t.Fatal(got, err)
	}
	next, err := a.ReviseKnowledge(ctx, editor, id)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.ReviseKnowledge(ctx, editor, id); err == nil {
		t.Fatal("multiple pending versions created")
	}
	if _, err = a.Book(ctx, reader, next); err == nil {
		t.Fatal("pending revision leaked")
	}
	if err = a.SaveReviewedPages(ctx, editor, next, []ReviewedPage{{Page: 1, PrintedPage: 13, Content: "Nội dung phiên bản mới đã được đối chiếu."}}, 1); err != nil {
		t.Fatal(err)
	}
	// A different source remains published when this document is revised.
	other := input
	other.Title = "Nguồn bổ sung"
	other.SectionID = ""
	otherID, err := a.UploadBook(ctx, editor, other, "other.pdf", strings.NewReader("%PDF-1.4 another"))
	if err != nil {
		t.Fatal(err)
	}
	if err = a.SaveReviewedPages(ctx, editor, otherID, pages, 1); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, editor, otherID, "submit", ""); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, admin, otherID, "publish", ""); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, editor, next, "submit", ""); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, admin, next, "publish", ""); err != nil {
		t.Fatal(err)
	}
	var active bool
	if err = a.DB.QueryRow(ctx, `SELECT active FROM knowledge_versions WHERE id=$1`, otherID).Scan(&active); err != nil || !active {
		t.Fatal("unrelated source archived", err)
	}
	if _, err = a.Book(ctx, reader, id); err == nil {
		t.Fatal("archived revision exposed as current")
	}
	if err = a.GrantKnowledge(ctx, admin, KnowledgeGrant{UserID: editor.ID}); err != nil {
		t.Fatal(err)
	}
	if err = a.SaveReviewedPages(ctx, editor, otherID, pages, 2); err == nil {
		t.Fatal("revoked edit right accepted")
	}
}

func TestKnowledgeSharedGlossaryAndScope(t *testing.T) {
	a := testApp(t)
	a.Config.DataDir = t.TempDir()
	ctx := context.Background()
	publishFixture(t, a)
	head := testUser(t, a, "head")
	id, err := a.UploadBook(ctx, head, BookInput{Title: "Thuật ngữ", Publisher: "Fixture", Series: "Fixture", Version: "1", Shared: true}, "glossary.pdf", strings.NewReader("%PDF-1.4 glossary"))
	if err != nil {
		t.Fatal(err)
	}
	if err = a.SaveReviewedPages(ctx, head, id, []ReviewedPage{{Page: 1, PrintedPage: 82, Content: "Bit là đơn vị nhỏ nhất trong lưu trữ thông tin."}}, 1); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, head, id, "submit", ""); err != nil {
		t.Fatal(err)
	}
	if err = a.ReviewKnowledge(ctx, head, id, "publish", ""); err != nil {
		t.Fatal(err)
	}
	sources, err := a.Search(ctx, testUser(t, a, "student"), "lesson", "Bit")
	if err != nil {
		t.Fatal(err)
	}
	found := false
	for _, s := range sources {
		if s.Title == "Thuật ngữ" {
			found = true
			if s.Page != 82 || s.PDFPage != 1 {
				t.Fatal("lost page provenance")
			}
		}
	}
	if !found {
		t.Fatal("shared glossary not retrieved")
	}
	foreign := head
	foreign.ActiveGrade = 7
	if _, err = a.Book(ctx, foreign, id); err == nil {
		t.Fatal("cross-grade source exposed")
	}
	if _, err = a.UploadBook(ctx, foreign, BookInput{Title: "Wrong", Publisher: "Fixture", Series: "Fixture", Version: "1", LessonID: "lesson"}, "wrong.pdf", strings.NewReader("%PDF-1.4 wrong")); err == nil {
		t.Fatal("cross-grade lesson assignment accepted")
	}
	if err = a.ReviewKnowledge(ctx, head, id, "archive", ""); err != nil {
		t.Fatal(err)
	}
	sources, err = a.Search(ctx, testUser(t, a, "student"), "lesson", "Bit")
	if err != nil {
		t.Fatal(err)
	}
	for _, s := range sources {
		if s.Title == "Thuật ngữ" {
			t.Fatal("archived glossary retrieved")
		}
	}
}
