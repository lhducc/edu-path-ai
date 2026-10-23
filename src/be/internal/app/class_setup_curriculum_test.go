package app

import (
	"context"
	"testing"
)

func TestSetupClassCurriculumAndStaffAreAtomic(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	if _, err := a.DB.Exec(ctx, `INSERT INTO subjects(school_id,code,name) VALUES('school','MATH','Toán'); UPDATE classes SET setup_status='READY' WHERE id='6A'`); err != nil {
		t.Fatal(err)
	}
	staff, err := a.SetupChange(ctx, admin, "staff", setupMap{"name": "Math Teacher", "username": "math.teacher", "role": "TEACHER", "subjects": []string{"MATH"}})
	if err != nil {
		t.Fatal(err)
	}
	mathID := stringValue(staff.(setupMap), "id")
	input := setupMap{"classId": "6A", "revision": 0, "studentIds": []string{}, "teachers": setupMap{"TIN6": "teacher", "MATH": mathID}, "subjects": []string{"TIN6", "MATH"}, "staffOnly": true, "confirm": false}
	if _, err = a.SetupChange(ctx, testUser(t, a, "teacher"), "class", input); err == nil {
		t.Fatal("teacher changed class curriculum")
	}
	input["classId"] = "other-class"
	if _, err = a.SetupChange(ctx, admin, "class", input); err == nil {
		t.Fatal("foreign class changed")
	}
	input["classId"] = "6A"
	if _, err = a.SetupChange(ctx, admin, "class", input); err != nil {
		t.Fatal(err)
	}
	var count int
	a.DB.QueryRow(ctx, `SELECT count(*) FROM class_subjects WHERE class_id='6A'`).Scan(&count)
	if count != 1 {
		t.Fatal("draft changed live curriculum")
	}
	input["revision"] = 1
	input["confirm"] = true
	before := testUser(t, a, "student").TokenVersion
	if _, err = a.SetupChange(ctx, admin, "class", input); err != nil {
		t.Fatal(err)
	}
	a.DB.QueryRow(ctx, `SELECT count(*) FROM class_subjects WHERE class_id='6A'`).Scan(&count)
	if count != 2 {
		t.Fatal("added subject missing")
	}
	if testUser(t, a, "student").TokenVersion <= before {
		t.Fatal("student session did not refresh scope")
	}
	if !testUser(t, a, mathID).Can("TEACHER", "MATH", "6A") {
		t.Fatal("math assignment missing")
	}
	a.DB.QueryRow(ctx, `SELECT count(*) FROM enrollments WHERE class_id='6A' AND ended_at IS NULL`).Scan(&count)
	if count != 1 {
		t.Fatal("staff edit changed membership")
	}
	if _, err = a.SetupChange(ctx, admin, "class", input); err == nil {
		t.Fatal("stale revision accepted")
	}
	input["revision"] = 2
	input["subjects"] = []string{"TIN6", "FOREIGN"}
	if _, err = a.SetupChange(ctx, admin, "class", input); err == nil {
		t.Fatal("unknown subject accepted")
	}
	a.DB.QueryRow(ctx, `SELECT count(*) FROM class_subjects WHERE class_id='6A'`).Scan(&count)
	if count != 2 {
		t.Fatal("failed update changed live subjects")
	}
	input["subjects"] = []string{"TIN6", "MATH"}
	input["teachers"] = setupMap{"TIN6": "teacher", "MATH": "teacher"}
	if _, err = a.SetupChange(ctx, admin, "class", input); err == nil {
		t.Fatal("unqualified teacher accepted")
	}
	if _, err = a.DB.Exec(ctx, `UPDATE academic_years SET status='CLOSED' WHERE id='fixture-year'`); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SetupChange(ctx, admin, "class", input); err == nil {
		t.Fatal("closed year changed")
	}
	a.DB.QueryRow(ctx, `SELECT count(*) FROM audit_logs WHERE action='CLASS_CURRICULUM_VALUES'`).Scan(&count)
	if count != 1 {
		t.Fatal("missing curriculum audit", count)
	}
}
