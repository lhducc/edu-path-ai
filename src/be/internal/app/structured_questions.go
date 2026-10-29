package app

import (
	"edupath/internal/domain"
	"encoding/json"
)

type questionContent struct {
	Statements       []domain.Statement    `json:"statements,omitempty"`
	AcceptedAnswers  []string              `json:"acceptedAnswers,omitempty"`
	Left             []domain.QuestionPart `json:"left,omitempty"`
	CorrectMatches   map[string]int        `json:"correctMatches,omitempty"`
	Rubric           string                `json:"rubric,omitempty"`
	SourceQuestionID string                `json:"sourceQuestionId,omitempty"`
}

func storedQuestionContent(q domain.Question) []byte {
	return JSON(questionContent{q.Statements, q.AcceptedAnswers, q.Left, q.CorrectMatches, q.Rubric, q.SourceQuestionID})
}
func readQuestionContent(q *domain.Question, raw []byte) error {
	var c questionContent
	if err := json.Unmarshal(raw, &c); err != nil {
		return err
	}
	q.Statements, q.AcceptedAnswers, q.Left, q.CorrectMatches, q.Rubric = c.Statements, c.AcceptedAnswers, c.Left, c.CorrectMatches, c.Rubric
	q.SourceQuestionID = c.SourceQuestionID
	return nil
}
func questionChoices(q domain.Question) []string {
	if q.Choices == nil {
		return []string{}
	}
	return q.Choices
}

// Only approved answer data belongs in the model context, never the whole stored question.
func questionAnswerContext(q domain.Question) map[string]any {
	out := map[string]any{"kind": q.EffectiveKind(), "stem": q.Stem, "choices": questionChoices(q)}
	switch q.EffectiveKind() {
	case domain.ChoiceQuestion:
		keys := q.CorrectAnswers
		if len(keys) == 0 {
			keys = []int{q.Correct}
		}
		out["correctChoices"] = keys
	case domain.TrueFalseQuestion:
		out["statements"] = q.Statements
	case domain.ShortAnswerQuestion:
		out["acceptedAnswers"] = q.AcceptedAnswers
	case domain.MatchingQuestion:
		out["left"], out["correctMatches"] = q.Left, q.CorrectMatches
	case domain.EssayQuestion:
		out["rubric"] = q.Rubric
	}
	return out
}

// An explicit allowlist is shared by every student-facing taking endpoint.
func publicQuestion(q domain.Question) map[string]any {
	out := map[string]any{"id": q.ID, "stem": q.Stem, "kind": q.EffectiveKind(), "choices": questionChoices(q), "unitId": q.UnitID, "position": q.Position, "multiple": q.EffectiveKind() == domain.ChoiceQuestion && len(q.CorrectAnswers) > 0}
	if q.EffectiveKind() == domain.TrueFalseQuestion {
		parts := []domain.QuestionPart{}
		for _, p := range q.Statements {
			parts = append(parts, domain.QuestionPart{ID: p.ID, Text: p.Text})
		}
		out["statements"] = parts
	}
	if q.EffectiveKind() == domain.MatchingQuestion {
		out["left"] = q.Left
	}
	return out
}
func nonNilResponses(responses map[string]domain.QuestionResponse) map[string]domain.QuestionResponse {
	if responses == nil {
		return map[string]domain.QuestionResponse{}
	}
	return responses
}
func sameResponses(a, b map[string]domain.QuestionResponse) bool {
	return string(JSON(nonNilResponses(a))) == string(JSON(nonNilResponses(b)))
}
func translateResponse(from, to []domain.Question, id string, r domain.QuestionResponse) (domain.QuestionResponse, error) {
	if len(r.Matches) > 0 {
		matches := map[string]int{}
		for key, v := range r.Matches {
			translated, err := translateChoice(from, to, id, v)
			if err != nil {
				return r, err
			}
			matches[key] = translated
		}
		r.Matches = matches
	}
	return r, nil
}
