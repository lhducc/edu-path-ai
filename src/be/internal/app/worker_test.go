package app

import (
	"context"
	"edupath/internal/domain"
	"testing"
)

func TestExpirySurvivesTeacherRevocationWithoutReleasingResults(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	id, err := a.SaveAssessment(ctx, teacher, "", AssessmentInput{Title: "Expiry fixture", ClassID: "6A", Duration: 60, Questions: []domain.Question{{UnitID: "unit", Stem: "Choose", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Weight: 1, Difficulty: "EASY"}}})
	if err != nil {
		t.Fatal(err)
	}
	if err = a.PublishAssessment(ctx, teacher, id); err != nil {
		t.Fatal(err)
	}
	sid, err := a.OpenSession(ctx, teacher, id)
	if err != nil {
		t.Fatal(err)
	}
	session, err := a.Session(ctx, teacher, sid)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(session, "join_code")); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, teacher, sid, "start"); err != nil {
		t.Fatal(err)
	}
	if err = a.ExpireSession(ctx, sid); err != nil {
		t.Fatal(err)
	}
	var state string
	if err = a.DB.QueryRow(ctx, "SELECT state FROM test_sessions WHERE id=$1", sid).Scan(&state); err != nil || state != "IN_PROGRESS" {
		t.Fatal("early expiry", state, err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE users SET active=false WHERE id='teacher'"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE test_sessions SET started_at=now()-interval '2 minutes',end_at=now()-interval '1 minute' WHERE id=$1", sid); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err = a.ExpireSession(ctx, sid); err != nil {
			t.Fatal(err)
		}
	}
	var complete, unreleased, graded bool
	if err = a.DB.QueryRow(ctx, "SELECT state='COMPLETED',released_at IS NULL FROM test_sessions WHERE id=$1", sid).Scan(&complete, &unreleased); err != nil || !complete || !unreleased {
		t.Fatal("expiry state/release", err)
	}
	if err = a.DB.QueryRow(ctx, "SELECT submitted_at IS NOT NULL AND score=0 AND max_score=1 FROM participants WHERE session_id=$1 AND student_id='student'", sid).Scan(&graded); err != nil || !graded {
		t.Fatal("unanswered attempt not graded", err)
	}
	var count int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE entity_id=$1 AND action='SESSION_EXPIRED' AND actor_id='system:exam-expiry'", sid).Scan(&count); err != nil || count != 1 {
		t.Fatal("expiry not idempotent/audited", count, err)
	}
}

func TestQueuedKnowledgeRevocationAndRetryAttribution(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	if _, err := a.DB.Exec(ctx, `INSERT INTO knowledge_versions(id,school_id,title,book_series,publisher,version_label,filename,checksum,status,uploaded_by,processing_requested_by) VALUES('queue','school','Fixture','Fixture','Fixture','v1','fixture.pdf','queue-hash','UPLOADED','head','head'); UPDATE users SET active=false WHERE id='head'`); err != nil {
		t.Fatal(err)
	}
	if err := a.ProcessOne(ctx); err != nil {
		t.Fatal(err)
	}
	var status string
	if err := a.DB.QueryRow(ctx, "SELECT status FROM knowledge_versions WHERE id='queue'").Scan(&status); err != nil || status != "PROCESSING_FAILED" {
		t.Fatal(status, err)
	}
	if _, err := a.DB.Exec(ctx, "INSERT INTO assignments(user_id,role,subject,class_id,school_id) VALUES('teacher','SUBJECT_HEAD','TIN6','6A','school')"); err != nil {
		t.Fatal(err)
	}
	head := testUser(t, a, "teacher")
	if err := a.BookAction(ctx, head, "queue", "retry"); err != nil {
		t.Fatal(err)
	}
	var requester string
	if err := a.DB.QueryRow(ctx, "SELECT status,processing_requested_by FROM knowledge_versions WHERE id='queue'").Scan(&status, &requester); err != nil || status != "UPLOADED" || requester != "teacher" {
		t.Fatal(status, requester, err)
	}
}

func TestDatabaseRejectsCrossSchoolRelationships(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	for _, sql := range []string{
		`INSERT INTO assignments(user_id,role,subject,class_id,school_id) VALUES('student','STUDENT','TIN6','other-class','school')`,
		`INSERT INTO parent_links(parent_id,student_id,school_id) VALUES('parent','student2','other')`,
		`INSERT INTO assessments(id,school_id,teacher_id,class_id,title,duration_seconds,grade) VALUES('bad','school','teacher','6A','Bad scope',60,7)`,
	} {
		if _, err := a.DB.Exec(ctx, sql); err == nil {
			t.Fatal("database accepted invalid relationship", sql)
		}
	}
}
