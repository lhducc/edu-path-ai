package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"reflect"
	"strings"
	"testing"
)

func TestExamPermutationKeepsAnswerContentAndUnsafeChoices(t *testing.T) {
	qs := []domain.Question{{ID: "safe", Choices: []string{"one", "two", "three", "four"}, Correct: 2, ShuffleSafe: true}, {ID: "unsafe", Choices: []string{"a", "b", "c", "d"}, Correct: 1}, {ID: "positional", Choices: []string{"one", "two", "cả A và B", "four"}, Correct: 2, ShuffleSafe: true}}
	original := string(JSON(qs))
	for i := 0; i < 30; i++ {
		out, err := shuffleExam(qs, true, true)
		if err != nil {
			t.Fatal(err)
		}
		for _, q := range out {
			canonical, err := translateChoice(out, qs, q.ID, q.Correct)
			if err != nil {
				t.Fatal(err)
			}
			for _, old := range qs {
				if old.ID == q.ID {
					if canonical != old.Correct || q.Choices[q.Correct] != old.Choices[old.Correct] {
						t.Fatal("correct content lost")
					}
					if old.ID != "safe" && !reflect.DeepEqual(q.Choices, old.Choices) {
						t.Fatal("unsafe options moved")
					}
				}
			}
		}
	}
	if string(JSON(qs)) != original {
		t.Fatal("mutated reviewed source")
	}
}
func TestShuffledExamReconnectSubmissionAndRelease(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, teacher, "TEST")
	for i := range d.Questions {
		d.Questions[i].ShuffleSafe = true
	}
	var err error
	d, err = a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	in := testInput(d)
	in.Config.ShuffleQuestions = true
	in.Config.ShuffleChoices = true
	p, err := a.CreateClassroomTest(ctx, teacher, in)
	if err != nil {
		t.Fatal(err)
	}
	room := roomFromPlan(t, p)
	sid := stringValue(room, "id")
	pid := stringValue(p, "id")
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(room, "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	state, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	before := string(JSON(state["questions"]))
	if _, err = a.Session(ctx, testUser(t, a, "student2"), sid); err == nil {
		t.Fatal("foreign student read order")
	}
	delivered, err := a.deliveredQuestions(ctx, a.DB, state, student.ID)
	if err != nil {
		t.Fatal(err)
	}
	for _, q := range delivered {
		if err = a.SaveAnswer(ctx, student, sid, q.ID, AnswerInput{Choice: q.Correct, Revision: 1}); err != nil {
			t.Fatal(err)
		}
	}
	again, err := a.Session(ctx, student, sid)
	if err != nil || string(JSON(again["questions"])) != before {
		t.Fatal("order changed on reload", err)
	}
	var saved []map[string]any
	json.Unmarshal(JSON(again["answers"]), &saved)
	for _, answer := range saved {
		for _, q := range delivered {
			if answer["question_id"] == q.ID && intValue(answer, "choice") != q.Correct {
				t.Fatal("restored wrong visible choice")
			}
		}
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal(err)
	}
	var score, max int
	if err = a.DB.QueryRow(ctx, `SELECT score,max_score FROM participants WHERE session_id=$1 AND student_id=$2`, sid, student.ID).Scan(&score, &max); err != nil || score != max {
		t.Fatal("shuffled grading mismatch", score, max, err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "RELEASE"); err != nil {
		t.Fatal(err)
	}
	released, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(JSON(released)), `"correct"`) || strings.Contains(string(JSON(released)), `"explanation"`) {
		t.Fatal("released answer key leaked")
	}
	if len(released["result"].(studentExamResult).Questions) != 0 {
		t.Fatal("detail exposed before permission")
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "ALLOW_REVIEW"); err != nil {
		t.Fatal(err)
	}
	released, err = a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	result := released["result"].(studentExamResult)
	for i, q := range result.Questions {
		if q.ID != delivered[i].ID || q.Position != i || q.Outcome != "CORRECT" {
			t.Fatal("released status differs from delivered order", q)
		}
	}

}

func TestChoicePositionDetectionRequiresWholeLabels(t *testing.T) {
	if positionalChoice.MatchString("Bàn phím, chuột và micro là các thiết bị nhập.") {
		t.Fatal("ordinary Vietnamese words mistaken for choice labels")
	}
	for _, text := range []string{"Cả A và E", "Đáp án F đúng", "A hoặc B."} {
		if !positionalChoice.MatchString(text) {
			t.Fatal("positional labels missed", text)
		}
	}
}
