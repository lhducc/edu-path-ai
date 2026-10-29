package app

import (
	"context"
	"testing"
)

func TestSessionCollectionSettingsAreScopedAndLockedAtStart(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	if _, err := a.DB.Exec(ctx, `INSERT INTO assignments(user_id,role,class_id,school_id) VALUES('teacher','TEACHER','6B','school')`); err != nil {
		t.Fatal(err)
	}
	teacher = testUser(t, a, "teacher")
	in := testInput(classroomDeck(t, a, teacher, "TEST"))
	in.ClassIDs = []string{"6A", "6B"}
	plan, err := a.CreateClassroomTest(ctx, teacher, in)
	if err != nil {
		t.Fatal(err)
	}
	rooms := plan["rooms"].([]map[string]any)
	sid := stringValue(rooms[0], "id")
	other := stringValue(rooms[1], "id")
	pid := stringValue(plan, "id")
	if rooms[0]["config"].(map[string]any)["title"] != in.Config.Title+" - 6A" {
		t.Fatal("missing class title")
	}
	if err = a.SetCollectionRule(ctx, student, sid, 2); err == nil {
		t.Fatal("student changed rule")
	}
	for _, n := range []int{-1, 2147483648} {
		if err = a.SetCollectionRule(ctx, teacher, sid, n); err == nil {
			t.Fatal("invalid threshold accepted")
		}
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "SET_COLLECTION_RULE", "2"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if err = a.SetCollectionRule(ctx, teacher, sid, 7); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(rooms[0], "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	if err = a.SetCollectionRule(ctx, teacher, sid, 0); err == nil {
		t.Fatal("running rule changed")
	}
	var limit int
	a.DB.QueryRow(ctx, "SELECT auto_collect_after FROM test_sessions WHERE id=$1", sid).Scan(&limit)
	if limit != 7 {
		t.Fatal(limit)
	}
	a.DB.QueryRow(ctx, "SELECT auto_collect_after FROM test_sessions WHERE id=$1", other).Scan(&limit)
	if limit != 0 {
		t.Fatal("changed sibling class")
	}
	var count int
	a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE action='SESSION_COLLECTION_RULE_CHANGED' AND entity_id=$1", sid).Scan(&count)
	if count != 2 {
		t.Fatal("missing or extra audits", count)
	}
}
