package app

import (
	"context"
	"testing"
)

func TestSelectedCollectionIsScopedAtomicAndIdempotent(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	if _, err := a.DB.Exec(ctx, "UPDATE assignments SET class_id='6A' WHERE user_id='student2'; UPDATE enrollments SET class_id='6A' WHERE student_id='student2'"); err != nil {
		t.Fatal(err)
	}
	second := testUser(t, a, "student2")
	p, err := a.CreateClassroomTest(ctx, u, testInput(classroomDeck(t, a, u, "TEST")))
	if err != nil {
		t.Fatal(err)
	}
	r := roomFromPlan(t, p)
	pid, sid, code := stringValue(p, "id"), stringValue(r, "id"), stringValue(r, "joinCode")
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, code); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, second, code); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "COLLECT", student.ID); err == nil {
		t.Fatal("collected before start")
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	s, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	qs, err := questions(ctx, a.DB, stringValue(s, "assessment_id"))
	if err != nil {
		t.Fatal(err)
	}
	if err = a.SaveAnswer(ctx, student, sid, qs[0].ID, AnswerInput{Choice: qs[0].Correct, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	for _, ids := range [][]string{nil, {student.ID, student.ID}, {student.ID, "foreign"}} {
		if _, err = a.ClassroomAction(ctx, u, pid, sid, "COLLECT", ids...); err == nil {
			t.Fatal("invalid group accepted", ids)
		}
	}
	if err = a.collectParticipants(ctx, student, sid, []string{second.ID}); err == nil {
		t.Fatal("student collected peer")
	}
	var count int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM participants WHERE session_id=$1 AND submitted_at IS NOT NULL", sid).Scan(&count); err != nil || count != 0 {
		t.Fatal("partial collection", count, err)
	}
	for i := 0; i < 2; i++ {
		if _, err = a.ClassroomAction(ctx, u, pid, sid, "COLLECT", student.ID); err != nil {
			t.Fatal(err)
		}
	}
	s, err = a.Session(ctx, student, sid)
	if err != nil || s["state"] != "IN_PROGRESS" || s["submitted_at"] == nil || intValue(s, "score") != int(qs[0].Weight) {
		t.Fatal("saved answers not collected", err)
	}
	if err = a.SaveAnswer(ctx, student, sid, qs[0].ID, AnswerInput{Choice: 0, Revision: 2}); err == nil {
		t.Fatal("collected answer changed")
	}
	s, err = a.Session(ctx, second, sid)
	if err != nil || s["submitted_at"] != nil {
		t.Fatal("peer collected", err)
	}
	if err = a.SaveAnswer(ctx, second, sid, qs[0].ID, AnswerInput{Choice: qs[0].Correct, Revision: 1}); err != nil {
		t.Fatal("peer cannot continue", err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "COLLECT", student.ID, second.ID); err != nil {
		t.Fatal(err)
	}
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM mastery_evidence WHERE session_id=$1 AND student_id=$2", sid, student.ID).Scan(&count); err != nil || count != len(qs) {
		t.Fatal("duplicate evidence", count, err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "COLLECT", student.ID); err == nil {
		t.Fatal("collected closed room")
	}
}
