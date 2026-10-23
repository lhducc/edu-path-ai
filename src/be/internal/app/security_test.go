package app

import (
	"context"
	"edupath/internal/domain"
	"errors"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestSecurityProductionConfiguration(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("PUBLIC_URL", "https://school.example.org")
	good := strings.Repeat("0123456789abcdef", 4)
	t.Setenv("JWT_SECRET", good)
	for _, key := range []string{"AI_BUDGET_MICRO_USD", "AI_INPUT_PRICE", "AI_OUTPUT_PRICE", "EMBEDDING_PRICE", "TRUSTED_PROXY_CIDRS"} {
		t.Setenv(key, os.Getenv(key))
	}
	// Explicit defaults here ensure the tests do not inherit a developer's paid-AI settings.
	for key, value := range map[string]string{"AI_BUDGET_MICRO_USD": "0", "AI_INPUT_PRICE": "300000", "AI_OUTPUT_PRICE": "1200000", "EMBEDDING_PRICE": "200000", "TRUSTED_PROXY_CIDRS": "172.30.10.2/32"} {
		t.Setenv(key, value)
	}
	if c, err := LoadConfig(); err != nil || c.Budget != 0 {
		t.Fatal("valid zero budget rejected", err)
	}
	for _, secret := range []string{"replace-with-an-independent-openssl-rand-hex-32", strings.Repeat("a", 64), "", strings.Repeat("z", 64)} {
		t.Setenv("JWT_SECRET", secret)
		if _, err := LoadConfig(); err == nil {
			t.Fatal("unsafe secret accepted")
		}
	}
	t.Setenv("JWT_SECRET", good)
	for _, key := range []string{"AI_BUDGET_MICRO_USD", "AI_INPUT_PRICE", "AI_OUTPUT_PRICE", "EMBEDDING_PRICE"} {
		original := os.Getenv(key)
		for _, bad := range []string{"", "0-invalid", "-1", "9223372036854775808", "100000000000000"} {
			t.Setenv(key, bad)
			if _, err := LoadConfig(); err == nil {
				t.Fatal("bad financial setting accepted", key)
			}
		}
		t.Setenv(key, original)
	}
	for _, bad := range []string{"0.0.0.0/0", "::/0", "invalid"} {
		t.Setenv("TRUSTED_PROXY_CIDRS", bad)
		if _, err := LoadConfig(); err == nil {
			t.Fatal("unsafe proxy trust")
		}
	}
}

func TestSecurityParentTeacherProjection(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	for _, visibility := range []string{"TEACHER_ONLY", "STUDENT_VISIBLE", "PARENT_VISIBLE"} {
		if err := a.Comment(ctx, teacher, CommentInput{StudentID: student.ID, Body: "audit-" + visibility, Visibility: visibility}); err != nil {
			t.Fatal(err)
		}
	}
	aid, err := a.SaveAssessment(ctx, teacher, "", AssessmentInput{Title: "Security fixture", ClassID: "6A", Duration: 60, Questions: []domain.Question{{UnitID: "unit", Stem: "Choose one", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Weight: 1, Difficulty: "EASY"}}})
	if err != nil {
		t.Fatal(err)
	}
	if err = a.PublishAssessment(ctx, teacher, aid); err != nil {
		t.Fatal(err)
	}
	sid, err := a.OpenSession(ctx, teacher, aid)
	if err != nil {
		t.Fatal(err)
	}
	room, err := a.Session(ctx, teacher, sid)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(room, "join_code")); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, teacher, sid, "start"); err != nil {
		t.Fatal(err)
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, `INSERT INTO assignments(user_id,role,subject,class_id,school_id) VALUES('parent','TEACHER','TIN6','6B','school')`); err != nil {
		t.Fatal(err)
	}
	parent := testUser(t, a, "parent")
	p, err := a.Profile(ctx, parent, student.ID)
	if err != nil {
		t.Fatal(err)
	}
	if len(p["results"].([]map[string]any)) != 0 || len(p["comments"].([]map[string]any)) != 1 {
		t.Fatal("unrelated teaching role expanded profile")
	}
	if _, err = a.ParentSummary(ctx, parent, student.ID); err == nil {
		t.Fatal("unreleased result used for parent summary")
	}
	if err = a.SessionAction(ctx, teacher, sid, "close"); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, teacher, sid, "release"); err != nil {
		t.Fatal(err)
	}
	// Even teaching the child must not expand the parent-summary provider projection.
	if _, err = a.DB.Exec(ctx, `INSERT INTO assignments(user_id,role,subject,class_id,school_id) VALUES('parent','TEACHER','TIN6','6A','school')`); err != nil {
		t.Fatal(err)
	}
	parent = testUser(t, a, "parent")
	a.Config.DeepSeekKey = "fixture"
	gen := &fixtureGenerator{}
	a.AI = gen
	if _, err = a.ParentSummary(ctx, parent, student.ID); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(gen.Input, "audit-TEACHER_ONLY") || strings.Contains(gen.Input, "audit-STUDENT_VISIBLE") || !strings.Contains(gen.Input, "audit-PARENT_VISIBLE") {
		t.Fatal("parent provider input contains forbidden data")
	}
	if _, err = a.ParentSummary(ctx, parent, "student2"); err == nil {
		t.Fatal("teacher role replaced parent-child link")
	}
}

func TestSecurityLoginNATAndBoundedUnknownAccounts(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	hash, err := bcrypt.GenerateFromPassword([]byte("security-fixture-password"), bcrypt.MinCost)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE users SET password_hash=$1 WHERE id='student'", string(hash)); err != nil {
		t.Fatal(err)
	}
	for range 110 {
		if _, err = a.Login(ctx, "student", "security-fixture-password", "192.0.2.1"); err != nil {
			t.Fatal("successful NAT logins accumulated failures", err)
		}
	}
	for i := 0; i < 330; i++ {
		if _, err = a.Login(ctx, fmt.Sprintf("unknown-%d", i), "wrong", "192.0.2.2"); err == nil {
			t.Fatal("unknown login succeeded")
		}
	}
	var count int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM login_limits WHERE key LIKE 'account:unknown-%'").Scan(&count); err != nil || count != 0 {
		t.Fatal("unknown state allocated", count, err)
	}
	for range 15 {
		a.Login(ctx, "student", "wrong", "192.0.2.3")
	}
	if _, err = a.Login(ctx, "student", "security-fixture-password", "192.0.2.4"); err == nil {
		t.Fatal("account failure limit bypassed")
	}
	if _, err = a.DB.Exec(ctx, "UPDATE login_limits SET reset_at=now()-interval '1 second'"); err != nil {
		t.Fatal(err)
	}
	if err = a.MaintainSecurityState(ctx); err != nil {
		t.Fatal(err)
	}
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM login_limits").Scan(&count); err != nil || count != 0 {
		t.Fatal("expired keys retained", count, err)
	}
	var wg sync.WaitGroup
	var admitted atomic.Int32
	for range 30 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if a.checkLoginRate(ctx, "student", "192.0.2.5") == nil {
				admitted.Add(1)
			}
		}()
	}
	wg.Wait()
	if admitted.Load() != 15 {
		t.Fatal("concurrent account attempts bypassed limiter", admitted.Load())
	}

}

type securityCountingEmbed struct{ calls atomic.Int32 }

func (e *securityCountingEmbed) Embed(ctx context.Context, s string, b bool) ([]float32, int64, error) {
	e.calls.Add(1)
	return fixtureEmbedder{}.Embed(ctx, s, b)
}
func TestSecurityAIRequestSlotRecoveryWithoutDemoQuota(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	publishFixture(t, a)
	a.Config.DeepSeekKey = "fixture"
	a.Config.GeminiKey = "fixture"
	counter := &securityCountingEmbed{}
	a.Embed = counter
	student := testUser(t, a, "student")
	id, err := a.beginAIRequest(ctx, student, "LEARNING_EXPLANATION")
	if err != nil {
		t.Fatal(err)
	}
	var wg sync.WaitGroup
	errs := make(chan error, 8)
	for range 8 {
		wg.Add(1)
		go func() { defer wg.Done(); _, err := a.Explain(ctx, student, "lesson", "Fixture question"); errs <- err }()
	}
	wg.Wait()
	close(errs)
	for err := range errs {
		var ae *Error
		if !errors.As(err, &ae) || ae.Code != "AI_BUSY" {
			t.Fatal("busy request accepted", err)
		}
	}
	if counter.calls.Load() != 0 {
		t.Fatal("rejected request called provider")
	}
	if _, err = a.DB.Exec(ctx, "UPDATE ai_requests SET created_at=now()-interval '20 minutes' WHERE id=$1", id); err != nil {
		t.Fatal(err)
	}
	reservation, err := a.reserve(ctx, student, "LEARNING_EXPLANATION", "TEST", "fixture", 1000)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE ai_calls SET created_at=now()-interval '20 minutes' WHERE id=$1", reservation); err != nil {
		t.Fatal(err)
	}
	if err = a.MaintainSecurityState(ctx); err != nil {
		t.Fatal(err)
	}
	var state string
	var reserved int64
	if err = a.DB.QueryRow(ctx, "SELECT state FROM ai_calls WHERE id=$1", reservation).Scan(&state); err != nil || state != "UNCERTAIN" {
		t.Fatal("recovery lost uncertain state", err)
	}
	if err = a.DB.QueryRow(ctx, "SELECT reserved FROM ai_budget WHERE id=1").Scan(&reserved); err != nil || reserved != 1000 {
		t.Fatal("recovery refunded uncertain money", err)
	}
	for range 12 {
		next, err := a.beginAIRequest(ctx, student, "LEARNING_EXPLANATION")
		if err != nil {
			t.Fatal(err)
		}
		a.finishAIRequest(next)
	}
	// The former ten-turn limit must not block request or budget admission.
	next, err := a.beginAIRequest(ctx, student, "LEARNING_EXPLANATION")
	if err != nil {
		t.Fatal("obsolete demo quota", err)
	}
	a.finishAIRequest(next)
	for range 12 {
		call, e := a.reserve(ctx, student, "LEARNING_EXPLANATION", "TEST", "fixture", 1)
		if e != nil {
			t.Fatal(e)
		}
		if e = a.settle(call, 1, false, "", nil); e != nil {
			t.Fatal(e)
		}
	}
	if _, e := a.reserve(ctx, student, "LEARNING_EXPLANATION", "TEST", "fixture", a.Config.Budget); e == nil {
		t.Fatal("budget cap removed")
	}

}

func TestSecurityAcademicYearClosure(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	teacher := testUser(t, a, "teacher")
	if err := a.YearAction(ctx, teacher, "fixture-year", "close"); err == nil {
		t.Fatal("teacher closed year")
	}
	in := GradeInput{StudentID: "student", ClassID: "6A", Semester: 1, Title: "Grade fixture", Score: 8, MaxScore: 10}
	if _, err := a.SaveGrade(ctx, teacher, "", in); err != nil {
		t.Fatal(err)
	}
	if _, err := a.SetupChange(ctx, admin, "year-report", setupMap{"yearId": "fixture-year", "reviewed": true}); err != nil {
		t.Fatal(err)
	}
	if err := a.YearAction(ctx, admin, "fixture-year", "close"); err != nil {
		t.Fatal(err)
	}
	if _, err := a.SaveGrade(ctx, teacher, "", in); err == nil {
		t.Fatal("closed year accepted grade")
	}
	if _, err := a.SaveSchoolResource(ctx, admin, "classes", "6A", SchoolInput{Name: "Renamed", Grade: 6, YearID: "fixture-year"}); err == nil {
		t.Fatal("closed class edited")
	}
	if err := a.YearAction(ctx, admin, "fixture-year", "open"); err == nil {
		t.Fatal("closed year reopened")
	}
	if _, err := a.Gradebook(ctx, testUser(t, a, "student"), "student"); err != nil {
		t.Fatal("historical read blocked", err)
	}
	if _, err := a.SaveSchoolResource(ctx, admin, "settings", "school", SchoolInput{Name: "School still editable"}); err != nil {
		t.Fatal("global settings frozen", err)
	}
}

func TestSecurityPreparingYearOpenAndPendingExamClosure(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	year, err := a.SaveSchoolResource(ctx, admin, "years", "", SchoolInput{Name: "Future fixture", StartDate: time.Now().AddDate(0, 1, 0).Format("2006-01-02"), EndDate: time.Now().AddDate(1, 0, 0).Format("2006-01-02")})
	if err != nil {
		t.Fatal(err)
	}
	class, err := a.SaveSchoolResource(ctx, admin, "classes", "", SchoolInput{Name: "6Z", Grade: 6, YearID: year})
	if err != nil {
		t.Fatal(err)
	}
	if err = a.SetClassSubjects(ctx, admin, class, []string{"TIN6"}); err != nil {
		t.Fatal(err)
	}
	if err = a.Assign(ctx, admin, AssignmentInput{UserID: "teacher", Role: "TEACHER", Subject: "TIN6", ClassID: class}, false); err != nil {
		t.Fatal(err)
	}
	teacher := testUser(t, a, "teacher")
	in := AssessmentInput{Title: "Future test fixture", ClassID: class, Duration: 60, Questions: []domain.Question{{UnitID: "unit", Stem: "Choose one", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Weight: 1, Difficulty: "EASY"}}}
	if _, err = a.SaveAssessment(ctx, teacher, "", in); err == nil {
		t.Fatal("preparing year accepted academic work")
	}
	if _, err = a.DB.Exec(ctx, `UPDATE academic_years SET status='PREPARING' WHERE id='fixture-year'`); err != nil {
		t.Fatal(err)
	}
	if err = a.YearAction(ctx, admin, year, "open"); err != nil {
		t.Fatal(err)
	}
	aid, err := a.SaveAssessment(ctx, teacher, "", in)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.PublishAssessment(ctx, teacher, aid); err != nil {
		t.Fatal(err)
	}
	sid, err := a.OpenSession(ctx, teacher, aid)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.SetupChange(ctx, admin, "year-report", setupMap{"yearId": year, "reviewed": true}); err != nil {
		t.Fatal(err)
	}
	if err = a.YearAction(ctx, admin, year, "close"); err == nil {
		t.Fatal("year with waiting exam closed")
	}
	if err = a.SessionAction(ctx, teacher, sid, "start"); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, teacher, sid, "close"); err != nil {
		t.Fatal(err)
	}
	if err = a.YearAction(ctx, admin, year, "close"); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, teacher, sid, "release"); err == nil {
		t.Fatal("closed year published result")
	}
	if _, err = a.Assessment(ctx, teacher, aid); err != nil {
		t.Fatal("closed year read failed", err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE academic_years SET start_date='2000-01-01',end_date='2001-01-01' WHERE id='fixture-year'"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveGrade(ctx, teacher, "", GradeInput{StudentID: "student", ClassID: "6A", Semester: 1, Title: "Old year", Score: 8, MaxScore: 10}); err == nil {
		t.Fatal("past calendar year accepted grade")
	}
}

func TestSecurityRuntimeDatabaseRole(t *testing.T) {
	url := os.Getenv("TEST_RUNTIME_DATABASE_URL")
	if url == "" {
		t.Skip("requires separately provisioned non-administrative runtime DB")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	a := &App{DB: pool}
	if err = a.VerifyRuntimeRole(ctx); err != nil {
		t.Fatal(err)
	}
	for _, sql := range []string{"SELECT count(*) FROM schema_migrations", "UPDATE audit_logs SET action='forbidden' WHERE false", "CREATE TABLE public.runtime_forbidden_probe(id int)"} {
		tx, err := pool.Begin(ctx)
		if err != nil {
			t.Fatal(err)
		}
		_, err = tx.Exec(ctx, sql)
		tx.Rollback(ctx)
		if err == nil {
			t.Fatal("runtime privileged operation accepted", sql)
		}
	}
	var count int
	if err = pool.QueryRow(ctx, "SELECT count(*) FROM users").Scan(&count); err != nil {
		t.Fatal("runtime cannot read application data", err)
	}
}
