package app

import (
	"context"
	"edupath/internal/domain"
	"testing"
)

func TestSchoolStructureScopeAndHistory(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := testUser(t, a, "teacher")
	admin.Assignments = append(admin.Assignments, domain.Assignment{Role: "ADMIN"})
	student := testUser(t, a, "student")
	if _, err := a.SchoolAdmin(ctx, student); err == nil {
		t.Fatal("student read school administration")
	}
	in := SchoolInput{Name: "2026 – 2027", StartDate: "2026-09-01", EndDate: "2027-05-31"}
	if _, err := a.SaveSchoolResource(ctx, student, "years", "", in); err == nil {
		t.Fatal("student created year")
	}
	bad := in
	bad.EndDate = "2026-01-01"
	if _, err := a.SaveSchoolResource(ctx, admin, "years", "", bad); err == nil {
		t.Fatal("invalid dates accepted")
	}
	year, err := a.SaveSchoolResource(ctx, admin, "years", "", in)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "years", year, in); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "subjects", "", SchoolInput{Name: "Toán", Code: "TOAN7"}); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "subjects", "TOAN7", SchoolInput{Name: "Môn Toán", Code: "TOAN7"}); err != nil {
		t.Fatal(err)
	}
	c, err := a.SaveSchoolResource(ctx, admin, "classes", "", SchoolInput{Name: "7A", Grade: 7, YearID: year})
	if err != nil {
		t.Fatal(err)
	}
	if err = a.Assign(ctx, admin, AssignmentInput{UserID: "head", Role: "SUBJECT_HEAD", Subject: "TOAN7"}, false); err != nil {
		t.Fatal(err)
	}
	head := testUser(t, a, "head")
	head.ActiveSubject = "TOAN7"
	head.ActiveGrade = 7
	curriculumAdmin := admin
	curriculumAdmin.ActiveSubject = head.ActiveSubject
	curriculumAdmin.ActiveGrade = 7
	lesson, err := a.CreateLesson(ctx, curriculumAdmin, LessonInput{Title: "Grade seven fixture", Chapter: "Fixture", Position: 1, Units: []string{"Fixture unit"}})
	if err != nil {
		t.Fatal(err)
	}
	var grade int
	if err = a.DB.QueryRow(ctx, "SELECT grade FROM lessons WHERE id=$1", lesson).Scan(&grade); err != nil || grade != 7 {
		t.Fatal("curriculum grade not preserved", grade, err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE lessons SET grade=10 WHERE id=$1", lesson); err == nil {
		t.Fatal("database accepted invalid grade")
	}
	head.ActiveGrade = 6
	curriculumAdmin.ActiveGrade = 6
	if _, err = a.CreateLesson(ctx, curriculumAdmin, LessonInput{Title: "Same subject at another grade", Chapter: "Fixture", Position: 1, Units: []string{"Grade six unit"}}); err != nil {
		t.Fatal("subject incorrectly bound to one grade", err)
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "classes", "other-class", SchoolInput{Name: "7B", Grade: 7, YearID: year}); err == nil {
		t.Fatal("cross school class edited")
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "classes", "", SchoolInput{Name: "10A", Grade: 10, YearID: year}); err == nil {
		t.Fatal("invalid grade")
	}
	other := admin
	other.SchoolID = "other"
	if _, err = a.SaveSchoolResource(ctx, other, "classes", "", SchoolInput{Name: "7B", Grade: 7, YearID: year}); err == nil {
		t.Fatal("cross school year")
	}
	if _, err = a.DB.Exec(ctx, "UPDATE classes SET academic_year_id=NULL WHERE id='6A'"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "classes", "6A", SchoolInput{Name: "6A", Grade: 6, YearID: year}); err != nil {
		t.Fatal("cannot confirm legacy year", err)
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "classes", "6A", SchoolInput{Name: "7A", Grade: 7, YearID: year}); err == nil {
		t.Fatal("historical class reassigned to new grade")
	}
	overview, err := a.SchoolAdmin(ctx, admin)
	if err != nil {
		t.Fatal(err)
	}
	if len(overview["years"].([]map[string]any)) != 2 {
		t.Fatal("year missing")
	}
	var audit int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE school_id='school' AND actor_id='teacher' AND entity_id IN ($1,$2,'TOAN7')", year, c).Scan(&audit); err != nil || audit < 5 {
		t.Fatal("audit missing", audit, err)
	}
}

func TestSchoolAssignmentsAndAccountRevocation(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := testUser(t, a, "teacher")
	admin.Assignments = append(admin.Assignments, domain.Assignment{Role: "ADMIN"})
	if _, err := a.DB.Exec(ctx, "INSERT INTO subjects(school_id,code,name) VALUES('school','TOAN6','Toán 6'); INSERT INTO assignments VALUES('teacher','ADMIN','TIN6','6A','school')"); err != nil {
		t.Fatal(err)
	}
	assignment := AssignmentInput{UserID: "teacher", Role: "TEACHER", Subject: "TOAN6", ClassID: "6B"}
	if err := a.SetClassSubjects(ctx, admin, "6B", []string{"TIN6", "TOAN6"}); err != nil {
		t.Fatal(err)
	}
	if err := a.Assign(ctx, testUser(t, a, "student"), assignment, false); err == nil {
		t.Fatal("student assigned permissions")
	}
	bad := assignment
	bad.ClassID = "other-class"
	if err := a.Assign(ctx, admin, bad, false); err == nil {
		t.Fatal("foreign class assigned")
	}
	bad = assignment
	bad.Subject = "UNKNOWN"
	if err := a.Assign(ctx, admin, bad, false); err == nil {
		t.Fatal("unknown subject assigned")
	}
	if err := a.Assign(ctx, admin, assignment, false); err != nil {
		t.Fatal(err)
	}
	changed := testUser(t, a, "teacher")
	if !changed.Can("TEACHER", "TOAN6", "6B") || changed.TokenVersion == 0 {
		t.Fatal("assignment or JWT revocation missing")
	}
	if err := a.Assign(ctx, admin, assignment, true); err != nil {
		t.Fatal(err)
	}
	if testUser(t, a, "teacher").Can("TEACHER", "TOAN6", "6B") {
		t.Fatal("removed scope retained")
	}
	if err := a.Assign(ctx, admin, AssignmentInput{UserID: "student", Role: "STUDENT", Subject: "TIN6", ClassID: "6A"}, true); err == nil {
		t.Fatal("last assignment removed")
	}
	if err := a.SetUserActive(ctx, admin, "student", false); err != nil {
		t.Fatal(err)
	}
	if _, err := a.User(ctx, "student"); err == nil {
		t.Fatal("locked user authenticated")
	}
	if err := a.SetUserActive(ctx, admin, "student", true); err != nil {
		t.Fatal(err)
	}
	if testUser(t, a, "student").TokenVersion < 2 {
		t.Fatal("old token could revive")
	}
	if err := a.SetUserActive(ctx, admin, "teacher", false); err == nil {
		t.Fatal("self-lock allowed")
	}
	authority := testUser(t, a, "head")
	authority.Assignments = append(authority.Assignments, domain.Assignment{Role: "ADMIN"})
	if err := a.SetUserActive(ctx, authority, "teacher", false); err == nil {
		t.Fatal("last active admin disabled")
	}
	if err := a.SetUserActive(ctx, admin, "not-in-school", false); err == nil {
		t.Fatal("missing account changed")
	}
	id, err := a.CreateUser(ctx, admin, NewUser{Username: "math.teacher", Name: "Math Teacher", Password: "test-only-long-password", Role: "TEACHER", ClassID: "6B", Subject: "TOAN6"})
	if err != nil {
		t.Fatal(err)
	}
	if !testUser(t, a, id).Can("TEACHER", "TOAN6", "6B") {
		t.Fatal("account created with wrong subject")
	}
	mathOnly := testUser(t, a, id)
	mathOnly.ActiveSubject = "TIN6"
	if _, err := a.Profile(ctx, mathOnly, "student2"); err == nil {
		t.Fatal("math-only assignment exposed Informatics profile")
	}
	other := admin
	other.SchoolID = "other"
	if err := a.SetUserActive(ctx, other, id, false); err == nil {
		t.Fatal("cross-school account changed")
	}
}
