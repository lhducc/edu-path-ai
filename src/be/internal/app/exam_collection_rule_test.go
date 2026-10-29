package app

import (
	"context"
	"fmt"
	"testing"
	"time"
)

func TestScreenDepartureRuleDeduplicatesAndCollectsSavedAnswers(t *testing.T) {
	for _, limit := range []int{0, 1, 2, 3, 5, 7} {
		t.Run(fmt.Sprint(limit), func(t *testing.T) {
			a := testApp(t)
			ctx := WithRequestID(context.Background(), ID())
			u, student := testUser(t, a, "teacher"), testUser(t, a, "student")
			in := testInput(classroomDeck(t, a, u, "TEST"))
			in.Config.AutoCollectAfter = limit
			p, err := a.CreateClassroomTest(ctx, u, in)
			if err != nil {
				t.Fatal(err)
			}
			r := roomFromPlan(t, p)
			pid, sid := stringValue(p, "id"), stringValue(r, "id")
			if intValue(r, "autoCollectAfter") != limit {
				t.Fatal("dashboard rule missing")
			}
			if _, err = a.ClassroomAction(ctx, u, pid, sid, "OPEN"); err != nil {
				t.Fatal(err)
			}
			if _, err = a.Join(ctx, student, stringValue(r, "joinCode")); err != nil {
				t.Fatal(err)
			}
			s, err := a.Session(ctx, student, sid)
			if err != nil || intValue(s, "auto_collect_after") != limit {
				t.Fatal("waiting room rule missing", err)
			}
			if _, err = a.ClassroomAction(ctx, u, pid, sid, "START"); err != nil {
				t.Fatal(err)
			}
			s, err = a.Session(ctx, student, sid)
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
			if err = a.Event(ctx, u, sid, EventInput{ID: ID(), Type: "TAB_BLUR", ClientAt: time.Now()}); err == nil {
				t.Fatal("teacher spoofed student event")
			}
			last := EventInput{}
			for n := 1; n <= 7; n++ {
				if limit > 0 && n > limit {
					break
				}
				if err = a.Event(ctx, student, sid, EventInput{ID: ID(), Type: "FOCUS_RETURN", ClientAt: time.Now()}); err != nil {
					t.Fatal(err)
				}
				last = EventInput{ID: ID(), Type: "TAB_BLUR", ClientAt: time.Now()}
				if err = a.Event(ctx, student, sid, last); err != nil {
					t.Fatal(err)
				}
				if err = a.Event(ctx, student, sid, last); err != nil {
					t.Fatal("retry failed", err)
				}
				if err = a.Event(ctx, student, sid, EventInput{ID: ID(), Type: "WINDOW_FOCUS_LOST", ClientAt: time.Now()}); err != nil {
					t.Fatal(err)
				}
				var count int
				if err = a.DB.QueryRow(ctx, "SELECT screen_departures FROM participants WHERE session_id=$1 AND student_id=$2", sid, student.ID).Scan(&count); err != nil || count != n {
					t.Fatal("duplicate departure", count, n, err)
				}
				s, err = a.Session(ctx, student, sid)
				if err != nil {
					t.Fatal(err)
				}
				if (s["submitted_at"] != nil) != (limit > 0 && n == limit) {
					t.Fatal("wrong collection threshold", n, limit)
				}
			}
			if limit == 0 {
				return
			}
			if intValue(s, "score") != int(qs[0].Weight) || s["state"] != "IN_PROGRESS" {
				t.Fatal("score or session changed")
			}
			if len(s["result"].(studentExamResult).Questions) != 0 {
				t.Fatal("collection exposed keys")
			}
			if err = a.SaveAnswer(ctx, student, sid, qs[0].ID, AnswerInput{Choice: 0, Revision: 2}); err == nil {
				t.Fatal("changed after collection")
			}
			if err = a.Event(ctx, student, sid, last); err != nil {
				t.Fatal(err)
			}
			var count int
			if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE entity_id=$1 AND action='TEST_RULE_COLLECTED'", sid).Scan(&count); err != nil || count != 1 {
				t.Fatal("collection audit missing/duplicated", count, err)
			}
		})
	}
}
