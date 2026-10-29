package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"strings"
	"testing"
)

func mixedQuestions() []domain.Question {
	return []domain.Question{
		{Kind: domain.TrueFalseQuestion, UnitID: "unit", Stem: "Đánh giá các nhận định", Weight: 4, Difficulty: "EASY", Statements: []domain.Statement{{ID: "a", Text: "Bàn phím nhập dữ liệu", Correct: true}, {ID: "b", Text: "Màn hình nhập dữ liệu", Correct: false}}},
		{Kind: domain.MatchingQuestion, UnitID: "unit", Stem: "Ghép thiết bị với chức năng", Weight: 4, Difficulty: "EASY", ShuffleSafe: true, Left: []domain.QuestionPart{{ID: "keyboard", Text: "Bàn phím"}, {ID: "screen", Text: "Màn hình"}}, Choices: []string{"Nhập dữ liệu", "Xuất dữ liệu", "Lưu trữ"}, CorrectMatches: map[string]int{"keyboard": 0, "screen": 1}},
		{Kind: domain.ShortAnswerQuestion, UnitID: "unit", Stem: "Thiết bị nhập chữ", Weight: 2, Difficulty: "EASY", AcceptedAnswers: []string{"Bàn phím"}},
	}
}

func TestStructuredQuestionsPublicAndAIContext(t *testing.T) {
	for _, q := range mixedQuestions() {
		if err := q.Validate(); err != nil {
			t.Fatal(err)
		}
		raw := string(JSON(publicQuestion(q)))
		for _, key := range []string{"correct", "acceptedAnswers", "correctMatches", "rubric"} {
			if strings.Contains(raw, `"`+key+`"`) {
				t.Fatal("public key leaked", raw)
			}
		}
		ctx := questionAnswerContext(q)
		if _, ok := ctx["correctChoices"]; ok {
			t.Fatal("structured context invented choice key")
		}
		var restored domain.Question
		restored = q
		restored.Statements = nil
		restored.Left = nil
		restored.AcceptedAnswers = nil
		restored.CorrectMatches = nil
		if err := readQuestionContent(&restored, storedQuestionContent(q)); err != nil || string(JSON(restored)) != string(JSON(q)) {
			t.Fatal("content roundtrip", err)
		}
	}
	canonical := mixedQuestions()
	for i := range canonical {
		canonical[i].ID = string(rune('a' + i))
	}
	for i := 0; i < 30; i++ {
		delivered, err := shuffleExam(canonical, true, true)
		if err != nil {
			t.Fatal(err)
		}
		for _, q := range delivered {
			if q.EffectiveKind() != domain.MatchingQuestion {
				continue
			}
			r := domain.QuestionResponse{Matches: q.CorrectMatches}
			mapped, err := translateResponse(delivered, canonical, q.ID, r)
			if err != nil {
				t.Fatal(err)
			}
			if g := canonical[1].Evaluate(0, nil, false, &mapped); g.Earned != 4 {
				t.Fatal("matching shuffle changed key", mapped, g)
			}
		}
	}
}

func TestStructuredExamSaveClearShuffleGradeAndPrivacy(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	deck := classroomDeck(t, a, teacher, "TEST")
	deck.Questions = mixedQuestions()
	deck.ScoringMode = "POINTS_10"
	deck.Reviewed = true
	deck, err := a.SaveQuizDeck(ctx, teacher, deck)
	if err != nil {
		t.Fatal(err)
	}
	in := testInput(deck)
	in.Config.ShuffleChoices = true
	plan, err := a.CreateClassroomTest(ctx, teacher, in)
	if err != nil {
		t.Fatal(err)
	}
	room := roomFromPlan(t, plan)
	pid, sid := stringValue(plan, "id"), stringValue(room, "id")
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(room, "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	session, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	taking := string(JSON(session["questions"]))
	for _, key := range []string{"correct", "acceptedAnswers", "correctMatches", "rubric"} {
		if strings.Contains(taking, `"`+key+`"`) {
			t.Fatal("taking leaked key", taking)
		}
	}
	qs, err := a.deliveredQuestions(ctx, a.DB, session, student.ID)
	if err != nil {
		t.Fatal(err)
	}
	responses := map[string]domain.QuestionResponse{}
	for _, q := range qs {
		switch q.EffectiveKind() {
		case domain.TrueFalseQuestion:
			responses[q.ID] = domain.QuestionResponse{Statements: map[string]bool{"a": true, "b": true}}
		case domain.MatchingQuestion:
			responses[q.ID] = domain.QuestionResponse{Matches: map[string]int{"keyboard": q.CorrectMatches["keyboard"]}}
		case domain.ShortAnswerQuestion:
			responses[q.ID] = domain.QuestionResponse{Text: "  BÀN   PHÍM  "}
		}
	}
	for qid, r := range responses {
		if err = a.SaveAnswer(ctx, student, sid, qid, AnswerInput{Response: &r, Revision: 1}); err != nil {
			t.Fatal(err)
		}
	}
	qid := qs[0].ID
	r := responses[qid]
	if err = a.ClearAnswer(ctx, student, sid, qid, 2); err != nil {
		t.Fatal(err)
	}
	if err = a.SaveAnswer(ctx, student, sid, qid, AnswerInput{Response: &r, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	var cleared bool
	if err = a.DB.QueryRow(ctx, "SELECT response IS NULL FROM answers WHERE session_id=$1 AND student_id=$2 AND question_id=$3", sid, student.ID, qid).Scan(&cleared); err != nil || !cleared {
		t.Fatal("stale response restored clear", err)
	}
	if err = a.SaveAnswer(ctx, student, sid, qid, AnswerInput{Response: &r, Revision: 3}); err != nil {
		t.Fatal(err)
	}
	invalid := domain.QuestionResponse{Matches: map[string]int{"unknown": 0}}
	if err = a.SaveAnswer(ctx, student, sid, qs[1].ID, AnswerInput{Response: &invalid, Revision: 4}); err == nil {
		t.Fatal("unknown part accepted")
	}
	reloaded, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	var saved []struct {
		QuestionID string                  `json:"question_id"`
		Response   domain.QuestionResponse `json:"response"`
	}
	if err = json.Unmarshal(JSON(reloaded["answers"]), &saved); err != nil || len(saved) != 3 {
		t.Fatal("reload", err, saved)
	}
	for _, v := range saved {
		if !sameResponses(map[string]domain.QuestionResponse{v.QuestionID: v.Response}, map[string]domain.QuestionResponse{v.QuestionID: responses[v.QuestionID]}) {
			t.Fatal("reload changed response", v)
		}
	}
	for i := 0; i < 2; i++ {
		if err = a.Submit(ctx, student, sid); err != nil {
			t.Fatal(err)
		}
	}
	var score, max float64
	if err = a.DB.QueryRow(ctx, "SELECT score,max_score FROM participants WHERE session_id=$1 AND student_id=$2", sid, student.ID).Scan(&score, &max); err != nil || score != 6 || max != 10 {
		t.Fatal("partial points", score, max, err)
	}
	result, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	raw := string(JSON(result))
	for _, key := range []string{"correctMatches", "acceptedAnswers", "statements", "keyboard", "BÀN"} {
		if strings.Contains(raw, key) {
			t.Fatal("submitted result leaked detail", key, raw)
		}
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "ALLOW_REVIEW"); err != nil {
		t.Fatal(err)
	}
	result, err = a.Session(ctx, student, sid)
	if err != nil || !strings.Contains(string(JSON(result["review"])), "correctMatches") {
		t.Fatal("authorized review missing", err)
	}
}

func TestStructuredPracticePartialHistoryAndRetry(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	deck := classroomDeck(t, a, teacher, "PRACTICE")
	deck.Questions = mixedQuestions()
	deck.Reviewed = true
	deck, err := a.SaveQuizDeck(ctx, teacher, deck)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.DeliverQuiz(ctx, teacher, QuizDeliveryInput{DeckID: deck.ID, Type: "PRACTICE", ClassIDs: []string{"6A"}}); err != nil {
		t.Fatal(err)
	}
	deliveries, err := a.QuizDeliveries(ctx, teacher)
	if err != nil || len(deliveries) != 1 {
		t.Fatal(deliveries, err)
	}
	delivery := stringValue(deliveries[0], "id")
	run, err := a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: delivery, RequestID: "structured-study", Mode: "STUDY"})
	if err != nil {
		t.Fatal(err)
	}
	response := domain.QuestionResponse{Statements: map[string]bool{"a": true}}
	checked, err := a.CheckPracticeAnswer(ctx, student, stringValue(run, "id"), PracticeCheckInput{QuestionID: deck.Questions[0].ID, Response: &response})
	if err != nil || checked["partial"] != true || checked["correct"] != false || checked["earned"] != nil || checked["possible"] != nil {
		t.Fatal("partial feedback", checked, err)
	}
	input := QuizAttemptInput{DeliveryID: delivery, RequestID: "structured-study", RunID: stringValue(run, "id"), Responses: map[string]domain.QuestionResponse{deck.Questions[0].ID: response}}
	if _, err = a.SubmitQuiz(ctx, student, input); err == nil {
		t.Fatal("guided study accepted missing parts")
	}
	if err = a.AbandonPracticeRun(ctx, student, stringValue(run, "id")); err != nil {
		t.Fatal(err)
	}
	run, err = a.StartPracticeRun(ctx, student, PracticeRunInput{DeliveryID: delivery, RequestID: "structured-self", Mode: "SELF_TEST"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.CheckPracticeAnswer(ctx, student, stringValue(run, "id"), PracticeCheckInput{QuestionID: deck.Questions[0].ID, Response: &response}); err == nil {
		t.Fatal("self test feedback exposed")
	}
	input.RequestID = "structured-self"
	input.RunID = stringValue(run, "id")
	input.Responses[deck.Questions[2].ID] = domain.QuestionResponse{Text: "BÀN   PHÍM"}
	result, err := a.SubmitQuiz(ctx, student, input)
	if err != nil || intValue(result, "partialCount") != 1 || intValue(result, "score") != 1 {
		t.Fatal("self result", result, err)
	}
	if intValue(result, "correctCount") != 1 || intValue(result, "wrongCount") != 1 || intValue(result, "unansweredCount") != 1 {
		t.Fatal("practice counts", result)
	}
	again, err := a.SubmitQuiz(ctx, student, input)
	if err != nil || again["id"] != result["id"] {
		t.Fatal("retry duplicated", err)
	}
	input.Responses[deck.Questions[2].ID] = domain.QuestionResponse{Text: "ban phim"}
	if _, err = a.SubmitQuiz(ctx, student, input); err == nil {
		t.Fatal("retry changed response")
	}
	history, err := a.QuizAttempts(ctx, student)
	if err != nil || len(history) != 1 || intValue(history[0], "partialCount") != 1 {
		t.Fatal("history partial", history, err)
	}
	if !strings.Contains(string(JSON(history[0]["responses"])), "BÀN") {
		t.Fatal("history lost typed response")
	}
}
