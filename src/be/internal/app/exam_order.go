package app

import (
	"context"
	"crypto/rand"
	"edupath/internal/domain"
	"encoding/json"
	"math/big"
	"regexp"
)

var positionalChoice = regexp.MustCompile(`(?i)(đáp án|phương án|cả|câu)\s+[A-Z](\b|\s)|(^|\s)[A-Z]\s+(và|hoặc)\s+[A-Z]($|\s|[.,;:!?])|tất cả.*trên|các.*trên.*đúng`)

func permute[T any](items []T) error {
	for i := len(items) - 1; i > 0; i-- {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(i+1)))
		if err != nil {
			return err
		}
		j := int(n.Int64())
		items[i], items[j] = items[j], items[i]
	}
	return nil
}
func shuffleExam(qs []domain.Question, questionOrder, choiceOrder bool) ([]domain.Question, error) {
	out := append([]domain.Question{}, qs...)
	if questionOrder {
		if err := permute(out); err != nil {
			return nil, err
		}
	}
	for i := range out {
		q := &out[i]
		q.Position = i
		if q.EffectiveKind() != domain.ChoiceQuestion && q.EffectiveKind() != domain.MatchingQuestion {
			continue
		}
		if !choiceOrder || !q.ShuffleSafe || q.GroupID != "" {
			continue
		}
		positional := positionalChoice.MatchString(q.Stem) || positionalChoice.MatchString(q.Explanation)
		for _, c := range q.Choices {
			if positionalChoice.MatchString(c) {
				positional = true
			}
		}
		if positional {
			continue
		}
		original := ""
		if q.EffectiveKind() == domain.ChoiceQuestion {
			original = q.Choices[q.Correct]
		}
		originalMatches := map[string]string{}
		for id, index := range q.CorrectMatches {
			originalMatches[id] = q.Choices[index]
		}
		originalCorrect := map[string]bool{}
		for _, index := range q.CorrectAnswers {
			originalCorrect[q.Choices[index]] = true
		}
		q.Choices = append([]string{}, q.Choices...)
		if err := permute(q.Choices); err != nil {
			return nil, err
		}
		for j, c := range q.Choices {
			if q.EffectiveKind() == domain.ChoiceQuestion && c == original {
				q.Correct = j
			}
		}
		if len(originalMatches) > 0 {
			q.CorrectMatches = map[string]int{}
			for id, text := range originalMatches {
				for j, c := range q.Choices {
					if c == text {
						q.CorrectMatches[id] = j
					}
				}
			}
		}
		if len(originalCorrect) > 0 {
			q.CorrectAnswers = []int{}
			for j, c := range q.Choices {
				if originalCorrect[c] {
					q.CorrectAnswers = append(q.CorrectAnswers, j)
				}
			}
			q.Correct = q.CorrectAnswers[0]
		}
	}
	return out, nil
}

// Stored once per participant. An INSERT race reads the winner, never a second order.
func (a *App) deliveredQuestions(ctx context.Context, db Queryer, session map[string]any, student string) ([]domain.Question, error) {
	canonical, err := questions(ctx, db, stringValue(session, "assessment_id"))
	if err != nil {
		return nil, err
	}
	flags, err := Rows(ctx, db, `SELECT shuffle_questions,shuffle_choices FROM classroom_tests WHERE session_id=$1`, session["id"])
	if err != nil {
		return nil, err
	}
	if len(flags) == 0 || (flags[0]["shuffle_questions"] != true && flags[0]["shuffle_choices"] != true) {
		return canonical, nil
	}
	stored, err := Rows(ctx, db, `SELECT questions FROM session_question_orders WHERE session_id=$1 AND student_id=$2`, session["id"], student)
	if err != nil {
		return nil, err
	}
	if len(stored) == 0 {
		out, e := shuffleExam(canonical, flags[0]["shuffle_questions"] == true, flags[0]["shuffle_choices"] == true)
		if e != nil {
			return nil, e
		}
		if _, err = db.Exec(ctx, `INSERT INTO session_question_orders(session_id,student_id,questions) VALUES($1,$2,$3) ON CONFLICT DO NOTHING`, session["id"], student, JSON(out)); err != nil {
			return nil, err
		}
		stored, err = Rows(ctx, db, `SELECT questions FROM session_question_orders WHERE session_id=$1 AND student_id=$2`, session["id"], student)
		if err != nil {
			return nil, err
		}
	}
	var out []domain.Question
	if len(stored) != 1 {
		return nil, InvalidState
	}
	if err = json.Unmarshal(JSON(stored[0]["questions"]), &out); err != nil {
		return nil, err
	}
	return out, nil
}

// Answer storage is canonical so existing scoring, mastery and teacher reports agree.
func translateChoice(from, to []domain.Question, id string, choice int) (int, error) {
	if choice < 0 {
		return 0, Forbidden
	}
	for _, q := range from {
		if q.ID == id {
			if choice >= len(q.Choices) {
				return 0, Forbidden
			}
			for _, target := range to {
				if target.ID == id {
					for i, c := range target.Choices {
						if c == q.Choices[choice] {
							return i, nil
						}
					}
				}
			}
		}
	}
	return 0, Forbidden
}
