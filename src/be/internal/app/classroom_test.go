package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"strings"
	"testing"
)

func classroomDeck(t *testing.T, a *App, u domain.User, purpose string) QuizDeck {
	t.Helper()
	qs := ClassroomDemoQuestions(purpose == "TEST")
	for i := range qs {
		qs[i].UnitID = "unit"
	}
	d, err := a.SaveQuizDeck(context.Background(), u, QuizDeck{Title: "Bộ câu hỏi thử nghiệm", Subject: "TIN6", Grade: 6, IntendedUse: purpose, Reviewed: true, Questions: qs})
	if err != nil {
		t.Fatal(err)
	}
	return d
}
func testInput(d QuizDeck) ClassroomTestInput {
	return ClassroomTestInput{Config: ClassroomTestConfig{Title: "Kiểm tra 15 câu", Mode: "COMMON", Duration: 15, QuestionCount: len(d.Questions), Allocation: "BALANCED"}, Variants: []ClassroomVariant{{Code: "101", Questions: d.Questions}}, SourceIDs: []string{d.ID}, ClassIDs: []string{"6A"}, Subject: "TIN6", Grade: 6}
}
func roomFromPlan(t *testing.T, p map[string]any) map[string]any {
	t.Helper()
	return p["rooms"].([]map[string]any)[0]
}

func TestManualDemoQuestions(t *testing.T) {
	for _, test := range []bool{false, true} {
		qs := ClassroomDemoQuestions(test)
		if len(qs) != 15 {
			t.Fatal("expected fifteen questions")
		}
		seen := map[string]bool{}
		for _, q := range qs {
			if err := q.Validate(); err != nil {
				t.Fatal(err)
			}
			if seen[q.Stem] {
				t.Fatal("duplicate question")
			}
			seen[q.Stem] = true
		}
	}
}

func TestClassroomRejectsInvalidConfigurationBeforeDatabase(t *testing.T) {
	a := &App{}
	ctx := context.Background()
	u := domain.User{ID: "teacher", SchoolID: "school", Assignments: []domain.Assignment{{Role: "TEACHER", Subject: "TIN6", ClassID: "6A", Grade: 6}}}
	for _, config := range []ClassroomTestInput{
		{Config: ClassroomTestConfig{AutoCollectAfter: -1}},
		{Subject: "TIN6", Grade: 6, Synthetic: true},
		{Subject: "TIN6", Grade: 6, Config: ClassroomTestConfig{Mode: "RANDOM"}},
		{Subject: "OTHER", Grade: 6},
	} {
		if _, err := a.CreateClassroomTest(ctx, u, config); err == nil {
			t.Fatal("unsupported configuration accepted")
		}
	}
	for _, in := range []QuizDeck{
		{Subject: "OTHER", Grade: 6, Title: "Wrong scope"},
		{Subject: "TIN6", Grade: 6, Title: "Missing questions", IntendedUse: "TEST"},
	} {
		if _, err := a.SaveQuizDeck(ctx, u, in); err == nil {
			t.Fatal("invalid deck accepted")
		}
	}
	if err := a.DeliverQuiz(ctx, u, QuizDeliveryInput{Type: "TEST", ClassIDs: []string{"6A"}}); err == nil {
		t.Fatal("official test delivered as practice")
	}
}
func TestClassroomPracticeSnapshotScopeAndRetry(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	other := testUser(t, a, "student2")
	d := classroomDeck(t, a, teacher, "PRACTICE")
	if err := a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{d.ID, []string{"6B"}, "PRACTICE"}); err == nil {
		t.Fatal("foreign class accepted")
	}
	if err := a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{d.ID, []string{"6A"}, "PRACTICE"}); err != nil {
		t.Fatal(err)
	}
	ds, err := a.QuizDeliveries(ctx, student)
	if err != nil || len(ds) != 1 {
		t.Fatal(ds, err)
	}
	id := stringValue(ds[0], "id")
	if strings.Contains(string(JSON(ds)), `"correct"`) || strings.Contains(string(JSON(ds)), `"explanation"`) {
		t.Fatal("answer key exposed before submit")
	}
	ds, err = a.QuizDeliveries(ctx, other)
	if err != nil || len(ds) != 0 {
		t.Fatal("foreign student saw delivery", err)
	}
	answers := map[string]int{}
	for _, q := range d.Questions {
		answers[q.ID] = q.Correct
	}
	in := QuizAttemptInput{DeliveryID: id, RequestID: "request-once-123", Answers: answers}
	if _, err = a.SubmitQuiz(ctx, other, in); err == nil {
		t.Fatal("foreign student submitted")
	}
	// Updating the deck leaves the assigned snapshot intact.
	stale := d
	d.Questions[0].Correct = (d.Questions[0].Correct + 1) % 4
	d, err = a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveQuizDeck(ctx, teacher, stale); err == nil {
		t.Fatal("stale authoring revision accepted")
	}
	result, err := a.SubmitQuiz(ctx, student, in)
	if err != nil {
		t.Fatal(err)
	}
	if intValue(result, "score") != 15 {
		t.Fatal("delivery snapshot changed", result)
	}
	again, err := a.SubmitQuiz(ctx, student, in)
	if err != nil || again["id"] != result["id"] {
		t.Fatal("submit retry duplicated", again, err)
	}
	in.Answers[d.Questions[0].ID] = (in.Answers[d.Questions[0].ID] + 1) % 4
	if _, err = a.SubmitQuiz(ctx, student, in); err == nil {
		t.Fatal("request ID reused with different answers")
	}
	if err = a.CloseQuizDelivery(ctx, teacher, id); err != nil {
		t.Fatal(err)
	}
	in.RequestID = "another-attempt-123"
	if _, err = a.SubmitQuiz(ctx, student, in); err == nil {
		t.Fatal("closed practice accepted")
	}
	var n int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM mastery_evidence").Scan(&n); err != nil || n != 0 {
		t.Fatal("practice wrote formal mastery", n, err)
	}
}
func TestClassroomTestLifecycleAndAnswerPrivacy(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	other := testUser(t, a, "student2")
	d := classroomDeck(t, a, u, "TEST")
	in := testInput(d)
	bad := in
	bad.Synthetic = true
	if _, err := a.CreateClassroomTest(ctx, u, bad); err == nil {
		t.Fatal("synthetic roster accepted")
	}
	bad = in
	bad.Config.Mode = "RANDOM"
	if _, err := a.CreateClassroomTest(ctx, u, bad); err == nil {
		t.Fatal("unsupported permutation accepted")
	}
	p, err := a.CreateClassroomTest(ctx, u, in)
	if err != nil {
		t.Fatal(err)
	}
	room := roomFromPlan(t, p)
	sid := stringValue(room, "id")
	pid := stringValue(p, "id")
	code := stringValue(room, "joinCode")
	if _, err = a.Join(ctx, student, code); err == nil {
		t.Fatal("joined before open")
	}
	if _, err = a.ClassroomTest(ctx, student, pid); err == nil {
		t.Fatal("student read teacher plan and keys")
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "JOIN_ALL"); err == nil {
		t.Fatal("simulation action accepted")
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, other, code); err == nil {
		t.Fatal("foreign class joined")
	}
	if _, err = a.Join(ctx, student, code); err != nil {
		t.Fatal(err)
	}
	waiting, err := a.Session(ctx, student, sid)
	if err != nil || waiting["questions"] != nil {
		t.Fatal("questions leaked before start", err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	s, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(JSON(s)), `"correct"`) {
		t.Fatal("answer key leaked during exam")
	}
	qs, err := questions(ctx, a.DB, stringValue(s, "assessment_id"))
	if err != nil {
		t.Fatal(err)
	}
	for _, q := range qs {
		if err = a.SaveAnswer(ctx, student, sid, q.ID, AnswerInput{Choice: q.Correct, Revision: 1}); err != nil {
			t.Fatal(err)
		}
	}
	if err = a.ClearAnswer(ctx, student, sid, qs[0].ID, 2); err != nil {
		t.Fatal(err)
	}
	if err = a.SaveAnswer(ctx, student, sid, qs[0].ID, AnswerInput{Choice: qs[0].Correct, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, code); err != nil {
		t.Fatal("reconnect failed", err)
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal(err)
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal("submit not idempotent", err)
	}
	s, err = a.Session(ctx, student, sid)
	if err != nil || intValue(s, "score") != 14 || len(s["result"].(studentExamResult).Questions) != 0 {
		t.Fatal("submitted summary missing or details exposed", err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "RELEASE"); err != nil {
		t.Fatal(err)
	}
	s, err = a.Session(ctx, student, sid)
	if err != nil || intValue(s, "score") != 14 {
		t.Fatal("cleared choice counted or wrong grade", s, err)
	}
	if strings.Contains(string(JSON(s)), `"correct"`) || strings.Contains(string(JSON(s)), `"explanation"`) {
		t.Fatal("released answer key leaked")
	}
	if result := s["result"].(studentExamResult); result.Correct != 14 || result.Unanswered != 1 {
		t.Fatal("released grading status missing", result)
	}
	var n int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM mastery_evidence WHERE session_id=$1", sid).Scan(&n); err != nil || n != 15 {
		t.Fatal("duplicate grading", n, err)
	}
	plans, err := a.ClassroomTests(ctx, u)
	if err != nil || len(plans) != 1 {
		t.Fatal("persistent teacher dashboard missing", err)
	}
}
func TestClassroomDeadlineAndCancel(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	d := classroomDeck(t, a, u, "TEST")
	p, err := a.CreateClassroomTest(ctx, u, testInput(d))
	if err != nil {
		t.Fatal(err)
	}
	r := roomFromPlan(t, p)
	pid, sid := stringValue(p, "id"), stringValue(r, "id")
	for _, action := range []string{"OPEN"} {
		if _, err = a.ClassroomAction(ctx, u, pid, sid, action); err != nil {
			t.Fatal(err)
		}
	}
	if _, err = a.Join(ctx, student, stringValue(r, "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE test_sessions SET started_at=now()-interval '2 minutes',end_at=now()-interval '1 minute' WHERE id=$1", sid); err != nil {
		t.Fatal(err)
	}
	if err = a.ExpireDueSessions(ctx); err != nil {
		t.Fatal(err)
	}
	s, err := a.Session(ctx, student, sid)
	if err != nil || s["state"] != "COMPLETED" || s["submitted_at"] == nil {
		t.Fatal("deadline did not collect", err)
	}
	p, err = a.CreateClassroomTest(ctx, u, testInput(d))
	if err != nil {
		t.Fatal(err)
	}
	r = roomFromPlan(t, p)
	if _, err = a.ClassroomAction(ctx, u, stringValue(p, "id"), stringValue(r, "id"), "CANCEL"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(r, "joinCode")); err == nil {
		t.Fatal("cancelled session accepted join")
	}
}
func TestClassroomDemoSeedIsRepeatable(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	if err := a.SeedClassroomDemo(ctx, "Local-classroom-123!"); err != nil {
		t.Fatal(err)
	}
	var before string
	if err := a.DB.QueryRow(ctx, "SELECT password_hash FROM users WHERE id='classroom-demo-teacher'").Scan(&before); err != nil {
		t.Fatal(err)
	}
	if err := a.SeedClassroomDemo(ctx, "Another-password-123!"); err != nil {
		t.Fatal(err)
	}
	var after string
	var n int
	a.DB.QueryRow(ctx, "SELECT password_hash FROM users WHERE id='classroom-demo-teacher'").Scan(&after)
	if before != after {
		t.Fatal("repeat seed reset password")
	}
	a.DB.QueryRow(ctx, "SELECT count(*) FROM quiz_decks WHERE school_id='classroom-demo'").Scan(&n)
	if n != 2 {
		t.Fatal("duplicate demo decks", n)
	}
	a.DB.QueryRow(ctx, "SELECT count(*) FROM quiz_attempts").Scan(&n)
	if n != 0 {
		t.Fatal("seed created fake results")
	}
	decks, err := a.QuizDecks(ctx, testUser(t, a, "classroom-demo-teacher"))
	if err != nil {
		t.Fatal(err)
	}
	var decoded []QuizDeck
	if err = json.Unmarshal(JSON(decks), &decoded); err != nil || len(decoded) != 2 {
		t.Fatal(err)
	}
}
