package app

import (
	"edupath/internal/domain"
	"testing"
)

func TestPracticeCountsIgnoreWeightsAndSeparateUnanswered(t *testing.T) {
	qs := mixedQuestions()
	for i := range qs {
		qs[i].ID = string(rune('a' + i))
		qs[i].Weight = float64(i+1) * 9
	}
	response := map[string]domain.QuestionResponse{
		"a": {Statements: map[string]bool{"a": true, "b": true}},
		"c": {Text: "BÀN PHÍM"},
	}
	correct, wrong, unanswered := practiceResponseCounts(qs, nil, nil, response)
	if correct != 1 || wrong != 1 || unanswered != 1 {
		t.Fatalf("got %d/%d/%d", correct, wrong, unanswered)
	}
	response["a"] = domain.QuestionResponse{Statements: map[string]bool{"a": false, "b": false}}
	_, wrong, _ = practiceResponseCounts(qs, nil, nil, response)
	if wrong != 1 {
		t.Fatal("false is an answer, not a blank")
	}
	row := map[string]any{"questions": qs, "responses": response}
	if err := addPracticeCounts(row); err != nil || row["correctCount"] != 1 || row["wrongCount"] != 1 || row["unansweredCount"] != 1 {
		t.Fatal(row, err)
	}
}
