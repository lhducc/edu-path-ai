package app

import (
	"context"
	"testing"
)

func TestPracticeMaterialHiddenDuringAssessmentIncludingSubmissionRetry(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, teacher, "PRACTICE")
	if err := a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: d.ID, Type: "PRACTICE", ClassIDs: []string{"6A"}}); err != nil {
		t.Fatal(err)
	}
	deliveries, _ := a.QuizDeliveries(ctx, student)
	delivery := stringValue(deliveries[0], "id")
	input := QuizAttemptInput{DeliveryID: delivery, RequestID: "prior-practice-result", Answers: map[string]int{}}
	for _, q := range d.Questions {
		input.Answers[q.ID] = q.Correct
	}
	if _, err := a.SubmitQuiz(ctx, student, input); err != nil {
		t.Fatal(err)
	}
	run, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: delivery, RequestID: "current-self-test", Mode: "SELF_TEST"})
	if err != nil {
		t.Fatal(err)
	}
	history, err := a.QuizAttempts(ctx, student)
	if err != nil || len(history) != 1 || history[0]["questions"] != nil {
		t.Fatal("self test history exposed answer material", history, err)
	}
	if _, err = a.Practice(ctx, student, "old-attempt"); err == nil {
		t.Fatal("legacy practice bypassed self test")
	}
	if err = a.AbandonPracticeRun(ctx, student, stringValue(run, "id")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, `INSERT INTO assessments(id,school_id,teacher_id,class_id,title,duration_seconds) VALUES('privacy-assessment','school','teacher','6A','Privacy fixture',60);
 INSERT INTO test_sessions(id,assessment_id,join_code,state,started_at,end_at) VALUES('privacy-session','privacy-assessment','567891','IN_PROGRESS',now(),now()+interval '1 hour');
 INSERT INTO participants(session_id,student_id) VALUES('privacy-session','student');`); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SubmitQuiz(ctx, student, input); err == nil {
		t.Fatal("submission retry exposed key during official test")
	}
	history, err = a.QuizAttempts(ctx, student)
	if err != nil || history[0]["questions"] != nil {
		t.Fatal("official test history exposed key", err)
	}
	if _, err = a.StartPractice(ctx, student, ""); err == nil {
		t.Fatal("legacy start bypassed official test")
	}
	if _, err = a.Practice(ctx, student, "old-attempt"); err == nil {
		t.Fatal("legacy review bypassed official test")
	}
}
