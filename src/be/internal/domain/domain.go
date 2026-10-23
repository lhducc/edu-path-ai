package domain

import (
	"errors"
	"math"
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
	ShuffleSafe   bool     `json:"shuffleSafe,omitempty"`
	GroupID       string   `json:"groupId,omitempty"`
	BankVersionID string   `json:"bankVersionId,omitempty"`
	Origin        string   `json:"origin,omitempty"`
	ID            string   `json:"id"`
	UnitID        string   `json:"unitId"`
	Stem          string   `json:"stem"`
	Choices       []string `json:"choices"`
	Correct       int      `json:"correct"`
	Explanation   string   `json:"explanation"`
	Weight        int      `json:"weight"`
	Difficulty    string   `json:"difficulty"`
	SourceIDs     []string `json:"sourceIds"`
	Position      int      `json:"position"`
}

func (q Question) Validate() error {
	if len(q.Stem) < 3 || len(q.Stem) > 4000 || len(q.Choices) != 4 || q.Correct < 0 || q.Correct >= len(q.Choices) || q.Weight < 1 || q.Weight > 100 || q.UnitID == "" {
		return errors.New("Câu hỏi cần nội dung, 4 lựa chọn, đáp án, trọng số và đơn vị kiến thức hợp lệ.")
	}
	if q.Difficulty != "EASY" && q.Difficulty != "MEDIUM" && q.Difficulty != "HARD" {
		return errors.New("Mức độ câu hỏi không hợp lệ.")
	}
	seen := map[string]bool{}
	for _, c := range q.Choices {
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
func Grade(questions []Question, answers map[string]int) (earned, possible int) {
	for _, q := range questions {
		possible += q.Weight
		if a, ok := answers[q.ID]; ok && a == q.Correct {
			earned += q.Weight
		}
	}
	return
}
