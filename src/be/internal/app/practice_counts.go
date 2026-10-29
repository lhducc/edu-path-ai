package app

import (
	"edupath/internal/domain"
	"encoding/json"
)

// Practice counts whole questions; partial responses are incorrect, never fractional points.
func practiceResponseCounts(questions []domain.Question, answers map[string]int, selections map[string][]int, responses map[string]domain.QuestionResponse) (correct, wrong, unanswered int) {
	for _, q := range questions {
		choice, present := answers[q.ID]
		var response *domain.QuestionResponse
		if value, ok := responses[q.ID]; ok {
			response = &value
		}
		outcome := q.Evaluate(choice, selections[q.ID], present, response)
		if outcome.Outcome == "CORRECT" {
			correct++
		} else if !outcome.Answered {
			unanswered++
		} else {
			wrong++
		}
	}
	return
}

func addPracticeCounts(row map[string]any) error {
	var questions []domain.Question
	var answers map[string]int
	var selections map[string][]int
	var responses map[string]domain.QuestionResponse
	for _, field := range []struct {
		key    string
		target any
	}{{"questions", &questions}, {"answers", &answers}, {"selections", &selections}, {"responses", &responses}} {
		if err := json.Unmarshal(JSON(row[field.key]), field.target); err != nil {
			return err
		}
	}
	correct, wrong, unanswered := practiceResponseCounts(questions, answers, selections, responses)
	row["correctCount"], row["wrongCount"], row["unansweredCount"] = correct, wrong, unanswered
	return nil
}
