package app

import (
	"context"
	"edupath/internal/domain"
	"strings"
	"sync"
	"testing"
	"time"
)

func admissionFixture(t *testing.T) (*App, domain.User, domain.User, string, string) {
	t.Helper()
	a := testApp(t)
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	p, err := a.CreateClassroomTest(context.Background(), teacher, testInput(classroomDeck(t, a, teacher, "TEST")))
	if err != nil {
		t.Fatal(err)
	}
	r := roomFromPlan(t, p)
	sid := stringValue(r, "id")
	pid := stringValue(p, "id")
	for _, action := range []string{"OPEN", "START"} {
		if _, err = a.ClassroomAction(context.Background(), teacher, pid, sid, action); err != nil {
			t.Fatal(err)
		}
	}
	return a, teacher, student, sid, stringValue(r, "joinCode")
}

func TestLateAdmissionPrivacyApprovalAndResume(t *testing.T) {
	a, teacher, student, sid, code := admissionFixture(t)
	ctx := context.Background()
	for i := 0; i < 2; i++ {
		if got, err := a.Join(ctx, student, code); err != nil || got != sid {
			t.Fatal("late request", err)
		}
	}
	s, err := a.Session(ctx, student, sid)
	if err != nil || s["admission_status"] != "PENDING" {
		t.Fatal("pending state", s, err)
	}
	for _, key := range []string{"questions", "answers", "assessment_id", "join_code", "participants"} {
		if s[key] != nil {
			t.Fatal("pending applicant received", key)
		}
	}
	if err = a.Submit(ctx, student, sid); err == nil {
		t.Fatal("pending student submitted")
	}
	if err = a.SaveAnswer(ctx, student, sid, "unknown", AnswerInput{Choice: 0, Revision: 1}); err == nil {
		t.Fatal("pending student answered")
	}
	current, err := a.CurrentSession(ctx, student)
	if err != nil || current == nil {
		t.Fatal("pending request cannot resume", err)
	}
	if err = a.DecideAdmission(ctx, student, sid, student.ID, "approve"); err == nil {
		t.Fatal("self approval")
	}
	head := testUser(t, a, "head")
	head.Assignments = append(head.Assignments, domain.Assignment{Role: "TEACHER", Subject: "TIN6", ClassID: "6A", Grade: 6})
	if err = a.DecideAdmission(ctx, head, sid, student.ID, "approve"); err == nil {
		t.Fatal("nonowner teacher approved")
	}
	other := testUser(t, a, "student2")
	if _, err = a.Join(ctx, other, code); err == nil {
		t.Fatal("other class requested")
	}
	if _, err = a.Session(ctx, other, sid); err == nil {
		t.Fatal("other student read request")
	}
	room, err := a.Session(ctx, teacher, sid)
	if err != nil || len(room["late_requests"].([]map[string]any)) != 1 {
		t.Fatal("duplicate or hidden request", err)
	}
	end := asTime(room["end_at"])
	for i := 0; i < 2; i++ {
		if err = a.DecideAdmission(ctx, teacher, sid, student.ID, "approve"); err != nil {
			t.Fatal(err)
		}
	}
	s, err = a.Session(ctx, student, sid)
	if err != nil || len(s["questions"].([]map[string]any)) != 15 {
		t.Fatal("approved student cannot read questions", err)
	}
	if !asTime(s["end_at"]).Equal(end) {
		t.Fatal("late join reset deadline")
	}
	if strings.Contains(string(JSON(s)), `"correct"`) {
		t.Fatal("answer key leaked")
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal(err)
	}
	current, err = a.CurrentSession(ctx, student)
	if err != nil || current != nil {
		t.Fatal("submitted exam still offered as current", err)
	}
	var n int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM participants WHERE session_id=$1", sid).Scan(&n); err != nil || n != 1 {
		t.Fatal("duplicate participant", n, err)
	}
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE action='SESSION_LATE_ADMISSION_approve'").Scan(&n); err != nil || n < 1 {
		t.Fatal("missing audit", err)
	}
}

func TestLateAdmissionRejectionDeadlineAndCurrentEligibility(t *testing.T) {
	for _, scenario := range []string{"rejected", "expired", "inactive", "closed"} {
		t.Run(scenario, func(t *testing.T) {
			a, teacher, student, sid, code := admissionFixture(t)
			ctx := context.Background()
			if _, err := a.Join(ctx, student, code); err != nil {
				t.Fatal(err)
			}
			switch scenario {
			case "rejected":
				if err := a.DecideAdmission(ctx, teacher, sid, student.ID, "reject"); err != nil {
					t.Fatal(err)
				}
				if _, err := a.Join(ctx, student, code); err != nil {
					t.Fatal(err)
				}
				s, err := a.Session(ctx, student, sid)
				if err != nil || s["admission_status"] != "REJECTED" || s["questions"] != nil {
					t.Fatal("rejection bypass", err)
				}
			case "expired":
				if _, err := a.DB.Exec(ctx, "UPDATE test_sessions SET started_at=now()-interval '5 minutes',end_at=now()-interval '1 second' WHERE id=$1", sid); err != nil {
					t.Fatal(err)
				}
				s, err := a.Session(ctx, student, sid)
				if err != nil || s["admission_status"] != "EXPIRED" {
					t.Fatal("request not expired", err)
				}
			case "inactive":
				if _, err := a.DB.Exec(ctx, "UPDATE users SET active=false WHERE id=$1", student.ID); err != nil {
					t.Fatal(err)
				}
			case "closed":
				if err := a.SessionAction(ctx, teacher, sid, "close"); err != nil {
					t.Fatal(err)
				}
			}
			if err := a.DecideAdmission(ctx, teacher, sid, student.ID, "approve"); err == nil {
				t.Fatal("approval bypassed", scenario)
			}
			if scenario != "inactive" {
				if current, err := a.CurrentSession(ctx, student); err != nil || current != nil {
					t.Fatal("unavailable room still current", err)
				}
			}
		})
	}
}

func TestConcurrentLateAdmissionDecisionsDoNotResetDeadline(t *testing.T) {
	a, teacher, student, sid, code := admissionFixture(t)
	ctx := context.Background()
	if _, err := a.Join(ctx, student, code); err != nil {
		t.Fatal(err)
	}
	room, err := a.Session(ctx, teacher, sid)
	if err != nil {
		t.Fatal(err)
	}
	end := asTime(room["end_at"])
	var wg sync.WaitGroup
	for _, decision := range []string{"approve", "reject"} {
		wg.Add(1)
		go func(action string) { defer wg.Done(); _ = a.DecideAdmission(ctx, teacher, sid, student.ID, action) }(decision)
	}
	wg.Wait()
	var status string
	var n int
	var actual time.Time
	if err = a.DB.QueryRow(ctx, `SELECT r.status,(SELECT count(*) FROM participants WHERE session_id=r.session_id),s.end_at FROM session_admissions r JOIN test_sessions s ON s.id=r.session_id WHERE r.session_id=$1`, sid).Scan(&status, &n, &actual); err != nil {
		t.Fatal(err)
	}
	if (status == "APPROVED" && n != 1) || (status == "REJECTED" && n != 0) || status == "PENDING" || !actual.Equal(end) {
		t.Fatal("inconsistent admission", status, n)
	}
}
