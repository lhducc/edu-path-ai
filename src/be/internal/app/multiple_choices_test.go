package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"strings"
	"testing"
)

func TestMultipleChoicePracticeAndExamSnapshots(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	q := domain.Question{ID: "multi", UnitID: "unit", Stem: "Chọn các thiết bị nhập", Choices: []string{"Bàn phím", "Loa", "Chuột", "Máy in", "Micro"}, Correct: 0, CorrectAnswers: []int{0, 2, 4}, Weight: 3, Difficulty: "EASY", ShuffleSafe: true}
	d, err := a.SaveQuizDeck(ctx, teacher, QuizDeck{Title: "Multi choice fixture", Subject: "TIN6", Grade: 6, IntendedUse: "PRACTICE", Reviewed: true, Questions: []domain.Question{q}})
	if err != nil {
		t.Fatal(err)
	}
	if err = a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: d.ID, Type: "PRACTICE", ClassIDs: []string{"6A"}}); err != nil {
		t.Fatal(err)
	}
	deliveries, _ := a.QuizDeliveries(ctx, student)
	if strings.Contains(string(JSON(deliveries)), `"correctAnswers"`) || strings.Contains(string(JSON(deliveries)), `"correct"`) {
		t.Fatal("practice keys leaked before response")
	}
	delivery := stringValue(deliveries[0], "id")
	for i, values := range [][]int{{4, 0, 2}, {0, 2}, {0, 1, 2, 4}} {
		result, e := a.SubmitQuiz(ctx, student, QuizAttemptInput{DeliveryID: delivery, RequestID: strings.Repeat("x", 8) + string(rune('a'+i)), Selections: map[string][]int{q.ID: values}})
		if e != nil || (intValue(result, "score") == 1) != (i == 0) {
			t.Fatal(result, e)
		}
	}
	if _, err = a.SubmitQuiz(ctx, student, QuizAttemptInput{DeliveryID: delivery, RequestID: "duplicate-selection", Selections: map[string][]int{q.ID: {0, 0, 2}}}); err == nil {
		t.Fatal("duplicate selection accepted")
	}
	if _, err = a.SubmitQuiz(ctx, student, QuizAttemptInput{DeliveryID: delivery, RequestID: "mixed-selection", Answers: map[string]int{q.ID: 0}}); err == nil {
		t.Fatal("single selection answered multi question")
	}
	q.ID = "exam-multi"
	d, err = a.SaveQuizDeck(ctx, teacher, QuizDeck{Title: "Multi choice exam fixture", Subject: "TIN6", Grade: 6, IntendedUse: "TEST", Reviewed: true, Questions: []domain.Question{q}})
	if err != nil {
		t.Fatal(err)
	}
	in := testInput(d)
	in.Config.ShuffleChoices = true
	plan, err := a.CreateClassroomTest(ctx, teacher, in)
	if err != nil {
		t.Fatal(err)
	}
	room := roomFromPlan(t, plan)
	sid, pid := stringValue(room, "id"), stringValue(plan, "id")
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(room, "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	state, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	delivered, err := a.deliveredQuestions(ctx, a.DB, state, student.ID)
	if err != nil {
		t.Fatal(err)
	}
	question := delivered[0]
	for _, bad := range [][]int{{0, 0}, {5}, {-1}} {
		if err = a.SaveAnswer(ctx, student, sid, question.ID, AnswerInput{SelectedChoices: bad, Revision: 1}); err == nil {
			t.Fatal("invalid choice accepted", bad)
		}
	}
	if err = a.SaveAnswer(ctx, student, sid, question.ID, AnswerInput{SelectedChoices: question.CorrectAnswers, Revision: 2}); err != nil {
		t.Fatal(err)
	}
	restored, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	var answers []struct {
		Selected []int `json:"selected_choices"`
	}
	if err = json.Unmarshal(JSON(restored["answers"]), &answers); err != nil || len(answers) != 1 || !sameSelections(map[string][]int{"q": answers[0].Selected}, map[string][]int{"q": question.CorrectAnswers}) {
		t.Fatal("reload changed selected contents", answers, err)
	}
	if err = a.ClearAnswer(ctx, student, sid, question.ID, 3); err != nil {
		t.Fatal(err)
	}
	if err = a.SaveAnswer(ctx, student, sid, question.ID, AnswerInput{SelectedChoices: question.CorrectAnswers, Revision: 2}); err != nil {
		t.Fatal(err)
	}
	cleared, _ := a.Session(ctx, student, sid)
	if err = json.Unmarshal(JSON(cleared["answers"]), &answers); err != nil || len(answers) != 1 || len(answers[0].Selected) != 0 {
		t.Fatal("stale save restored choices", answers, err)
	}
	if err = a.SaveAnswer(ctx, student, sid, question.ID, AnswerInput{SelectedChoices: question.CorrectAnswers, Revision: 4}); err != nil {
		t.Fatal(err)
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "RELEASE"); err != nil {
		t.Fatal(err)
	}
	released, err := a.Session(ctx, student, sid)
	if err != nil || intValue(released, "score") != 3 || released["result"].(studentExamResult).Correct != 1 {
		t.Fatal(released, err)
	}
	for _, key := range []string{`"correctAnswers"`, `"correct"`, `"explanation"`} {
		if strings.Contains(string(JSON(released)), key) {
			t.Fatal("answer key leaked", key)
		}
	}
}
