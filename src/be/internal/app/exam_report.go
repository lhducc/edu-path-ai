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
	Partial    int                         `json:"partial_count,omitempty"`
	Pending    int                         `json:"pending_count,omitempty"`
	Questions  []studentExamQuestionResult `json:"questions"`
}

// Both questions and choices are in the student's delivered order, not the source order.
func examResult(questions []domain.Question, answers map[string]int) studentExamResult {
	return examResultSelections(questions, answers, nil)
}

func examResultSelections(questions []domain.Question, answers map[string]int, selections map[string][]int) studentExamResult {
	return examResultResponses(questions, answers, selections, nil)
}
func examResultResponses(questions []domain.Question, answers map[string]int, selections map[string][]int, responses map[string]domain.QuestionResponse) studentExamResult {
	return examResultGraded(questions, answers, selections, responses, nil)
}
func examResultGraded(questions []domain.Question, answers map[string]int, selections map[string][]int, responses map[string]domain.QuestionResponse, essayScores map[string]float64) studentExamResult {
	result := studentExamResult{Total: len(questions), Questions: []studentExamQuestionResult{}}
	for i, q := range questions {
		choice, answered := answers[q.ID]
		var response *domain.QuestionResponse
		if r, ok := responses[q.ID]; ok {
			response = &r
		}
		g := q.Evaluate(choice, selections[q.ID], answered, response)
		outcome := g.Outcome
		if q.EffectiveKind() == domain.EssayQuestion {
			if score, ok := essayScores[q.ID]; ok {
				switch {
				case score == q.Weight:
					outcome = "CORRECT"
				case score > 0:
					outcome = "PARTIAL"
				case !g.Answered:
					outcome = "UNANSWERED"
				default:
					outcome = "INCORRECT"
				}
			}
		}
		switch outcome {
		case "PENDING":
			result.Pending++
		case "UNANSWERED":
			result.Unanswered++
		case "CORRECT":
			result.Correct++
		case "PARTIAL":
			result.Partial++
		case "INCORRECT":
			result.Incorrect++
		}
		result.Questions = append(result.Questions, studentExamQuestionResult{ID: q.ID, Position: i, Stem: q.Stem, Outcome: outcome})
	}
	return result
}
