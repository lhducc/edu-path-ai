package app

import (
	"context"
	"testing"
)

func TestSubmittedPracticeExplanationUsesOwnRunAndBlocksNewAssessments(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	g := &explanationGenerator{}
	a.AI = g
	a.Config.DeepSeekModel = "explanation-review-test"
	a.Config.DeepSeekKey = "fake-provider-key"
	d := classroomDeck(t, a, teacher, "PRACTICE")
	d.Questions = d.Questions[:1]
	d.Questions[0].Explanation = ""
	d, err := a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: d.ID, Type: "PRACTICE", ClassIDs: []string{"6A"}}); err != nil {
		t.Fatal(err)
	}
	deliveries, _ := a.QuizDeliveries(ctx, student)
	did := stringValue(deliveries[0], "id")
	run, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: did, RequestID: "completed-explanation", Mode: "SELF_TEST"})
	if err != nil {
		t.Fatal(err)
	}
	rid := stringValue(run, "id")
	chat := AssistantInput{DeliveryID: did, QuestionID: d.Questions[0].ID, RunID: rid}
	if _, err = a.PracticeExplanation(ctx, student, rid, chat.QuestionID); err == nil {
		t.Fatal("self-test explanation during taking")
	}
	if _, err = a.SubmitQuiz(ctx, student, QuizAttemptInput{DeliveryID: did, RequestID: "completed-explanation", RunID: rid, Answers: map[string]int{}}); err != nil {
		t.Fatal(err)
	}
	if _, err = a.assistantQuestion(ctx, student, chat); err == nil {
		t.Fatal("chat without opening completed explanation")
	}
	result, err := a.PracticeExplanation(ctx, student, rid, chat.QuestionID)
	if err != nil || result["source"] != "AI" || g.calls.Load() != 1 {
		t.Fatal("completed fallback missing", result, err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE quiz_deliveries SET open=false WHERE id=$1", did); err != nil {
		t.Fatal(err)
	}
	if _, err = a.PracticeExplanation(ctx, student, rid, chat.QuestionID); err != nil || g.calls.Load() != 1 {
		t.Fatal("closed completed cache failed", err)
	}
	if _, err = a.assistantQuestion(ctx, student, chat); err != nil {
		t.Fatal("completed follow-up failed", err)
	}
	chat.RunID = "foreign"
	if _, err = a.assistantQuestion(ctx, student, chat); err == nil {
		t.Fatal("foreign run chat")
	}
	chat.RunID = rid
	if _, err = a.PracticeExplanation(ctx, testUser(t, a, "student2"), rid, chat.QuestionID); err == nil {
		t.Fatal("foreign review explanation")
	}
	attempts, err := a.QuizAttempts(ctx, student)
	if err != nil || len(attempts) != 1 || attempts[0]["runId"] != rid {
		t.Fatal("history run missing", err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE quiz_deliveries SET open=true WHERE id=$1", did); err != nil {
		t.Fatal(err)
	}
	active, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: did, RequestID: "new-self-test", Mode: "SELF_TEST"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.PracticeExplanation(ctx, student, rid, chat.QuestionID); err == nil {
		t.Fatal("history used to bypass self-test lock")
	}
	if _, err = a.assistantQuestion(ctx, student, chat); err == nil {
		t.Fatal("completed chat used during self-test")
	}
	if err = a.AbandonPracticeRun(ctx, student, stringValue(active, "id")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.PracticeExplanation(ctx, student, stringValue(active, "id"), chat.QuestionID); err == nil {
		t.Fatal("abandoned run explanation")
	}
	study, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: did, RequestID: "new-study", Mode: "STUDY"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.assistantQuestion(ctx, student, AssistantInput{DeliveryID: did, QuestionID: chat.QuestionID}); err == nil {
		t.Fatal("new run inherited opened state from history")
	}
	if _, err = a.assistantQuestion(ctx, student, chat); err != nil {
		t.Fatal("explicit completed run failed", err)
	}
	if err = a.AbandonPracticeRun(ctx, student, stringValue(study, "id")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, `INSERT INTO assessments(id,school_id,teacher_id,class_id,title,duration_seconds) VALUES('review-lock','school','teacher','6A','Review lock fixture',60);
INSERT INTO test_sessions(id,assessment_id,join_code,state,started_at,end_at) VALUES('review-lock-session','review-lock','456789','IN_PROGRESS',now(),now()+interval '1 hour');
INSERT INTO participants(session_id,student_id) VALUES('review-lock-session','student')`); err != nil {
		t.Fatal(err)
	}
	if _, err = a.PracticeExplanation(ctx, student, rid, chat.QuestionID); err == nil {
		t.Fatal("completed review bypassed official test")
	}
	if _, err = a.assistantQuestion(ctx, student, chat); err == nil {
		t.Fatal("completed chat bypassed official test")
	}
}
