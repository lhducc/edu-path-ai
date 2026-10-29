package app

import (
	"edupath/internal/domain"
	"sort"
)

func nonNilChoices(values []int) []int {
	if values == nil {
		return []int{}
	}
	return values
}

func validSelection(values []int, count int) bool {
	if len(values) == 0 || len(values) > count {
		return false
	}
	seen := map[int]bool{}
	for _, v := range values {
		if v < 0 || v >= count || seen[v] {
			return false
		}
		seen[v] = true
	}
	return true
}

func translateSelections(from, to []domain.Question, id string, values []int) ([]int, error) {
	out := make([]int, len(values))
	for i, v := range values {
		choice, err := translateChoice(from, to, id, v)
		if err != nil {
			return nil, err
		}
		out[i] = choice
	}
	sort.Ints(out)
	return out, nil
}

func validateQuizAnswers(qs []domain.Question, answers map[string]int, selections map[string][]int, allowMissing ...bool) error {
	missing := len(allowMissing) > 0 && allowMissing[0]
	return validateQuizResponses(qs, answers, selections, nil, missing)
}
func validateQuizResponses(qs []domain.Question, answers map[string]int, selections map[string][]int, responses map[string]domain.QuestionResponse, missing bool) error {
	known := map[string]bool{}
	for _, q := range qs {
		known[q.ID] = true
	}
	for id := range answers {
		if !known[id] {
			return Fail(400, "VALIDATION", "Câu hỏi không thuộc bài ôn.")
		}
	}
	for id := range selections {
		if !known[id] {
			return Fail(400, "VALIDATION", "Câu hỏi không thuộc bài ôn.")
		}
	}
	for id := range responses {
		if !known[id] {
			return Fail(400, "VALIDATION", "Câu hỏi không thuộc bài ôn.")
		}
	}
	for _, q := range qs {
		choice, single := answers[q.ID]
		values, multiple := selections[q.ID]
		r, structured := responses[q.ID]
		if q.EffectiveKind() != domain.ChoiceQuestion {
			if single || multiple || q.EffectiveKind() == domain.EssayQuestion {
				return Fail(400, "VALIDATION", "Dạng trả lời không phù hợp với bài ôn.")
			}
			if !structured && missing {
				continue
			}
			if err := q.ValidateResponse(&r); err != nil {
				return Fail(400, "VALIDATION", err.Error())
			}
			if !missing && !q.ResponseComplete(&r) {
				return Fail(400, "VALIDATION", "Trả lời đủ các ý/cặp và câu trước khi nộp.")
			}
			continue
		}
		if structured {
			return Fail(400, "VALIDATION", "Câu trắc nghiệm cần lựa chọn đáp án.")
		}
		if missing && !single && !multiple {
			continue
		}
		if len(q.CorrectAnswers) > 0 {
			if single || !multiple || !validSelection(values, len(q.Choices)) {
				return Fail(400, "VALIDATION", "Chọn các đáp án hợp lệ cho câu nhiều đáp án.")
			}
		} else if multiple || !single || choice < 0 || choice >= len(q.Choices) {
			return Fail(400, "VALIDATION", "Đáp án không hợp lệ.")
		}
	}
	return nil
}

func sameSelections(a, b map[string][]int) bool {
	if len(a) != len(b) {
		return false
	}
	for id, values := range a {
		other, ok := b[id]
		if !ok || len(values) != len(other) {
			return false
		}
		x, y := append([]int{}, values...), append([]int{}, other...)
		sort.Ints(x)
		sort.Ints(y)
		for i := range x {
			if x[i] != y[i] {
				return false
			}
		}
	}
	return true
}
