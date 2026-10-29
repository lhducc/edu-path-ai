package app

import (
	"context"
	"testing"
)

func TestPracticeRunModesAbandonRetryAndAIGuard(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	deck := classroomDeck(t, a, teacher, "PRACTICE")
	if err := a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: deck.ID, Type: "PRACTICE", ClassIDs: []string{"6A"}}); err != nil {
		t.Fatal(err)
	}
	deliveries, err := a.QuizDeliveries(ctx, teacher)
	if err != nil {
		t.Fatal(err)
	}
	delivery := stringValue(deliveries[0], "id")
	in := PracticeRunInput{DeliveryID: delivery, RequestID: "self-test-first", Mode: "SELF_TEST"}
	if _, err = a.StartPracticeRun(ctx, teacher, in); err == nil {
		t.Fatal("teacher started student run")
	}
	run, err := a.StartPracticeRun(ctx, student, in)
	if err != nil {
		t.Fatal(err)
	}
	choice := deck.Questions[0].Correct
	check := PracticeCheckInput{QuestionID: deck.Questions[0].ID, Choice: &choice}
	if _, err = a.CheckPracticeAnswer(ctx, student, stringValue(run, "id"), check); err == nil {
		t.Fatal("self test exposed correctness")
	}
	same, err := a.StartPracticeRun(ctx, student, in)
	if err != nil || same["id"] != run["id"] {
		t.Fatal("start retry duplicated", err)
	}
	if _, err = a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: delivery, RequestID: "parallel-study", Mode: "STUDY"}); err == nil {
		t.Fatal("parallel run allowed")
	}
	if _, err = a.AskAssistant(ctx, student, AssistantInput{Message: "Giải thích câu hỏi", LessonID: "lesson"}); err == nil {
		t.Fatal("AI allowed in self test")
	}
	if _, err = a.Feedback(ctx, student, FeedbackInput{}); err == nil {
		t.Fatal("AI feedback allowed in self test")
	}
	if err = a.AbandonPracticeRun(ctx, testUser(t, a, "student2"), stringValue(run, "id")); err == nil {
		t.Fatal("foreign abandon allowed")
	}
	for i := 0; i < 2; i++ {
		if err = a.AbandonPracticeRun(ctx, student, stringValue(run, "id")); err != nil {
			t.Fatal(err)
		}
	}
	attempts, err := a.QuizAttempts(ctx, student)
	if err != nil || len(attempts) != 0 {
		t.Fatal("abandon created result", attempts, err)
	}
	input := QuizAttemptInput{DeliveryID: delivery, RequestID: in.RequestID, RunID: stringValue(run, "id"), Answers: map[string]int{}, Selections: map[string][]int{}}
	if _, err = a.SubmitQuiz(ctx, student, input); err == nil {
		t.Fatal("abandoned run submitted")
	}
	in.RequestID = "self-test-second"
	run, err = a.StartPracticeRun(ctx, student, in)
	if err != nil {
		t.Fatal(err)
	}
	input.RunID = stringValue(run, "id")
	input.RequestID = in.RequestID
	input.Answers["foreign-question"] = 0
	if _, err = a.SubmitQuiz(ctx, student, input); err == nil {
		t.Fatal("unknown question accepted")
	}
	delete(input.Answers, "foreign-question")
	input.RunID = ""
	if _, err = a.SubmitQuiz(ctx, student, input); err == nil {
		t.Fatal("active run bypassed")
	}
	input.RunID = stringValue(run, "id")
	result, err := a.SubmitQuiz(ctx, student, input)
	if err != nil || result["mode"] != "SELF_TEST" || intValue(result, "score") != 0 {
		t.Fatal(result, err)
	}
	retry, err := a.SubmitQuiz(ctx, student, input)
	if err != nil || retry["id"] != result["id"] {
		t.Fatal("submit retry failed", err)
	}
	input.Answers[deck.Questions[0].ID] = deck.Questions[0].Correct
	if _, err = a.SubmitQuiz(ctx, student, input); err == nil {
		t.Fatal("retry changed answers")
	}
	current, err := a.CurrentPracticeRun(ctx, student)
	if err != nil || len(current) != 0 {
		t.Fatal("submitted run still active", current, err)
	}
	studyReport, err := a.PracticeReport(ctx, teacher, delivery, "STUDY")
	if err != nil || studyReport["completed"] != 0 {
		t.Fatal("self test replaced study completion", studyReport, err)
	}
	selfReport, err := a.PracticeReport(ctx, teacher, delivery, "SELF_TEST")
	if err != nil || selfReport["completed"] != 1 {
		t.Fatal("self test report missing", selfReport, err)
	}
	attempts, err = a.QuizAttempts(ctx, student)
	if err != nil || len(attempts) != 1 || attempts[0]["mode"] != "SELF_TEST" || attempts[0]["questions"] == nil {
		t.Fatal("submitted history missing", attempts, err)
	}
	in.Mode = "STUDY"
	in.RequestID = "study-require-all"
	run, err = a.StartPracticeRun(ctx, student, in)
	if err != nil {
		t.Fatal(err)
	}
	input.RunID = stringValue(run, "id")
	input.RequestID = in.RequestID
	feedback, err := a.CheckPracticeAnswer(ctx, student, input.RunID, check)
	if err != nil || feedback["correct"] != true {
		t.Fatal("study feedback missing", feedback, err)
	}
	if _, err = a.CheckPracticeAnswer(ctx, testUser(t, a, "student2"), input.RunID, check); err == nil {
		t.Fatal("foreign feedback allowed")
	}
	if _, err = a.SubmitQuiz(ctx, student, input); err == nil {
		t.Fatal("study accepted missing answers")
	}
}
