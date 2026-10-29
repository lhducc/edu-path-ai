package domain

import (
	"errors"
	"math"
	"strings"
	"time"
)

type Assignment struct {
	Role    string `json:"role"`
	Subject string `json:"subject"`
	ClassID string `json:"classId"`
	Grade   int    `json:"grade"`
}
type User struct {
	ActiveSubject      string       `json:"-"`
	ActiveGrade        int          `json:"-"`
	ID                 string       `json:"id"`
	SchoolID           string       `json:"schoolId"`
	Name               string       `json:"name"`
	Username           string       `json:"username"`
	Assignments        []Assignment `json:"assignments"`
	TokenVersion       int          `json:"-"`
	MustChangePassword bool         `json:"mustChangePassword"`
}

func (u User) SubjectCode() string {
	if u.ActiveSubject != "" {
		return u.ActiveSubject
	}
	for _, a := range u.Assignments {
		if a.Subject != "" {
			return a.Subject
		}
	}
	return ""
}
func (u User) GradeLevel() int {
	if u.ActiveGrade != 0 {
		return u.ActiveGrade
	}
	return 6
}
func (u User) CanCourse(role, class string) bool {
	if u.SubjectCode() == "" {
		return false
	}
	for _, a := range u.Assignments {
		grade := a.Grade
		if grade == 0 {
			grade = 6
		}
		if a.Role == role && a.Subject == u.SubjectCode() && (class == "" || a.ClassID == class) && grade == u.GradeLevel() {
			return true
		}
	}
	return false
}

func (u User) Can(role, subject, class string) bool {
	for _, a := range u.Assignments {
		if a.Role == role && (role != "SUBJECT_HEAD" || a.Grade == 0 || a.Grade == u.GradeLevel()) && (subject == "" || a.Subject == subject) && (class == "" || a.ClassID == class) {
			return true
		}
	}
	return false
}

type Question struct {
	Kind              QuestionKind   `json:"kind,omitempty"`
	Statements        []Statement    `json:"statements,omitempty"`
	AcceptedAnswers   []string       `json:"acceptedAnswers,omitempty"`
	Left              []QuestionPart `json:"left,omitempty"`
	CorrectMatches    map[string]int `json:"correctMatches,omitempty"`
	Rubric            string         `json:"rubric,omitempty"`
	ShuffleSafe       bool           `json:"shuffleSafe,omitempty"`
	GroupID           string         `json:"groupId,omitempty"`
	BankVersionID     string         `json:"bankVersionId,omitempty"`
	SourceQuestionID  string         `json:"sourceQuestionId,omitempty"`
	Origin            string         `json:"origin,omitempty"`
	ID                string         `json:"id"`
	UnitID            string         `json:"unitId"`
	Stem              string         `json:"stem"`
	Choices           []string       `json:"choices"`
	Correct           int            `json:"correct"`
	CorrectAnswers    []int          `json:"correctAnswers,omitempty"`
	Multiple          bool           `json:"multiple,omitempty"`
	Explanation       string         `json:"explanation"`
	ExplanationOrigin string         `json:"explanationOrigin,omitempty"`
	Weight            float64        `json:"weight"`
	Difficulty        string         `json:"difficulty"`
	SourceIDs         []string       `json:"sourceIds"`
	Position          int            `json:"position"`
}

func (q Question) Validate() error {
	if q.ExplanationOrigin != "" && q.ExplanationOrigin != "MANUAL" && q.ExplanationOrigin != "AI_ASSISTED" {
		return errors.New("Nguồn giải thích không hợp lệ.")
	}
	if len(strings.TrimSpace(q.Stem)) < 3 || len(q.Stem) > 4000 || !validPoints(q.Weight) || q.UnitID == "" {
		return errors.New("Câu hỏi cần nội dung, 2–26 lựa chọn, đáp án, điểm và đơn vị kiến thức hợp lệ.")
	}
	if q.Difficulty != "EASY" && q.Difficulty != "MEDIUM" && q.Difficulty != "HARD" {
		return errors.New("Mức độ câu hỏi không hợp lệ.")
	}
	if q.EffectiveKind() != ChoiceQuestion {
		return q.validateStructured()
	}
	if len(q.Statements) > 0 || len(q.AcceptedAnswers) > 0 || len(q.Left) > 0 || len(q.CorrectMatches) > 0 || q.Rubric != "" {
		return errors.New("Dữ liệu đáp án không khớp dạng trắc nghiệm.")
	}
	if len(q.Choices) < 2 || len(q.Choices) > 26 || q.Correct < 0 || q.Correct >= len(q.Choices) {
		return errors.New("Câu trắc nghiệm cần 2–26 phương án và đáp án hợp lệ.")
	}
	if q.Multiple || len(q.CorrectAnswers) > 0 {
		if len(q.CorrectAnswers) < 2 || q.Correct != q.CorrectAnswers[0] {
			return errors.New("Câu nhiều đáp án cần ít nhất hai đáp án đúng, không trùng nhau.")
		}
		seen := map[int]bool{}
		for _, choice := range q.CorrectAnswers {
			if choice < 0 || choice >= len(q.Choices) || seen[choice] {
				return errors.New("Đáp án đúng nằm ngoài phương án hoặc bị trùng.")
			}
			seen[choice] = true
		}
	}
	seen := map[string]bool{}
	for _, c := range q.Choices {
		c = strings.TrimSpace(c)
		if c == "" || len(c) > 2000 || seen[c] {
			return errors.New("Các lựa chọn phải có nội dung khác nhau.")
		}
		seen[c] = true
	}
	return nil
}
func AcceptAnswer(state string, end time.Time, submitted bool, now time.Time) bool {
	return state == "IN_PROGRESS" && now.Before(end) && !submitted
}
func Cost(input, output, inputPrice, outputPrice int64) int64 {
	if input < 0 || output < 0 || inputPrice < 0 || outputPrice < 0 {
		return math.MaxInt64
	}
	total := int64(999999)
	for _, pair := range [][2]int64{{input, inputPrice}, {output, outputPrice}} {
		if pair[1] > 0 && pair[0] > (math.MaxInt64-total)/pair[1] {
			return math.MaxInt64
		}
		total += pair[0] * pair[1]
	}
	return total / 1000000
}
func Grade(questions []Question, answers map[string]int) (earned, possible float64) {
	return GradeSelections(questions, answers, nil)
}

func (q Question) Matches(choice int, selected []int, answered bool) bool {
	if q.EffectiveKind() != ChoiceQuestion {
		return false
	}
	if len(q.CorrectAnswers) == 0 {
		return answered && choice == q.Correct
	}
	if len(selected) != len(q.CorrectAnswers) {
		return false
	}
	seen := map[int]bool{}
	for _, v := range selected {
		if seen[v] {
			return false
		}
		seen[v] = true
	}
	for _, v := range q.CorrectAnswers {
		if !seen[v] {
			return false
		}
	}
	return true
}

func GradeSelections(questions []Question, answers map[string]int, selections map[string][]int) (earned, possible float64) {
	for _, q := range questions {
		possible += q.Weight
		a, ok := answers[q.ID]
		if q.Matches(a, selections[q.ID], ok) {
			earned += q.Weight
		}
	}
	return math.Round(earned*10000) / 10000, math.Round(possible*10000) / 10000
}

func TotalTenPoints(questions []Question) bool {
	units := int64(0)
	for _, q := range questions {
		if !validPoints(q.Weight) {
			return false
		}
		units += int64(math.Round(q.Weight * 10000))
	}
	return units == 100000
}

func validPoints(n float64) bool {
	return !math.IsNaN(n) && !math.IsInf(n, 0) && n >= 0.0001 && n <= 100 && math.Abs(n*10000-math.Round(n*10000)) <= 0.000001
}
