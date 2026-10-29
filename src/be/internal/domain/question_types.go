package domain

import (
	"bytes"
	"encoding/json"
	"errors"
	"math"
	"strings"
	"unicode/utf8"

	"golang.org/x/text/unicode/norm"
)

type QuestionKind string

const (
	ChoiceQuestion      QuestionKind = "CHOICE"
	TrueFalseQuestion   QuestionKind = "TRUE_FALSE"
	ShortAnswerQuestion QuestionKind = "SHORT_ANSWER"
	MatchingQuestion    QuestionKind = "MATCHING"
	EssayQuestion       QuestionKind = "ESSAY"
)

type QuestionPart struct {
	ID   string `json:"id"`
	Text string `json:"text"`
}
type Statement struct {
	ID      string `json:"id"`
	Text    string `json:"text"`
	Correct bool   `json:"correct"`
}
type QuestionResponse struct {
	Statements map[string]bool `json:"statements,omitempty"`
	Matches    map[string]int  `json:"matches,omitempty"`
	Text       string          `json:"text,omitempty"`
}

func (r *QuestionResponse) UnmarshalJSON(data []byte) error {
	var fields map[string]json.RawMessage
	if err := json.Unmarshal(data, &fields); err != nil {
		return err
	}
	if fields == nil {
		return errors.New("Câu trả lời phải là một đối tượng hợp lệ.")
	}
	for key, raw := range fields {
		switch key {
		case "statements", "matches":
			var values map[string]json.RawMessage
			if err := json.Unmarshal(raw, &values); err != nil || values == nil {
				return errors.New("Các ý trả lời không hợp lệ.")
			}
			for _, v := range values {
				if bytes.Equal(bytes.TrimSpace(v), []byte("null")) {
					return errors.New("Mỗi ý cần một giá trị trả lời hợp lệ.")
				}
			}
		case "text":
			if bytes.Equal(bytes.TrimSpace(raw), []byte("null")) {
				return errors.New("Câu trả lời văn bản không hợp lệ.")
			}
		default:
			return errors.New("Câu trả lời có trường không được hỗ trợ.")
		}
	}
	type plain QuestionResponse
	var value plain
	if err := json.Unmarshal(data, &value); err != nil {
		return err
	}
	*r = QuestionResponse(value)
	return nil
}

type QuestionGrade struct {
	Earned   float64 `json:"earned"`
	Possible float64 `json:"possible"`
	Outcome  string  `json:"outcome"`
	Answered bool    `json:"answered"`
}

func (q Question) EffectiveKind() QuestionKind {
	if q.Kind == "" {
		return ChoiceQuestion
	}
	return q.Kind
}
func validPartID(id string) bool {
	if len(id) < 1 || len(id) > 64 {
		return false
	}
	for _, r := range id {
		if !(r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z' || r >= '0' && r <= '9' || r == '_' || r == '-') {
			return false
		}
	}
	return true
}
func validPartText(s string, max int) bool {
	return utf8.ValidString(s) && !strings.ContainsRune(s, 0) && strings.TrimSpace(s) != "" && utf8.RuneCountInString(s) <= max
}
func NormalizeShortAnswer(s string) string {
	return norm.NFC.String(strings.ToLower(strings.Join(strings.Fields(s), " ")))
}
func (q Question) validateStructured() error {
	bad := errors.New("Kiểm tra nội dung và đáp án theo đúng dạng câu hỏi.")
	if q.Correct != 0 || len(q.CorrectAnswers) > 0 || q.Multiple {
		return bad
	}
	switch q.EffectiveKind() {
	case TrueFalseQuestion:
		if len(q.Statements) < 2 || len(q.Statements) > 12 || len(q.Choices) > 0 || len(q.AcceptedAnswers) > 0 || len(q.Left) > 0 || len(q.CorrectMatches) > 0 || q.Rubric != "" {
			return bad
		}
		seen := map[string]bool{}
		for _, p := range q.Statements {
			if !validPartID(p.ID) || !validPartText(p.Text, 2000) || seen[p.ID] {
				return bad
			}
			seen[p.ID] = true
		}
	case ShortAnswerQuestion:
		if len(q.AcceptedAnswers) < 1 || len(q.AcceptedAnswers) > 20 || len(q.Choices) > 0 || len(q.Statements) > 0 || len(q.Left) > 0 || len(q.CorrectMatches) > 0 || q.Rubric != "" {
			return bad
		}
		seen := map[string]bool{}
		for _, s := range q.AcceptedAnswers {
			key := NormalizeShortAnswer(s)
			if !validPartText(s, 500) || seen[key] {
				return bad
			}
			seen[key] = true
		}
	case MatchingQuestion:
		if len(q.Left) < 2 || len(q.Left) > 26 || len(q.Choices) < len(q.Left) || len(q.Choices) > 26 || len(q.CorrectMatches) != len(q.Left) || len(q.Statements) > 0 || len(q.AcceptedAnswers) > 0 || q.Rubric != "" {
			return bad
		}
		seen, keys := map[string]bool{}, map[int]bool{}
		for _, p := range q.Left {
			key, ok := q.CorrectMatches[p.ID]
			if !validPartID(p.ID) || !validPartText(p.Text, 2000) || seen[p.ID] || !ok || key < 0 || key >= len(q.Choices) || keys[key] {
				return bad
			}
			seen[p.ID] = true
			keys[key] = true
		}
		seen = map[string]bool{}
		for _, s := range q.Choices {
			text := strings.TrimSpace(s)
			if !validPartText(s, 2000) || seen[text] {
				return bad
			}
			seen[text] = true
		}
	case EssayQuestion:
		if len(q.Choices) > 0 || len(q.Statements) > 0 || len(q.AcceptedAnswers) > 0 || len(q.Left) > 0 || len(q.CorrectMatches) > 0 || !utf8.ValidString(q.Rubric) || strings.ContainsRune(q.Rubric, 0) || utf8.RuneCountInString(q.Rubric) > 4000 {
			return bad
		}
	default:
		return errors.New("Dạng câu hỏi không được hỗ trợ.")
	}
	return nil
}
func (q Question) ValidateResponse(r *QuestionResponse) error {
	if r == nil {
		return nil
	}
	bad := errors.New("Câu trả lời không đúng dạng hoặc chứa ý/phương án không hợp lệ.")
	switch q.EffectiveKind() {
	case TrueFalseQuestion:
		if r.Text != "" || len(r.Matches) > 0 {
			return bad
		}
		known := map[string]bool{}
		for _, p := range q.Statements {
			known[p.ID] = true
		}
		for id := range r.Statements {
			if !known[id] {
				return bad
			}
		}
	case MatchingQuestion:
		if r.Text != "" || len(r.Statements) > 0 {
			return bad
		}
		known := map[string]bool{}
		for _, p := range q.Left {
			known[p.ID] = true
		}
		for id, v := range r.Matches {
			if !known[id] || v < 0 || v >= len(q.Choices) {
				return bad
			}
		}
	case ShortAnswerQuestion, EssayQuestion:
		max := 2000
		if q.EffectiveKind() == EssayQuestion {
			max = 10000
		}
		if len(r.Statements) > 0 || len(r.Matches) > 0 || !utf8.ValidString(r.Text) || strings.ContainsRune(r.Text, 0) || utf8.RuneCountInString(r.Text) > max {
			return bad
		}
	default:
		return bad
	}
	return nil
}
func (q Question) Evaluate(choice int, selected []int, hasChoice bool, response *QuestionResponse) QuestionGrade {
	g := QuestionGrade{Possible: q.Weight, Outcome: "UNANSWERED"}
	correct, total := 0, 1
	switch q.EffectiveKind() {
	case ChoiceQuestion:
		g.Answered = hasChoice || len(selected) > 0
		if q.Matches(choice, selected, hasChoice) {
			correct = 1
		}
	case TrueFalseQuestion:
		total = len(q.Statements)
		if response != nil {
			g.Answered = len(response.Statements) > 0
			for _, p := range q.Statements {
				if v, ok := response.Statements[p.ID]; ok && v == p.Correct {
					correct++
				}
			}
		}
	case MatchingQuestion:
		total = len(q.Left)
		if response != nil {
			g.Answered = len(response.Matches) > 0
			for _, p := range q.Left {
				if v, ok := response.Matches[p.ID]; ok && v == q.CorrectMatches[p.ID] {
					correct++
				}
			}
		}
	case ShortAnswerQuestion:
		if response != nil {
			key := NormalizeShortAnswer(response.Text)
			g.Answered = key != ""
			if g.Answered {
				for _, s := range q.AcceptedAnswers {
					if key == NormalizeShortAnswer(s) {
						correct = 1
						break
					}
				}
			}
		}
	case EssayQuestion:
		g.Outcome = "PENDING"
		g.Answered = response != nil && strings.TrimSpace(response.Text) != ""
		return g
	}
	if !g.Answered || total == 0 {
		return g
	}
	g.Earned = math.Round(q.Weight*float64(correct)/float64(total)*10000) / 10000
	switch {
	case correct == total:
		g.Outcome = "CORRECT"
	case correct > 0:
		g.Outcome = "PARTIAL"
	default:
		g.Outcome = "INCORRECT"
	}
	return g
}

func (q Question) ResponseComplete(r *QuestionResponse) bool {
	if r == nil {
		return false
	}
	switch q.EffectiveKind() {
	case TrueFalseQuestion:
		return len(r.Statements) == len(q.Statements)
	case MatchingQuestion:
		return len(r.Matches) == len(q.Left)
	case ShortAnswerQuestion:
		return NormalizeShortAnswer(r.Text) != ""
	default:
		return false
	}
}
func GradeResponses(qs []Question, answers map[string]int, selections map[string][]int, responses map[string]QuestionResponse) (earned, possible float64, pending int) {
	for _, q := range qs {
		choice, answered := answers[q.ID]
		var r *QuestionResponse
		if v, ok := responses[q.ID]; ok {
			r = &v
		}
		g := q.Evaluate(choice, selections[q.ID], answered, r)
		if g.Outcome == "PENDING" {
			pending++
			continue
		}
		earned += g.Earned
		possible += g.Possible
	}
	return math.Round(earned*10000) / 10000, math.Round(possible*10000) / 10000, pending
}
