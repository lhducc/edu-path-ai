package domain

import (
	"math"
	"testing"
)

func TestFractionalPointsRemainExactAtFourDecimals(t *testing.T) {
	q := Question{ID: "q", UnitID: "unit", Stem: "Câu hỏi thử", Choices: []string{"A", "B"}, Correct: 0, Weight: 0.25, Difficulty: "EASY"}
	if err := q.Validate(); err != nil {
		t.Fatal(err)
	}
	earned, max := Grade([]Question{q}, map[string]int{"q": 0})
	if earned != 0.25 || max != 0.25 {
		t.Fatal(earned, max)
	}
	for _, n := range []float64{0, -1, 100.1, 0.00001, 1e-12, math.NaN(), math.Inf(1)} {
		q.Weight = n
		if q.Validate() == nil {
			t.Fatal("invalid points", n)
		}
	}
	qs := make([]Question, 50)
	for i := range qs {
		qs[i] = Question{Weight: 0.2}
	}
	if !TotalTenPoints(qs) {
		t.Fatal("decimal accumulation lost total10")
	}
	_, max = Grade(qs, nil)
	if max != 10 {
		t.Fatal(max)
	}
	qs[0].Weight = 0.2001
	if TotalTenPoints(qs) {
		t.Fatal("wrong total accepted")
	}
}
