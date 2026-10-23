package app

import (
	"context"
	"testing"
)

func TestHomeroomScopeAndYear(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin, _, _ := intakeFixture(t, a)
	teacher := testUser(t, a, "teacher")
	if err := a.AssignHomeroom(ctx, teacher, "6A", "teacher"); err == nil {
		t.Fatal("teacher changed homeroom")
	}
	for _, v := range [][2]string{{"other-class", "teacher"}, {"6A", "student"}} {
		if err := a.AssignHomeroom(ctx, admin, v[0], v[1]); err == nil {
			t.Fatal("invalid assignment accepted", v)
		}
	}
	if err := a.AssignHomeroom(ctx, admin, "6A", "teacher"); err != nil {
		t.Fatal(err)
	}
	if err := a.Assign(ctx, admin, AssignmentInput{UserID: "teacher", Role: "TEACHER", Subject: "TIN6", ClassID: "6B"}, false); err != nil {
		t.Fatal(err)
	}
	if err := a.AssignHomeroom(ctx, admin, "6B", "teacher"); err == nil {
		t.Fatal("two homerooms in same year")
	}
	if _, err := a.DB.Exec(ctx, "UPDATE classes SET homeroom_teacher_id='parent' WHERE id='other-class'"); err == nil {
		t.Fatal("cross-school foreign key missing")
	}
	if err := a.AssignHomeroom(ctx, admin, "6A", ""); err != nil {
		t.Fatal(err)
	}
	if err := a.AssignHomeroom(ctx, admin, "6B", "teacher"); err != nil {
		t.Fatal(err)
	}
	result, err := a.SchoolAdmin(ctx, admin)
	if err != nil {
		t.Fatal(err)
	}
	found := false
	for _, c := range result["classes"].([]map[string]any) {
		if c["id"] == "6B" {
			found = c["homeroom_teacher_id"] == "teacher" && c["homeroom_teacher_name"] == "Teacher"
		}
	}
	if !found {
		t.Fatal("homeroom missing from class administration")
	}
	if _, err := a.DB.Exec(ctx, "UPDATE academic_years SET status='CLOSED' WHERE id='fixture-year'"); err != nil {
		t.Fatal(err)
	}
	if err := a.AssignHomeroom(ctx, admin, "6B", ""); err == nil {
		t.Fatal("closed year changed")
	}
	var count int
	if err := a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE action='CLASS_HOMEROOM_ASSIGNED'").Scan(&count); err != nil || count != 3 {
		t.Fatal("successful changes must be audited", count, err)
	}
}

func TestHomeroomIndependentFromSubjectTeaching(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin, _, _ := intakeFixture(t, a)
	if err := a.AssignHomeroom(ctx, admin, "6B", "teacher"); err != nil {
		t.Fatal(err)
	}
	teacher := testUser(t, a, "teacher")
	if teacher.CanCourse("TEACHER", "6B") {
		t.Fatal("homeroom granted subject rights")
	}
}
