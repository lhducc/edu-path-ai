package app

import (
	"context"
	"edupath/internal/domain"
	"testing"
)

func TestAdministrationSettingsNamesAndParentLinks(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := testUser(t, a, "teacher")
	admin.Assignments = append(admin.Assignments, domain.Assignment{Role: "ADMIN"})
	student := testUser(t, a, "student")
	parent := testUser(t, a, "parent")
	if _, err := a.SaveSchoolResource(ctx, student, "settings", "", SchoolInput{Name: "Changed school"}); err == nil {
		t.Fatal("student changed school")
	}
	if _, err := a.SaveSchoolResource(ctx, admin, "settings", "other", SchoolInput{Name: "Changed school"}); err == nil {
		t.Fatal("foreign school settings")
	}
	if _, err := a.SaveSchoolResource(ctx, admin, "settings", "", SchoolInput{Name: "Updated school"}); err != nil {
		t.Fatal(err)
	}
	var name string
	if err := a.DB.QueryRow(ctx, "SELECT name FROM schools WHERE id='school'").Scan(&name); err != nil || name != "Updated school" {
		t.Fatal(name, err)
	}
	if err := a.UpdateUserName(ctx, student, "student2", "Wrong actor"); err == nil {
		t.Fatal("student managed names")
	}
	if err := a.UpdateUserName(ctx, admin, "student2", "Updated student"); err != nil {
		t.Fatal(err)
	}
	link := ParentLinkInput{ParentID: "parent", StudentID: "student2"}
	if err := a.ParentLink(ctx, student, link); err == nil {
		t.Fatal("student linked a parent")
	}
	if err := a.CanStudent(ctx, parent, "student2"); err == nil {
		t.Fatal("unlinked child visible")
	}
	if err := a.ParentLink(ctx, admin, link); err != nil {
		t.Fatal(err)
	}
	if err := a.ParentLink(ctx, admin, link); err != nil {
		t.Fatal("duplicate link must be idempotent", err)
	}
	if err := a.CanStudent(ctx, parent, "student2"); err != nil {
		t.Fatal(err)
	}
	other := admin
	other.SchoolID = "other"
	if err := a.ParentLink(ctx, other, link); err == nil {
		t.Fatal("cross-school link")
	}
	link.Remove = true
	if err := a.ParentLink(ctx, admin, link); err != nil {
		t.Fatal(err)
	}
	if err := a.CanStudent(ctx, parent, "student2"); err == nil {
		t.Fatal("removed link still grants access")
	}
	if testUser(t, a, "parent").TokenVersion < 2 {
		t.Fatal("parent JWTs were not revoked")
	}
	data, err := a.SchoolAdmin(ctx, admin)
	if err != nil {
		t.Fatal(err)
	}
	links := data["parent_links"].([]map[string]any)
	if len(links) != 1 || links[0]["student_id"] != "student" {
		t.Fatal("unrelated link lost", links)
	}
	var audited int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE actor_id='teacher' AND action IN ('SCHOOL_SETTINGS_SAVED','USER_NAME_CHANGED','PARENT_LINK_CHANGED') AND details<>'{}'::jsonb").Scan(&audited); err != nil || audited < 5 {
		t.Fatal("audit detail missing", audited, err)
	}
}

func TestKnowledgeMetadataRemainsTeacherGovernedAndImmutableAfterPublication(t *testing.T) {
	a := testApp(t)
	publishFixture(t, a)
	ctx := context.Background()
	head := testUser(t, a, "head")
	teacher := testUser(t, a, "teacher")
	in := BookInput{Title: "Updated source", Publisher: "Publisher", Version: "v2", Series: "Fixture series"}
	if err := a.EditBookMetadata(ctx, teacher, "draft", in); err == nil {
		t.Fatal("teacher edited governed source")
	}
	if err := a.EditBookMetadata(ctx, head, "published", in); err == nil {
		t.Fatal("published provenance changed")
	}
	if err := a.EditBookMetadata(ctx, head, "draft", in); err != nil {
		t.Fatal(err)
	}
	book, err := a.Book(ctx, head, "draft")
	if err != nil || book["title"] != in.Title || book["version_label"] != in.Version {
		t.Fatal(book, err)
	}
	foreign := head
	foreign.SchoolID = "other"
	if err = a.EditBookMetadata(ctx, foreign, "draft", in); err == nil {
		t.Fatal("cross-school metadata")
	}
	foreign = head
	foreign.ActiveSubject = "OTHER"
	if err = a.EditBookMetadata(ctx, foreign, "draft", in); err == nil {
		t.Fatal("cross-subject metadata")
	}
	if _, err = a.DB.Exec(ctx, "UPDATE knowledge_versions SET status='PROCESSING' WHERE id='draft'"); err != nil {
		t.Fatal(err)
	}
	if err = a.EditBookMetadata(ctx, head, "draft", in); err == nil {
		t.Fatal("processing source mutated")
	}
	var audited bool
	if err = a.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM audit_logs WHERE entity_id='draft' AND action='KNOWLEDGE_METADATA_EDITED' AND details ? 'before' AND details ? 'after')").Scan(&audited); err != nil || !audited {
		t.Fatal("metadata audit missing", err)
	}
}
