package app

import (
	"context"
	"testing"
)

func TestEnrollmentDoesNotRequireOrInventSubject(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin, cohort, year := intakeFixture(t, a)
	class, err := a.SaveSchoolResource(ctx, admin, "classes", "", SchoolInput{Name: "6C", Grade: 6, YearID: year})
	if err != nil {
		t.Fatal(err)
	}
	result, err := a.Intake(ctx, admin, IntakeInput{CohortID: cohort, ClassID: class, Rows: []StudentRow{{Name: "Class-first student", Code: "00100"}}, Confirm: true})
	if err != nil {
		t.Fatal(err)
	}
	id := result["credentials"].([]map[string]any)[0]["id"].(string)
	student := testUser(t, a, id)
	if !student.Can("STUDENT", "", class) || student.CanCourse("STUDENT", class) {
		t.Fatal("missing identity or invented subject")
	}
	parentData, err := a.ProvisionParent(ctx, admin, "Verified Parent", id)
	if err != nil {
		t.Fatal("parent provisioning required a subject", err)
	}
	parent := testUser(t, a, parentData["id"].(string))
	if !parent.Can("PARENT", "", "") || parent.Assignments[0].ClassID != "" || parent.Assignments[0].Subject != "" {
		t.Fatal("parent has fabricated academic scope")
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "subjects", "", SchoolInput{Name: "Toán", Code: "MATH"}); err != nil {
		t.Fatal(err)
	}
	if err = a.SetClassSubjects(ctx, admin, class, []string{"TIN6", "MATH"}); err != nil {
		t.Fatal(err)
	}
	student = testUser(t, a, id)
	if student.TokenVersion == 0 || !student.CanCourse("STUDENT", class) {
		t.Fatal("class curriculum not inherited or JWT not revoked")
	}
	student.ActiveSubject = "MATH"
	if !student.CanCourse("STUDENT", class) {
		t.Fatal("second class subject not inherited")
	}
	if err = a.Assign(ctx, admin, AssignmentInput{UserID: id, Role: "STUDENT", Subject: "TIN6", ClassID: class}, false); err == nil {
		t.Fatal("independent subject assignment bypassed class curriculum")
	}
}
func TestTransferUsesDestinationCurriculum(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin, cohort, _ := intakeFixture(t, a)
	if _, err := a.SaveSchoolResource(ctx, admin, "subjects", "", SchoolInput{Name: "Toán", Code: "MATH"}); err != nil {
		t.Fatal(err)
	}
	if err := a.SetClassSubjects(ctx, admin, "6B", []string{"MATH"}); err != nil {
		t.Fatal(err)
	}
	result, err := a.Intake(ctx, admin, IntakeInput{CohortID: cohort, ClassID: "6A", Confirm: true, Rows: []StudentRow{{Name: "Transfer fixture", Code: "00101"}}})
	if err != nil {
		t.Fatal(err)
	}
	id := result["credentials"].([]map[string]any)[0]["id"].(string)
	// A legacy class may be configured with its year by Admin before transfer.
	var year string
	if err = a.DB.QueryRow(ctx, "SELECT academic_year_id FROM classes WHERE id='6A'").Scan(&year); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "classes", "6B", SchoolInput{Name: "6B", Grade: 6, YearID: year}); err != nil {
		t.Fatal(err)
	}
	if err = a.TransferStudent(ctx, admin, id, TransferInput{ClassID: "6B", Reason: "Chuyển theo lớp đích"}); err != nil {
		t.Fatal(err)
	}
	user := testUser(t, a, id)
	user.ActiveSubject = "TIN6"
	if user.CanCourse("STUDENT", "6A") || user.CanCourse("STUDENT", "6B") {
		t.Fatal("old subject retained")
	}
	user.ActiveSubject = "MATH"
	if !user.CanCourse("STUDENT", "6B") {
		t.Fatal("destination subject not granted")
	}
}
func TestSchoolAndHeadRolesDoNotRequireClass(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin, _, _ := intakeFixture(t, a)
	for _, role := range []string{"ADMIN", "SUBJECT_HEAD"} {
		subject := ""
		if role == "SUBJECT_HEAD" {
			subject = "TIN6"
		}
		id, err := a.CreateUser(ctx, admin, NewUser{Username: "scope." + role, Name: "Scope fixture", Password: "fixture-long-password", Role: role, Subject: subject})
		if err != nil {
			t.Fatal(role, err)
		}
		user := testUser(t, a, id)
		if !user.Can(role, subject, "") {
			t.Fatal("role missing")
		}
		for _, assignment := range user.Assignments {
			if assignment.ClassID != "" {
				t.Fatal("school/subject role bound to class")
			}
		}
		if role == "SUBJECT_HEAD" {
			if user.Can("SUBJECT_HEAD", "MATH", "") {
				t.Fatal("unassigned subject exposed")
			}
			if err = a.Assign(ctx, admin, AssignmentInput{UserID: id, Role: role, Subject: "TIN6", ClassID: "6A"}, false); err == nil {
				t.Fatal("head assignment accepted class scope")
			}
		}
	}
	if err := a.SetClassSubjects(ctx, testUser(t, a, "student"), "6A", []string{}); err == nil {
		t.Fatal("student changed curriculum")
	}
	if err := a.SetClassSubjects(ctx, admin, "other-class", []string{"TIN6"}); err == nil {
		t.Fatal("cross-school curriculum")
	}
	if err := a.SetClassSubjects(ctx, admin, "6A", []string{}); err == nil {
		t.Fatal("removed subject without resolving teacher assignment")
	}
}
