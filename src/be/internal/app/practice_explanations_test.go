package app

import (
	"context"
	"errors"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

type explanationGenerator struct {
	calls   atomic.Int32
	started chan struct{}
	release chan struct{}
	input   string
	fail    bool
}

func (g *explanationGenerator) Generate(ctx context.Context, _ string, input string, _ int) (string, Usage, error) {
	g.calls.Add(1)
	g.input = input
	if g.started != nil {
		select {
		case g.started <- struct{}{}:
		default:
		}
	}
	if g.release != nil {
		select {
		case <-g.release:
		case <-ctx.Done():
			return "", Usage{}, ctx.Err()
		}
	}
	if g.fail {
		return "", Usage{}, errors.New("fixture failure")
	}
	return "Giải thích thử từ câu hỏi và tập đáp án đã duyệt.", Usage{100, 30}, nil
}

func TestPracticeExplanationTeacherPriorityAndChatGate(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, teacher, "PRACTICE")
	d.Questions = d.Questions[:1]
	d.Questions[0].Explanation = "Lời giải do giáo viên chuẩn bị."
	d.Questions[0].ExplanationOrigin = "AI_ASSISTED"
	d, err := a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: d.ID, Type: "PRACTICE", ClassIDs: []string{"6A"}}); err != nil {
		t.Fatal(err)
	}
	deliveries, _ := a.QuizDeliveries(ctx, student)
	delivery := stringValue(deliveries[0], "id")
	run, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: delivery, RequestID: "teacher-explanation", Mode: "STUDY"})
	if err != nil {
		t.Fatal(err)
	}
	in := AssistantInput{DeliveryID: delivery, QuestionID: d.Questions[0].ID}
	if _, err = a.assistantQuestion(ctx, student, in); err == nil {
		t.Fatal("chat allowed without reading explanation")
	}
	result, err := a.PracticeExplanation(ctx, student, stringValue(run, "id"), in.QuestionID)
	if err != nil || result["text"] != d.Questions[0].Explanation || result["source"] != "TEACHER_REVIEWED_AI" {
		t.Fatal(result, err)
	}
	var count int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM ai_calls").Scan(&count); err != nil || count != 0 {
		t.Fatal("teacher text called model", count, err)
	}
	activity, err := a.assistantQuestion(ctx, student, in)
	if err != nil || activity["openedExplanation"] != result["text"] {
		t.Fatal("follow-up lost opened explanation", activity, err)
	}
	if _, err = a.PracticeExplanation(ctx, testUser(t, a, "student2"), stringValue(run, "id"), in.QuestionID); err == nil {
		t.Fatal("foreign student read explanation")
	}
	if _, err = a.PracticeExplanation(ctx, student, stringValue(run, "id"), "foreign-question"); err == nil {
		t.Fatal("foreign question read")
	}
	if err = a.AbandonPracticeRun(ctx, student, stringValue(run, "id")); err != nil {
		t.Fatal(err)
	}
	self, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: delivery, RequestID: "explain-self-test", Mode: "SELF_TEST"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.PracticeExplanation(ctx, student, stringValue(self, "id"), in.QuestionID); err == nil {
		t.Fatal("self test opened teacher key")
	}
}

func TestPracticeExplanationCacheConcurrentReuseAndInvalidation(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	a.Config.DeepSeekKey = "fixture"
	g := &explanationGenerator{started: make(chan struct{}, 1), release: make(chan struct{})}
	a.AI = g
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	if _, err := a.DB.Exec(ctx, `UPDATE enrollments SET class_id='6A' WHERE student_id='student2'`); err != nil {
		t.Fatal(err)
	}
	second := testUser(t, a, "student2")
	d := classroomDeck(t, a, teacher, "PRACTICE")
	d.Questions = d.Questions[:1]
	q := &d.Questions[0]
	q.Explanation = ""
	q.Correct = 0
	q.CorrectAnswers = []int{0, 2}
	d, err := a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: d.ID, Type: "PRACTICE", ClassIDs: []string{"6A"}}); err != nil {
		t.Fatal(err)
	}
	deliveries, _ := a.QuizDeliveries(ctx, student)
	delivery := stringValue(deliveries[0], "id")
	first, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: delivery, RequestID: "first-explanation", Mode: "STUDY"})
	if err != nil {
		t.Fatal(err)
	}
	other, err := a.StartPracticeRun(ctx, second, PracticeRunInput{DeliveryID: delivery, RequestID: "other-explanation", Mode: "STUDY"})
	if err != nil {
		t.Fatal(err)
	}
	done := make(chan error, 1)
	go func() {
		_, e := a.PracticeExplanation(ctx, student, stringValue(first, "id"), d.Questions[0].ID)
		done <- e
	}()
	select {
	case <-g.started:
	case <-time.After(5 * time.Second):
		t.Fatal("generation never started")
	}
	if _, err = a.PracticeExplanation(ctx, second, stringValue(other, "id"), d.Questions[0].ID); err == nil {
		t.Fatal("parallel generation not deduplicated")
	}
	close(g.release)
	if err = <-done; err != nil {
		t.Fatal(err)
	}
	result, err := a.PracticeExplanation(ctx, second, stringValue(other, "id"), d.Questions[0].ID)
	if err != nil || result["cached"] != true || g.calls.Load() != 1 {
		t.Fatal("shared cache missed", result, g.calls.Load(), err)
	}
	if !strings.Contains(g.input, `"correctChoices":[0,2]`) || strings.Contains(g.input, student.Name) || strings.Contains(g.input, `"studentId"`) || strings.Contains(g.input, `"selectedChoices"`) {
		t.Fatal("shared explanation includes private context or loses key", g.input)
	}
	a.Config.DeepSeekModel = "changed-fixture-model"
	if _, err = a.PracticeExplanation(ctx, student, stringValue(first, "id"), d.Questions[0].ID); err != nil || g.calls.Load() != 2 {
		t.Fatal("model change reused stale cache", err)
	}
	if err = a.AbandonPracticeRun(ctx, student, stringValue(first, "id")); err != nil {
		t.Fatal(err)
	}
	d.Questions[0].ID = ID()
	d, err = a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: d.ID, Type: "PRACTICE", ClassIDs: []string{"6A"}}); err != nil {
		t.Fatal(err)
	}
	deliveries, err = a.QuizDeliveries(ctx, student)
	if err != nil {
		t.Fatal(err)
	}
	newRun, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: stringValue(deliveries[len(deliveries)-1], "id"), RequestID: "changed-question-version", Mode: "STUDY"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.PracticeExplanation(ctx, student, stringValue(newRun, "id"), d.Questions[0].ID); err != nil || g.calls.Load() != 3 {
		t.Fatal("new question version reused stale cache", err)
	}
}

func TestPracticeExplanationFailureIsNotCachedAndTeacherDraftIsSeparate(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	a.Config.DeepSeekKey = "fixture"
	g := &explanationGenerator{fail: true}
	a.AI = g
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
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
	run, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: stringValue(deliveries[0], "id"), RequestID: "failed-explanation", Mode: "STUDY"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.PracticeExplanation(ctx, student, stringValue(run, "id"), d.Questions[0].ID); err == nil {
		t.Fatal("provider failure accepted")
	}
	var count int
	if err = a.DB.QueryRow(ctx, `SELECT count(*) FROM practice_explanation_cache WHERE state='READY'`).Scan(&count); err != nil || count != 0 {
		t.Fatal("cached error", err)
	}
	g.fail = false
	if _, err = a.PracticeExplanation(ctx, student, stringValue(run, "id"), d.Questions[0].ID); err != nil || g.calls.Load() != 2 {
		t.Fatal("explicit retry failed", err)
	}
	if _, err = a.DraftQuestionExplanation(ctx, student, d.Questions[0]); err == nil {
		t.Fatal("student generated teacher draft")
	}
	bad := d.Questions[0]
	bad.UnitID = "foreign-unit"
	if _, err = a.DraftQuestionExplanation(ctx, teacher, bad); err == nil {
		t.Fatal("foreign teacher unit accepted")
	}
	draft, err := a.DraftQuestionExplanation(ctx, teacher, d.Questions[0])
	if err != nil || draft["draft"] != true {
		t.Fatal(draft, err)
	}
	decks, err := a.QuizDecks(ctx, teacher)
	if err != nil || decks[0].Questions[0].Explanation != "" {
		t.Fatal("AI draft overwrote saved question", err)
	}

}
