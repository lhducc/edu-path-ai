package domain

import (
	"encoding/json"
	"strings"
	"testing"
)

func typedQuestion(kind QuestionKind) Question {
	return Question{Kind: kind, ID: "q", UnitID: "unit", Stem: "Câu hỏi nhiều dạng", Weight: 2, Difficulty: "EASY"}
}
func TestResponseJSONRejectsNullAnswersAndUnknownFields(t *testing.T) {
	for _, raw := range []string{`null`, `{"statements":{"a":null}}`, `{"matches":{"a":null}}`, `{"text":null}`, `{"statements":null}`, `{"matches":{"a":1.5}}`, `{"statements":{"a":"false"}}`, `{"unknown":0}`} {
		var response QuestionResponse
		if json.Unmarshal([]byte(raw), &response) == nil {
			t.Fatal("accepted invalid response", raw)
		}
	}
	var response QuestionResponse
	if err := json.Unmarshal([]byte(`{"statements":{"a":false}}`), &response); err != nil || response.Statements["a"] {
		t.Fatal("false answer lost", err)
	}
	if len(response.Statements) != 1 {
		t.Fatal("false became unanswered")
	}
}
func TestTrueFalsePartialCreditAndFalseIsAnswered(t *testing.T) {
	q := typedQuestion(TrueFalseQuestion)
	q.Statements = []Statement{{ID: "a", Text: "Ý thứ nhất", Correct: true}, {ID: "b", Text: "Ý thứ hai", Correct: false}}
	if err := q.Validate(); err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		r        QuestionResponse
		earned   float64
		outcome  string
		answered bool
	}{
		{QuestionResponse{}, 0, "UNANSWERED", false},
		{QuestionResponse{Statements: map[string]bool{"b": false}}, 1, "PARTIAL", true},
		{QuestionResponse{Statements: map[string]bool{"a": false, "b": true}}, 0, "INCORRECT", true},
		{QuestionResponse{Statements: map[string]bool{"a": true, "b": false}}, 2, "CORRECT", true},
	} {
		if err := q.ValidateResponse(&tc.r); err != nil {
			t.Fatal(err)
		}
		g := q.Evaluate(0, nil, false, &tc.r)
		if g.Earned != tc.earned || g.Outcome != tc.outcome || g.Answered != tc.answered {
			t.Fatal(g, tc)
		}
	}
	for _, r := range []QuestionResponse{{Statements: map[string]bool{"unknown": false}}, {Text: "wrong type"}, {Matches: map[string]int{"a": 0}}} {
		if q.ValidateResponse(&r) == nil {
			t.Fatal("bad TF response", r)
		}
	}
}
func TestShortAnswersNormalizeCaseWhitespaceAndUnicodeButKeepAccents(t *testing.T) {
	q := typedQuestion(ShortAnswerQuestion)
	q.AcceptedAnswers = []string{"Bàn phím", "keyboard"}
	if err := q.Validate(); err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		text    string
		outcome string
	}{{" BÀN  \n PHÍM ", "CORRECT"}, {"Ba\u0300n phi\u0301m", "CORRECT"}, {"KEYBOARD", "CORRECT"}, {"Ban phim", "INCORRECT"}, {"Bàn phím!", "INCORRECT"}, {" \n ", "UNANSWERED"}} {
		g := q.Evaluate(0, nil, false, &QuestionResponse{Text: tc.text})
		if g.Outcome != tc.outcome {
			t.Fatal(tc, g)
		}
	}
	q.AcceptedAnswers = append(q.AcceptedAnswers, "  BÀN   PHÍM ")
	if q.Validate() == nil {
		t.Fatal("duplicate normalized key")
	}
	for _, r := range []QuestionResponse{{Text: strings.Repeat("đ", 2001)}, {Text: "a\x00b"}, {Statements: map[string]bool{"a": false}}} {
		if q.ValidateResponse(&r) == nil {
			t.Fatal("bad short response")
		}
	}
}
func TestMatchingCreditsEachCorrectPairAndValidatesAuthorAndStudentKeys(t *testing.T) {
	q := typedQuestion(MatchingQuestion)
	q.Weight = 3
	q.Left = []QuestionPart{{ID: "input", Text: "Bàn phím"}, {ID: "output", Text: "Màn hình"}}
	q.Choices = []string{"Xuất dữ liệu", "Lưu trữ", "Nhập dữ liệu"}
	q.CorrectMatches = map[string]int{"input": 2, "output": 0}
	if err := q.Validate(); err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		matches map[string]int
		earned  float64
		outcome string
	}{{nil, 0, "UNANSWERED"}, {map[string]int{"input": 2}, 1.5, "PARTIAL"}, {map[string]int{"input": 2, "output": 2}, 1.5, "PARTIAL"}, {map[string]int{"input": 2, "output": 0}, 3, "CORRECT"}} {
		r := QuestionResponse{Matches: tc.matches}
		if err := q.ValidateResponse(&r); err != nil {
			t.Fatal(err)
		}
		g := q.Evaluate(0, nil, false, &r)
		if g.Earned != tc.earned || g.Outcome != tc.outcome {
			t.Fatal(tc, g)
		}
	}
	for _, r := range []QuestionResponse{{Matches: map[string]int{"unknown": 0}}, {Matches: map[string]int{"input": 3}}, {Matches: map[string]int{"input": -1}}, {Text: "wrong type"}} {
		if q.ValidateResponse(&r) == nil {
			t.Fatal("bad matching response")
		}
	}
	q.CorrectMatches["output"] = 2
	if q.Validate() == nil {
		t.Fatal("duplicate author matching key")
	}
}
func TestMixedKindsCannotUseChoiceFieldsAndEssayWaitsForTeacherGrading(t *testing.T) {
	q := typedQuestion(TrueFalseQuestion)
	q.Statements = []Statement{{ID: "a", Text: "Một ý"}, {ID: "b", Text: "Ý khác"}}
	q.CorrectAnswers = []int{0, 1}
	if q.Validate() == nil {
		t.Fatal("mixed answer formats accepted")
	}
	q = typedQuestion(EssayQuestion)
	if err := q.Validate(); err != nil {
		t.Fatal("manual essay should allow an optional rubric", err)
	}
	g := q.Evaluate(0, nil, false, &QuestionResponse{})
	if g.Outcome != "PENDING" || g.Answered {
		t.Fatal("blank essay treated as automatic zero", g)
	}
}
