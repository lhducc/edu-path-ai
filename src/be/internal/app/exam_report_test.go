package app

import (
	"context"
	"edupath/internal/domain"
	"strings"
	"testing"
)

func TestExamResultKeepsDeliveredOrderAndCounts(t *testing.T) {
	qs := []domain.Question{
		{ID: "second", Stem: "Delivered first", Correct: 2, Weight: 5},
		{ID: "first", Stem: "Delivered second", Correct: 1, Weight: 2},
		{ID: "third", Stem: "Unanswered", Correct: 0, Weight: 1},
	}
	r := examResult(qs, map[string]int{"second": 2, "first": 0, "not-in-this-test": 1})
	if r.Total != 3 || r.Correct != 1 || r.Incorrect != 1 || r.Unanswered != 1 {
		t.Fatal("wrong counts", r)
	}
	for i, outcome := range []string{"CORRECT", "INCORRECT", "UNANSWERED"} {
		if r.Questions[i].ID != qs[i].ID || r.Questions[i].Position != i || r.Questions[i].Outcome != outcome {
			t.Fatal("wrong delivered result", r)
		}
	}
	if empty := examResult(nil, nil); empty.Total != 0 || empty.Questions == nil {
		t.Fatal("empty report must have an empty array", empty)
	}
}

func TestStudentExamReportPublicationPrivacyAndWeightedScore(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, teacher, "TEST")
	d.Questions = d.Questions[:3]
	for i, weight := range []int{2, 3, 5} {
		d.Questions[i].Weight = float64(weight)
		d.Questions[i].ShuffleSafe = true
	}
	d, err := a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	in := testInput(d)
	in.Config.ShuffleQuestions, in.Config.ShuffleChoices = true, true
	plan, err := a.CreateClassroomTest(ctx, teacher, in)
	if err != nil {
		t.Fatal(err)
	}
	room := roomFromPlan(t, plan)
	sid, pid := stringValue(room, "id"), stringValue(plan, "id")
	for _, action := range []string{"OPEN"} {
		if _, err = a.ClassroomAction(ctx, teacher, pid, sid, action); err != nil {
			t.Fatal(err)
		}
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
	canonical, err := questions(ctx, a.DB, stringValue(state, "assessment_id"))
	if err != nil {
		t.Fatal(err)
	}
	// Force a nontrivial stored delivery order and rotated choices, without changing grading storage.
	delivered := []domain.Question{canonical[2], canonical[0], canonical[1]}
	for i := range delivered {
		q := &delivered[i]
		q.Position = i
		q.Choices = append(append([]string{}, q.Choices[1:]...), q.Choices[0])
		q.Correct = (q.Correct + 3) % 4
	}
	if _, err = a.DB.Exec(ctx, "UPDATE session_question_orders SET questions=$3 WHERE session_id=$1 AND student_id=$2", sid, student.ID, JSON(delivered)); err != nil {
		t.Fatal(err)
	}
	for i, q := range delivered {
		choice := q.Correct
		if i == 1 {
			choice = (choice + 1) % 4
		}
		if err = a.SaveAnswer(ctx, student, sid, q.ID, AnswerInput{Choice: choice, Revision: 1}); err != nil {
			t.Fatal(err)
		}
	}
	if err = a.ClearAnswer(ctx, student, sid, delivered[2].ID, 2); err != nil {
		t.Fatal(err)
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal(err)
	}
	checkHidden := func() {
		t.Helper()
		s, e := a.Session(ctx, student, sid)
		if e != nil || s["result"] == nil || intValue(s, "score") != 5 {
			t.Fatal("submitted summary missing", s, e)
		}
		if len(s["result"].(studentExamResult).Questions) != 0 || len(s["questions"].([]map[string]any)) != 0 || len(s["answers"].([]map[string]any)) != 0 || s["review"] != nil {
			t.Fatal("question detail exposed before review permission", s)
		}
		assertStudentExamHasNoKey(t, s)
	}
	checkHidden()
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "ALLOW_REVIEW"); err == nil {
		t.Fatal("review opened during active test")
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	checkHidden()
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "RELEASE"); err != nil {
		t.Fatal(err)
	}
	s, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	assertStudentExamHasNoKey(t, s)
	checkHidden()
	r := s["result"].(studentExamResult)
	if r.Total != 3 || r.Correct != 1 || r.Incorrect != 1 || r.Unanswered != 1 || intValue(s, "score") != 5 || intValue(s, "max_score") != 10 {
		t.Fatal("wrong weighted result", s)
	}
	if err = a.SessionAction(ctx, student, sid, "allow-review"); err == nil {
		t.Fatal("student opened answer review")
	}
	for i := 0; i < 2; i++ {
		if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "ALLOW_REVIEW"); err != nil {
			t.Fatal(err)
		}
	}
	s, err = a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	r = s["result"].(studentExamResult)
	review := s["review"].([]map[string]any)
	if len(review) != 3 {
		t.Fatal("review missing", s)
	}
	for i, outcome := range []string{"CORRECT", "INCORRECT", "UNANSWERED"} {
		if r.Questions[i].ID != delivered[i].ID || r.Questions[i].Outcome != outcome {
			t.Fatal("wrong delivery result", r)
		}
		if stringValue(review[i], "id") != delivered[i].ID || string(JSON(review[i]["choices"])) != string(JSON(delivered[i].Choices)) || string(JSON(review[i]["correctChoices"])) != string(JSON([]int{delivered[i].Correct})) {
			t.Fatal("review keys do not match delivered choices", review[i])
		}
	}
	for _, id := range []string{"student2", "parent", "head"} {
		if _, err = a.Session(ctx, testUser(t, a, id), sid); err == nil {
			t.Fatal("unauthorized result access", id)
		}
	}
	if _, err = a.DB.Exec(ctx, "INSERT INTO assignments(user_id,role,class_id,subject,school_id) VALUES('student2','STUDENT','6A','TIN6','school')"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Session(ctx, testUser(t, a, "student2"), sid); err == nil {
		t.Fatal("unjoined classmate read result")
	}
	teacherPlan, err := a.ClassroomTest(ctx, teacher, pid)
	if err != nil || !strings.Contains(string(JSON(teacherPlan)), `"correct"`) {
		t.Fatal("teacher lost reviewed content", err)
	}
	var count int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM grade_entries WHERE session_id=$1", sid).Scan(&count); err != nil || count != 0 {
		t.Fatal("report depends on gradebook", count, err)
	}
}

func assertStudentExamHasNoKey(t *testing.T, s map[string]any) {
	t.Helper()
	for _, key := range []string{`"correct"`, `"explanation"`, `"source_ids"`} {
		if strings.Contains(string(JSON(s)), key) {
			t.Fatal("student payload contains answer material", key)
		}
	}
}
