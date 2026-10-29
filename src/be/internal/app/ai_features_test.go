package app

import (
	"context"
	"strings"
	"testing"
)

func TestLexicalKnowledgeAndConversationBoundaries(t *testing.T) {
	a := testApp(t)
	publishFixture(t, a)
	ctx := context.Background()
	a.Config.DeepSeekKey = "fixture"
	a.Config.GeminiKey = ""
	counter := &securityCountingEmbed{}
	a.Embed = counter
	g := &scopeCaptureGenerator{}
	a.AI = g
	student := testUser(t, a, "student")
	out, err := a.AskAssistant(ctx, student, AssistantInput{LessonID: "lesson", Message: "Bit là gì?"})
	if err != nil {
		t.Fatal(err)
	}
	if counter.calls.Load() != 0 || strings.Contains(g.input, "draft-chunk") || !strings.Contains(g.input, "published-chunk") {
		t.Fatal("lexical retrieval crossed boundary or called paid embedding")
	}
	conversation := stringValue(out, "conversationId")
	_, err = a.AskAssistant(ctx, student, AssistantInput{LessonID: "lesson", Message: "Mình chưa hiểu", ConversationID: conversation, Mode: "SOLUTION"})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(g.input, "Bit là gì?") || !strings.Contains(g.system, "MODE=SOLUTION") {
		t.Fatal("lost server history or mode")
	}
	before := g.input
	_, err = a.AskAssistant(ctx, student, AssistantInput{LessonID: "lesson", Message: "Cho đáp án", ConversationID: "another-conversation", Mode: "SOLUTION"})
	if err == nil || g.input != before {
		t.Fatal("solution bypassed guidance")
	}
	_, err = a.AskAssistant(ctx, student, AssistantInput{Message: "Giải câu này", DeliveryID: "foreign", QuestionID: "forged"})
	if err == nil || g.input != before {
		t.Fatal("forged question reached model")
	}
	_, err = a.DB.Exec(ctx, "UPDATE knowledge_versions SET active=false WHERE id='published'")
	if err != nil {
		t.Fatal(err)
	}
	_, err = a.AskAssistant(ctx, student, AssistantInput{LessonID: "lesson", Message: "Hỏi tiếp", ConversationID: conversation})
	if err == nil || g.input != before {
		t.Fatal("history bypassed archived source")
	}
}

func TestFeedbackNeverSharesUnreleasedOrForeignData(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	a.Config.DeepSeekKey = "fixture"
	g := &scopeCaptureGenerator{}
	a.AI = g
	student := testUser(t, a, "student")
	if _, err := a.Feedback(ctx, student, FeedbackInput{StudentID: "other"}); err == nil {
		t.Fatal("foreign profile accepted")
	}
	if _, err := a.Feedback(ctx, student, FeedbackInput{AttemptID: "forged"}); err == nil {
		t.Fatal("forged attempt accepted")
	}
	if _, err := a.Feedback(ctx, student, FeedbackInput{}); err == nil {
		t.Fatal("invented feedback without evidence")
	}
	if g.input != "" {
		t.Fatal("provider called for rejected feedback")
	}
}

func TestPracticeAssistantContextAndFeedbackCache(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	publishFixture(t, a)
	a.Config.DeepSeekKey = "fixture"
	a.Config.GeminiKey = ""
	g := &scopeCaptureGenerator{}
	a.AI = g
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, teacher, "PRACTICE")
	if err := a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{d.ID, []string{"6A"}, "PRACTICE"}); err != nil {
		t.Fatal(err)
	}
	ds, err := a.QuizDeliveries(ctx, student)
	if err != nil {
		t.Fatal(err)
	}
	delivery := stringValue(ds[0], "id")
	run, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: delivery, RequestID: "assistant-explanation", Mode: "STUDY"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.AskAssistant(ctx, student, AssistantInput{DeliveryID: delivery, QuestionID: d.Questions[0].ID, Message: "Hỏi trước khi xem giải thích"}); err == nil {
		t.Fatal("chat opened before explanation")
	}
	if _, err = a.PracticeExplanation(ctx, student, stringValue(run, "id"), d.Questions[0].ID); err != nil {
		t.Fatal(err)
	}
	if _, err = a.AskAssistant(ctx, student, AssistantInput{DeliveryID: delivery, QuestionID: d.Questions[0].ID, Message: "Gợi ý câu này"}); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(g.input, d.Questions[0].Stem) || strings.Contains(g.input, `"correct"`) {
		t.Fatal("question context missing or answer exposed in hint")
	}
	if _, err = a.AskAssistant(ctx, testUser(t, a, "student2"), AssistantInput{DeliveryID: delivery, QuestionID: d.Questions[0].ID, Message: "Gợi ý"}); err == nil {
		t.Fatal("foreign delivery accepted")
	}
	if err = a.AbandonPracticeRun(ctx, student, stringValue(run, "id")); err != nil {
		t.Fatal(err)
	}
	answers := map[string]int{}
	for _, q := range d.Questions {
		answers[q.ID] = q.Correct
	}
	result, err := a.SubmitQuiz(ctx, student, QuizAttemptInput{DeliveryID: delivery, RequestID: "ai-feedback-test", Answers: answers})
	if err != nil {
		t.Fatal(err)
	}
	feedback, err := a.Feedback(ctx, student, FeedbackInput{AttemptID: stringValue(result, "id")})
	if err != nil || feedback["text"] == "" {
		t.Fatal(feedback, err)
	}
	if strings.Contains(g.input, student.ID) || strings.Contains(g.input, student.Name) {
		t.Fatal("unnecessary student identifiers sent")
	}
	before := g.input
	g.input = "cache-sentinel"
	if _, err = a.Feedback(ctx, student, FeedbackInput{AttemptID: stringValue(result, "id")}); err != nil {
		t.Fatal(err)
	}
	if g.input != "cache-sentinel" {
		t.Fatal("unchanged evidence called model again", before)
	}
	if err = a.Comment(ctx, teacher, CommentInput{StudentID: student.ID, Body: "Teacher reviewed", Visibility: "TEACHER_ONLY", ArtifactID: stringValue(feedback, "artifactId")}); err == nil {
		t.Fatal("teacher reused another user's AI artifact")
	}
	teacherDraft, err := a.Feedback(ctx, teacher, FeedbackInput{StudentID: student.ID, AttemptID: stringValue(result, "id")})
	if err != nil {
		t.Fatal(err)
	}
	if err = a.Comment(ctx, teacher, CommentInput{StudentID: student.ID, Body: "Teacher reviewed", Visibility: "TEACHER_ONLY", ArtifactID: stringValue(teacherDraft, "artifactId")}); err != nil {
		t.Fatal(err)
	}
}
