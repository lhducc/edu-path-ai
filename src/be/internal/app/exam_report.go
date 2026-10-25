package app

import "edupath/internal/domain"

type studentExamQuestionResult struct {
	ID       string `json:"id"`
	Position int    `json:"position"`
	Stem     string `json:"stem"`
	Outcome  string `json:"outcome"`
}

type studentExamResult struct {
	Total      int                         `json:"total"`
	Correct    int                         `json:"correct_count"`
	Incorrect  int                         `json:"incorrect_count"`
	Unanswered int                         `json:"unanswered_count"`
	Questions  []studentExamQuestionResult `json:"questions"`
}

// Both questions and choices are in the student's delivered order, not the source order.
func examResult(questions []domain.Question, answers map[string]int) studentExamResult {
	result := studentExamResult{Total: len(questions), Questions: []studentExamQuestionResult{}}
	for i, q := range questions {
		outcome := "UNANSWERED"
		if choice, answered := answers[q.ID]; !answered {
			result.Unanswered++
		} else if choice == q.Correct {
			outcome = "CORRECT"
			result.Correct++
		} else {
			outcome = "INCORRECT"
			result.Incorrect++
		}
		result.Questions = append(result.Questions, studentExamQuestionResult{ID: q.ID, Position: i, Stem: q.Stem, Outcome: outcome})
	}
	return result
}
