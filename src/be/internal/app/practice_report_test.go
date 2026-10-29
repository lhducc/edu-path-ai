package app

import (
	"context"
	"testing"
)

func TestPracticeMultiClassAtomicScopeAndLatestReport(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	d := classroomDeck(t, a, teacher, "PRACTICE")
	in := QuizDeliveryInput{DeckID: d.ID, Type: "PRACTICE", ClassIDs: []string{"6A", "6B"}}
	if err := a.DeliverQuiz(ctx, teacher, in); err == nil {
		t.Fatal("accepted unassigned class")
	}
	rows, _ := a.QuizDeliveries(ctx, teacher)
	if len(rows) != 0 {
		t.Fatal("partially delivered")
	}
	if _, err := a.DB.Exec(ctx, `INSERT INTO assignments(user_id,role,class_id,school_id) VALUES('teacher','TEACHER','6B','school')`); err != nil {
		t.Fatal(err)
	}
	teacher = testUser(t, a, "teacher")
	if err := a.DeliverQuiz(ctx, teacher, in); err != nil {
		t.Fatal(err)
	}
	rows, err := a.QuizDeliveries(ctx, teacher)
	if err != nil || len(rows) != 2 {
		t.Fatal(rows, err)
	}
	var delivery string
	for _, row := range rows {
		if row["class_id"] == "6A" {
			delivery = stringValue(row, "id")
		}
	}
	student := testUser(t, a, "student")
	if _, err = a.PracticeReport(ctx, student, delivery); err == nil {
		t.Fatal("student read class report")
	}
	report, err := a.PracticeReport(ctx, teacher, delivery)
	if err != nil || report["completed"] != 0 || report["assigned"] != 1 {
		t.Fatal(report, err)
	}
	item := report["students"].([]map[string]any)[0]
	if item["score"] != nil || item["attemptId"] != nil {
		t.Fatal("unfinished work became zero", item)
	}
	answers := map[string]int{}
	for _, q := range d.Questions {
		answers[q.ID] = q.Correct
	}
	if _, err = a.SubmitQuiz(ctx, student, QuizAttemptInput{DeliveryID: delivery, RequestID: "practice-first", Answers: answers}); err != nil {
		t.Fatal(err)
	}
	for _, q := range d.Questions {
		answers[q.ID] = (q.Correct + 1) % len(q.Choices)
	}
	if _, err = a.SubmitQuiz(ctx, student, QuizAttemptInput{DeliveryID: delivery, RequestID: "practice-second", Answers: answers}); err != nil {
		t.Fatal(err)
	}
	report, err = a.PracticeReport(ctx, teacher, delivery)
	if err != nil || report["completed"] != 1 {
		t.Fatal(report, err)
	}
	item = report["students"].([]map[string]any)[0]
	if intValue(item, "wrongCount") != len(d.Questions) || intValue(item, "unansweredCount") != 0 || item["answers"] != nil || item["questions"] != nil {
		t.Fatal("practice count report leaked answers or miscounted", item)
	}
	if intValue(item, "score") != 0 {
		t.Fatal("report used best instead of latest", item)
	}
	if err = a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: d.ID, Type: "PRACTICE", ClassIDs: []string{"6A", "6A"}}); err == nil {
		t.Fatal("duplicate classes accepted")
	}
}
