package app

import (
	"context"
	"edupath/internal/domain"
	"testing"
)

func TestReportCardListsEnrolledSubjectsAndOnlyPublishedGrades(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student, parent := testUser(t, a, "teacher"), testUser(t, a, "student"), testUser(t, a, "parent")
	if _, err := a.DB.Exec(ctx, "INSERT INTO subjects(school_id,code,name) VALUES('school','TOAN','Toán'); INSERT INTO class_subjects VALUES('6A','school','TOAN')"); err != nil {
		t.Fatal(err)
	}
	card, err := a.ReportCard(ctx, student, student.ID)
	if err != nil || len(card["courses"].([]map[string]any)) != 2 || len(card["entries"].([]map[string]any)) != 0 {
		t.Fatal(card, err)
	}
	if _, err = a.ReportCard(ctx, parent, "student2"); err == nil {
		t.Fatal("unlinked parent read report")
	}
	if _, err = a.ReportCard(ctx, student, "student2"); err == nil {
		t.Fatal("student read another report")
	}
	in := GradeInput{StudentID: student.ID, ClassID: "6A", Semester: 1, Title: "Điểm cũ chưa phân loại", Score: 0, MaxScore: 10}
	id, err := a.SaveGrade(ctx, teacher, "", in)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.PublishGrade(ctx, teacher, id, 1); err == nil {
		t.Fatal("unclassified draft published")
	}
	in.Category = "REGULAR"
	in.Revision = 1
	if _, err = a.SaveGrade(ctx, teacher, id, in); err != nil {
		t.Fatal(err)
	}
	card, err = a.ReportCard(ctx, parent, student.ID)
	if err != nil || len(card["entries"].([]map[string]any)) != 0 {
		t.Fatal("draft leaked", card, err)
	}
	if err = a.PublishGrade(ctx, teacher, id, 2); err != nil {
		t.Fatal(err)
	}
	for _, category := range []string{"REGULAR", "MIDTERM", "FINAL"} {
		in.Category = category
		in.Score = 8
		next, e := a.SaveGrade(ctx, teacher, "", in)
		if e != nil {
			t.Fatal(e)
		}
		if e = a.PublishGrade(ctx, teacher, next, 1); e != nil {
			t.Fatal(e)
		}
	}
	for _, u := range []domain.User{student, parent} {
		card, err = a.ReportCard(ctx, u, student.ID)
		if err != nil {
			t.Fatal(err)
		}
		grades := card["entries"].([]map[string]any)
		if len(grades) != 4 {
			t.Fatal("lost grades", grades)
		}
		regular, zero := 0, false
		for _, g := range grades {
			if g["category"] == "REGULAR" {
				regular++
				zero = zero || numberValue(g["score"]) == 0
			}
		}
		if regular != 2 || !zero {
			t.Fatal("multiple regular grades or explicit zero lost", grades)
		}
	}
	in.Category = "UNKNOWN"
	if _, err = a.SaveGrade(ctx, teacher, "", in); err == nil {
		t.Fatal("unknown category accepted")
	}
	var audit int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE action='GRADE_BEFORE_CHANGE' AND entity_id=$1", id).Scan(&audit); err != nil || audit != 1 {
		t.Fatal("classification audit", audit, err)
	}
}

func TestSessionGradeCategoryRetryPreservesSourceAndSemester(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, teacher, "TEST")
	plan, err := a.CreateClassroomTest(ctx, teacher, testInput(d))
	if err != nil {
		t.Fatal(err)
	}
	room := roomFromPlan(t, plan)
	pid, sid := stringValue(plan, "id"), stringValue(room, "id")
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(room, "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err = a.RecordSessionGrades(ctx, teacher, sid, 1, "MIDTERM"); err != nil {
			t.Fatal(err)
		}
	}
	if err = a.RecordSessionGrades(ctx, teacher, sid, 1, "FINAL"); err == nil {
		t.Fatal("retry changed category")
	}
	if err = a.RecordSessionGrades(ctx, teacher, sid, 2, "MIDTERM"); err == nil {
		t.Fatal("retry changed semester")
	}
	var count int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM grade_entries WHERE session_id=$1 AND category='MIDTERM'", sid).Scan(&count); err != nil || count != 1 {
		t.Fatal(count, err)
	}
}
