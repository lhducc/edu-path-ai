package domain

import (
	"math"
	"testing"
	"time"
)

func TestPermissionScopes(t *testing.T) {
	u := User{Assignments: []Assignment{{Role: "TEACHER", Subject: "TIN6", ClassID: "6A", Grade: 6}}}
	if !u.Can("TEACHER", "TIN6", "6A") || u.Can("TEACHER", "TIN6", "6B") || u.Can("SUBJECT_HEAD", "TIN6", "") || u.Can("TEACHER", "MATH", "6A") {
		t.Fatal("scope leak")
	}
}
func TestCoursePermissionAlsoMatchesGrade(t *testing.T) {
	u := User{ActiveSubject: "TIN6", ActiveGrade: 7, Assignments: []Assignment{{Role: "TEACHER", Subject: "TIN6", ClassID: "6A", Grade: 6}}}
	if u.CanCourse("TEACHER", "") {
		t.Fatal("grade scope leaked")
	}
	u.ActiveGrade = 6
	if !u.CanCourse("TEACHER", "6A") {
		t.Fatal("valid course denied")
	}
}
func TestAnswerWindow(t *testing.T) {
	now := time.Now()
	for _, v := range []struct {
		state           string
		end             time.Time
		submitted, want bool
	}{{"IN_PROGRESS", now.Add(time.Second), false, true}, {"WAITING_ROOM", now.Add(time.Second), false, false}, {"IN_PROGRESS", now, false, false}, {"IN_PROGRESS", now.Add(time.Second), true, false}, {"COMPLETED", now.Add(time.Second), false, false}} {
		if AcceptAnswer(v.state, v.end, v.submitted, now) != v.want {
			t.Fatal(v)
		}
	}
}
func TestMissingAnswerIsNotChoiceZero(t *testing.T) {
	q := []Question{{ID: "a", Correct: 0, Weight: 2}, {ID: "b", Correct: 1, Weight: 3}}
	earned, total := Grade(q, map[string]int{"b": 1})
	if earned != 3 || total != 5 {
		t.Fatal(earned, total)
	}
}
func TestBudgetRoundsUp(t *testing.T) {
	if Cost(4000, 800, 300000, 1200000) != 2160 || Cost(1, 0, 1, 0) != 1 {
		t.Fatal("incorrect cost reservation")
	}
}
func TestQuestionValidation(t *testing.T) {
	q := Question{UnitID: "u", Stem: "Câu hỏi", Choices: []string{"A", "B", "C", "D"}, Correct: 0, Weight: 1, Difficulty: "EASY"}
	if q.Validate() != nil {
		t.Fatal("valid rejected")
	}
	q.Choices[1] = "A"
	if q.Validate() == nil {
		t.Fatal("duplicate accepted")
	}
}

func TestCostRejectsInvalidOrOverflowingUsage(t *testing.T) {
	for _, v := range [][4]int64{{-1, 0, 1, 1}, {1, -1, 1, 1}, {math.MaxInt64, 0, 2, 0}, {1, math.MaxInt64, 1, 1}, {1, 0, -1, 1}} {
		if got := Cost(v[0], v[1], v[2], v[3]); got != math.MaxInt64 {
			t.Fatal("unsafe cost arithmetic", got)
		}
	}
	if Cost(0, 0, 0, 0) != 0 {
		t.Fatal("zero cost changed")
	}
}
