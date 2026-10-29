package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"testing"
)

func TestDecimalPointsReviewSnapshotAndGrading(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, u, "TEST")
	d.Questions = d.Questions[:2]
	d.ScoringMode = "POINTS_10"
	d.Reviewed = false
	d.Questions[0].Weight = 0.25
	d.Questions[1].Weight = 1.5
	d, err := a.SaveQuizDeck(ctx, u, d)
	if err != nil {
		t.Fatal("incomplete draft", err)
	}
	d.Reviewed = true
	if _, err = a.SaveQuizDeck(ctx, u, d); err == nil {
		t.Fatal("reviewed incomplete total")
	}
	d.Questions[1].Weight = 9.75
	d, err = a.SaveQuizDeck(ctx, u, d)
	if err != nil {
		t.Fatal(err)
	}
	bad := d
	bad.ScoringMode = ""
	bad.Questions = append([]domain.Question(nil), d.Questions...)
	bad.Questions[1].Weight = 1.5
	if _, err = a.SaveQuizDeck(ctx, u, bad); err == nil {
		t.Fatal("omitted mode bypassed total10")
	}
	bad = d
	bad.ScoringMode = "WEIGHTED"
	if _, err = a.SaveQuizDeck(ctx, u, bad); err == nil {
		t.Fatal("downgraded points mode")
	}
	p, err := a.CreateClassroomTest(ctx, u, testInput(d))
	if err != nil {
		t.Fatal(err)
	}
	r := roomFromPlan(t, p)
	pid, sid := stringValue(p, "id"), stringValue(r, "id")
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(r, "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, u, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	s, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	qs, err := questions(ctx, a.DB, stringValue(s, "assessment_id"))
	if err != nil {
		t.Fatal(err)
	}
	if err = a.SaveAnswer(ctx, student, sid, qs[0].ID, AnswerInput{Choice: qs[0].Correct, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 2; i++ {
		if err = a.Submit(ctx, student, sid); err != nil {
			t.Fatal(err)
		}
	}
	var score, max float64
	if err = a.DB.QueryRow(ctx, "SELECT score,max_score FROM participants WHERE session_id=$1 AND student_id=$2", sid, student.ID).Scan(&score, &max); err != nil || score != 0.25 || max != 10 {
		t.Fatal("fraction lost", score, max, err)
	}
	s, err = a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	var payload map[string]any
	if err = json.Unmarshal(JSON(s), &payload); err != nil || payload["score"] != 0.25 || payload["max_score"] != float64(10) {
		t.Fatal("API lost numeric points", err)
	}
	if err = a.DB.QueryRow(ctx, "SELECT earned,possible FROM mastery_evidence WHERE session_id=$1 AND student_id=$2 AND question_id=$3", sid, student.ID, qs[0].ID).Scan(&score, &max); err != nil || score != 0.25 || max != 0.25 {
		t.Fatal("mastery lost fraction", score, max, err)
	}
	d.Questions[0].Weight = 5
	d.Questions[1].Weight = 5
	if _, err = a.SaveQuizDeck(ctx, u, d); err != nil {
		t.Fatal(err)
	}
	frozen, err := questions(ctx, a.DB, stringValue(s, "assessment_id"))
	if err != nil || frozen[0].Weight != 0.25 || frozen[1].Weight != 9.75 {
		t.Fatal("source edit changed exam snapshot", err)
	}
}
