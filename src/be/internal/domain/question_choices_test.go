package domain

import (
	"fmt"
	"testing"
)

func TestVariableChoiceBoundsAndMultiChoiceExactSet(t *testing.T) {
	base := Question{ID: "q", Stem: "Chọn các thiết bị nhập", UnitID: "u", Choices: []string{"Bàn phím", "Chuột", "Loa", "Màn hình", "Micro"}, Correct: 0, CorrectAnswers: []int{0, 1, 4}, Weight: 3, Difficulty: "EASY"}
	if err := base.Validate(); err != nil {
		t.Fatal(err)
	}
	for _, test := range []struct {
		selected []int
		correct  bool
	}{
		{[]int{4, 0, 1}, true}, {[]int{0, 1}, false}, {[]int{0, 1, 4, 2}, false}, {[]int{0, 0, 1}, false}, {nil, false},
	} {
		got, possible := GradeSelections([]Question{base}, nil, map[string][]int{"q": test.selected})
		if (got == 3) != test.correct || possible != 3 {
			t.Fatal(test, got, possible)
		}
	}
	for _, count := range []int{1, 2, 3, 5, 26, 27} {
		q := base
		q.CorrectAnswers = nil
		q.Choices = nil
		for i := 0; i < count; i++ {
			q.Choices = append(q.Choices, fmt.Sprint(i))
		}
		if (q.Validate() == nil) != (count >= 2 && count <= 26) {
			t.Fatal("wrong option bound", count)
		}
	}
	for _, answers := range [][]int{{0}, {0, 0}, {0, 9}, {1, 4}} {
		q := base
		q.CorrectAnswers = answers
		if q.Validate() == nil {
			t.Fatal("invalid key accepted", answers)
		}
	}
}
