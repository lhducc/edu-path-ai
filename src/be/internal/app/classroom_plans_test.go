package app

import (
	"context"
	"sync"
	"testing"
)

func TestClassroomPlanRoundsSnapshotAndScope(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u := testUser(t, a, "teacher")
	d := classroomDeck(t, a, u, "TEST")
	in := testInput(d)
	in.ClassIDs = []string{"6A", "6B"}
	if _, err := a.CreateClassroomTest(ctx, u, in); err == nil {
		t.Fatal("unassigned batch accepted")
	}
	var count int
	a.DB.QueryRow(ctx, "SELECT count(*) FROM classroom_test_plans").Scan(&count)
	if count != 0 {
		t.Fatal("partial batch committed")
	}
	if _, err := a.DB.Exec(ctx, `INSERT INTO assignments(user_id,role,class_id,school_id) VALUES('teacher','TEACHER','6B','school')`); err != nil {
		t.Fatal(err)
	}
	u = testUser(t, a, "teacher")
	p, err := a.CreateClassroomTest(ctx, u, in)
	if err != nil {
		t.Fatal(err)
	}
	pid := stringValue(p, "id")
	rooms := p["rooms"].([]map[string]any)
	if len(rooms) != 2 || rooms[0]["joinCode"] == rooms[1]["joinCode"] {
		t.Fatal("missing independent rooms", rooms)
	}
	oldQuestion := d.Questions[0]
	d.Questions[0].Correct = (d.Questions[0].Correct + 1) % 4
	if _, err = a.SaveQuizDeck(ctx, u, d); err != nil {
		t.Fatal(err)
	}
	in.PlanID = pid
	in.ClassIDs = []string{"6A"}
	in.Config.Duration = 30
	in.Config.AutoCollectAfter = 3
	p, err = a.CreateClassroomTest(ctx, u, in)
	if err != nil {
		t.Fatal(err)
	}
	rooms = p["rooms"].([]map[string]any)
	if len(rooms) != 3 || intValue(rooms[2], "round") != 2 {
		t.Fatal("round missing", rooms)
	}
	cfg := rooms[2]["config"].(map[string]any)
	if intValue(cfg, "duration") != 30 || intValue(rooms[0]["config"].(map[string]any), "duration") != 15 {
		t.Fatal("round configuration changed earlier room")
	}
	var aid string
	a.DB.QueryRow(ctx, `SELECT assessment_id FROM classroom_tests WHERE session_id=$1`, rooms[2]["id"]).Scan(&aid)
	qs, err := questions(ctx, a.DB, aid)
	if err != nil || qs[0].Correct != oldQuestion.Correct || qs[0].SourceQuestionID != oldQuestion.ID {
		t.Fatal("approved snapshot changed", err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, stringValue(rooms[2], "id"), "OPEN"); err != nil {
		t.Fatal(err)
	}
	p, err = a.ClassroomTest(ctx, u, pid)
	if err != nil {
		t.Fatal(err)
	}
	rooms = p["rooms"].([]map[string]any)
	if rooms[0]["state"] != "CREATED" || rooms[2]["state"] != "WAITING_ROOM" {
		t.Fatal("room action crossed rounds")
	}
	in.ClassIDs = []string{"6A", "6A"}
	if _, err = a.CreateClassroomTest(ctx, u, in); err == nil {
		t.Fatal("duplicate class accepted")
	}
	if _, err = a.ClassroomTest(ctx, testUser(t, a, "student"), pid); err == nil {
		t.Fatal("student saw plan")
	}
	if _, err = a.DB.Exec(ctx, `DELETE FROM assignments WHERE user_id='teacher' AND class_id='6B'`); err != nil {
		t.Fatal(err)
	}
	u = testUser(t, a, "teacher")
	p, err = a.ClassroomTest(ctx, u, pid)
	if err != nil || len(p["rooms"].([]map[string]any)) != 2 {
		t.Fatal("revoked roster exposed", err)
	}
	plans, err := a.ClassroomTests(ctx, u)
	if err != nil || len(plans) != 1 {
		t.Fatal("plan listed more than once", err)
	}
}

func TestClassroomLegacyPromotionAndConcurrentRounds(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u := testUser(t, a, "teacher")
	d := classroomDeck(t, a, u, "TEST")
	p, err := a.CreateClassroomTest(ctx, u, testInput(d))
	if err != nil {
		t.Fatal(err)
	}
	root := stringValue(p, "id")
	sid := stringValue(roomFromPlan(t, p), "id")
	var legacy string
	a.DB.QueryRow(ctx, `SELECT id FROM classroom_tests WHERE session_id=$1`, sid).Scan(&legacy)
	if _, err = a.DB.Exec(ctx, `UPDATE classroom_tests SET plan_id=NULL WHERE plan_id=$1`, root); err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, `DELETE FROM classroom_test_plans WHERE id=$1`, root); err != nil {
		t.Fatal(err)
	}
	var before string
	a.DB.QueryRow(ctx, `SELECT md5(string_agg(to_jsonb(q)::text,'' ORDER BY q.id)) FROM questions q JOIN classroom_tests t ON t.assessment_id=q.assessment_id WHERE t.id=$1`, legacy).Scan(&before)
	p, err = a.ClassroomTest(ctx, u, legacy)
	if err != nil {
		t.Fatal(err)
	}
	if len(p["rooms"].([]map[string]any)) != 1 {
		t.Fatal("legacy read failed")
	}
	in := testInput(d)
	in.PlanID = legacy
	in.Config.Duration = 25
	var wg sync.WaitGroup
	errs := make(chan error, 2)
	for range 2 {
		wg.Add(1)
		go func() { defer wg.Done(); _, e := a.CreateClassroomTest(ctx, u, in); errs <- e }()
	}
	wg.Wait()
	close(errs)
	for e := range errs {
		if e != nil {
			t.Fatal(e)
		}
	}
	p, err = a.ClassroomTest(ctx, u, legacy)
	if err != nil {
		t.Fatal(err)
	}
	rooms := p["rooms"].([]map[string]any)
	if len(rooms) != 3 || intValue(rooms[1], "round") != 2 || intValue(rooms[2], "round") != 3 {
		t.Fatal("concurrent rounds collided", rooms)
	}
	var after string
	a.DB.QueryRow(ctx, `SELECT md5(string_agg(to_jsonb(q)::text,'' ORDER BY q.id)) FROM questions q JOIN classroom_tests t ON t.assessment_id=q.assessment_id WHERE t.id=$1`, legacy).Scan(&after)
	if before != after {
		t.Fatal("promotion rewrote legacy question data")
	}
}
