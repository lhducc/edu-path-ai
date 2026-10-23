package app

import (
	"context"
	"edupath/internal/domain"
	"strings"
	"testing"
)

func TestSchoolSetupProfileEnrollmentCredentialLifecycle(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	change := func(action string, v setupMap) any {
		t.Helper()
		out, err := a.SetupChange(ctx, admin, action, v)
		if err != nil {
			t.Fatalf("%s: %v", action, err)
		}
		return out
	}
	if _, err := a.SetupCatalog(ctx, testUser(t, a, "teacher")); err == nil {
		t.Fatal("teacher read private setup")
	}
	change("templates", setupMap{"name": "6T1", "grade": "6"})
	catalog, err := a.SetupCatalog(ctx, admin)
	if err != nil {
		t.Fatal(err)
	}
	templates := setupObjects(catalog["templates"])
	out := change("years", setupMap{"name": "2027–2028", "startDate": "2027-09-01", "endDate": "2028-05-31", "classes": []setupMap{{"templateId": templates[0]["id"], "name": "6T1"}}}).(setupMap)
	year := stringValue(out, "id")
	cohort := change("cohorts", setupMap{"name": "Khóa thử", "code": "K2", "entryYear": "2027"}).(setupMap)
	input := setupMap{"cohortId": cohort["id"], "entryGrade": "6", "entryYearId": year, "text": "Học Sinh Thử\t2015-01-01"}
	preview := change("profile-import", input).(setupMap)
	if len(setupObjects(preview["rows"])) != 1 {
		t.Fatal(preview)
	}
	var n int
	a.DB.QueryRow(ctx, `SELECT count(*) FROM student_profiles WHERE cohort_id=$1`, cohort["id"]).Scan(&n)
	if n != 0 {
		t.Fatal("preview wrote profiles")
	}
	input["previewToken"] = preview["previewToken"]
	input["confirm"] = true
	change("profile-import", input)
	if _, err = a.SetupChange(ctx, admin, "profile-import", input); err == nil {
		t.Fatal("duplicate import accepted")
	}
	catalog, err = a.SetupCatalog(ctx, admin)
	if err != nil {
		t.Fatal(err)
	}
	p := setupObjects(catalog["profiles"])[0]
	id := stringValue(p, "id")
	if p["credentialsIssued"] != false {
		t.Fatal("profile issued credentials early")
	}
	if _, err = a.SetupChange(ctx, admin, "credentials", setupMap{"studentIds": []string{id}}); err == nil {
		t.Fatal("unplaced profile issued account")
	}
	var class string
	for _, c := range setupObjects(catalog["classes"]) {
		if c["academic_year_id"] == year {
			class = stringValue(c, "id")
		}
	}
	staff := change("staff", setupMap{"name": "Giáo Viên Thử", "username": "gv.validation", "role": "TEACHER", "subjects": []string{"TIN6"}}).(setupMap)
	v := setupMap{"classId": class, "revision": 0, "studentIds": []string{id}, "teachers": setupMap{"TIN6": staff["id"]}, "homeroom": staff["id"], "confirm": true}
	change("class", v)
	if _, err = a.SetupChange(ctx, admin, "class", v); err == nil {
		t.Fatal("stale class revision accepted")
	}
	credentials := change("credentials", setupMap{"studentIds": []string{id}}).([]setupMap)
	if len(credentials) != 1 || credentials[0]["username"] != p["username"] {
		t.Fatal("identity changed")
	}
	if _, err = a.SetupChange(ctx, admin, "credentials", setupMap{"studentIds": []string{id}}); err == nil {
		t.Fatal("credential reissue reset password")
	}
	student := testUser(t, a, id)
	if !student.MustChangePassword || !student.CanCourse("STUDENT", class) {
		t.Fatal("new account scope or first login missing")
	}
	var secret bool
	a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM audit_logs WHERE details::text LIKE $1)`, "%"+stringValue(credentials[0], "password")+"%").Scan(&secret)
	if secret {
		t.Fatal("password in audit")
	}
	if !strings.HasPrefix(student.Username, "thuhsk2") {
		t.Fatal("username format")
	}
}
func TestSchoolSetupHeadGradeAndForeignScope(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	out, err := a.SetupChange(ctx, admin, "staff", setupMap{"name": "Tổ trưởng thử", "username": "head.validation", "role": "SUBJECT_HEAD", "subject": "TIN6", "grades": []string{"6"}})
	if err != nil {
		t.Fatal(err)
	}
	head := testUser(t, a, stringValue(out.(setupMap), "id"))
	head.ActiveSubject = "TIN6"
	head.ActiveGrade = 7
	if head.Can("SUBJECT_HEAD", "TIN6", "") {
		t.Fatal("head scope expanded to unassigned grade")
	}
	head.ActiveGrade = 6
	if !head.Can("SUBJECT_HEAD", "TIN6", "") {
		t.Fatal("head lost assigned scope")
	}
	foreign := domain.User{ID: admin.ID, SchoolID: "other", Assignments: []domain.Assignment{{Role: "ADMIN"}}}
	if _, err = a.SetupChange(ctx, foreign, "classes", setupMap{"yearId": "fixture-year", "name": "6Z", "grade": 6}); err == nil {
		t.Fatal("foreign year accepted")
	}
}
