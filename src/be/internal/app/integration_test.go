package app

import (
	"context"
	"fmt"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"edupath/db"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

func testApp(t *testing.T) *App {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("set TEST_DATABASE_URL to an isolated test database")
	}
	ctx := context.Background()
	base, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	schema := "test_" + ID()
	if _, err = base.Exec(ctx, "CREATE SCHEMA "+pgx.Identifier{schema}.Sanitize()); err != nil {
		t.Fatal(err)
	}
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		t.Fatal(err)
	}
	cfg.ConnConfig.RuntimeParams["search_path"] = schema + ",public"
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		pool.Close()
		base.Exec(context.Background(), "DROP SCHEMA "+pgx.Identifier{schema}.Sanitize()+" CASCADE")
		base.Close()
	})
	if err = db.Migrate(ctx, pool); err != nil {
		t.Fatal(err)
	}
	a := &App{DB: pool, Config: Config{Budget: 10000, InputPrice: 300000, OutputPrice: 1200000, EmbeddingPrice: 200000}}
	if err = a.InitBudget(ctx); err != nil {
		t.Fatal(err)
	}
	_, err = pool.Exec(ctx, `INSERT INTO schools VALUES('school','Test'),('other','Other'); INSERT INTO subjects(school_id,code,name) VALUES('school','TIN6','Tin học 6'),('other','TIN6','Tin học 6'); INSERT INTO academic_years(id,school_id,name,start_date,end_date,status) VALUES('fixture-year','school','Fixture year',CURRENT_DATE-1,CURRENT_DATE+365,'ACTIVE'),('other-year','other','Other fixture',CURRENT_DATE-1,CURRENT_DATE+365,'ACTIVE'); INSERT INTO classes VALUES('6A','school','6A',6),('6B','school','6B',6),('other-class','other','6A',6); INSERT INTO users(id,school_id,username,name,password_hash) VALUES('teacher','school','teacher','Teacher','unused'),('student','school','student','Student','unused'),('student2','school','student2','Student 2','unused'),('parent','school','parent','Parent','unused'),('head','school','head','Subject Head','unused'); INSERT INTO assignments(user_id,role,class_id,school_id) VALUES('teacher','TEACHER','6A','school'),('student','STUDENT','6A','school'),('student2','STUDENT','6B','school'),('parent','PARENT','6A','school'),('head','SUBJECT_HEAD','6A','school'); INSERT INTO parent_links VALUES('parent','student','school'); INSERT INTO lessons(id,school_id,chapter,title,position) VALUES('lesson','school','Chapter','Lesson',1); INSERT INTO knowledge_units VALUES('unit','lesson','Unit')`)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = pool.Exec(ctx, `UPDATE classes SET academic_year_id=CASE WHEN school_id='school' THEN 'fixture-year' ELSE 'other-year' END; INSERT INTO class_subjects SELECT DISTINCT class_id,school_id,subject FROM assignments WHERE role IN ('STUDENT','TEACHER'); INSERT INTO enrollments(id,school_id,student_id,class_id) SELECT 'fixture-'||user_id,school_id,user_id,min(class_id) FROM assignments WHERE role='STUDENT' GROUP BY user_id,school_id`); err != nil {
		t.Fatal(err)
	}
	return a
}
func testUser(t *testing.T, a *App, id string) domain.User {
	t.Helper()
	u, err := a.User(context.Background(), id)
	if err != nil {
		t.Fatal(err)
	}
	return u
}
func TestIntegrationExamOwnershipReleaseAndIdempotency(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	other := testUser(t, a, "student2")
	parent := testUser(t, a, "parent")
	in := AssessmentInput{Title: "Test assessment", ClassID: "6A", Duration: 60, Questions: []domain.Question{{UnitID: "unit", Stem: "Choose an answer", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Weight: 1, Difficulty: "EASY"}}}
	id, err := a.SaveAssessment(ctx, teacher, "", in)
	if err != nil {
		t.Fatal(err)
	}
	in.ClassID = "6B"
	if _, err = a.SaveAssessment(ctx, teacher, "", in); err == nil {
		t.Fatal("teacher accessed other class")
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
	code := stringValue(session, "join_code")
	if _, err = a.Join(ctx, other, code); err == nil {
		t.Fatal("foreign class joined")
	}
	if _, err = a.Join(ctx, student, code); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, code); err != nil {
		t.Fatal("duplicate join not idempotent", err)
	}
	waiting, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	if _, ok := waiting["questions"]; ok {
		t.Fatal("questions leaked before start")
	}
	if err = a.SessionAction(ctx, teacher, sid, "start"); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, teacher, sid, "start"); err != nil {
		t.Fatal("duplicate start", err)
	}
	full, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	q := full["questions"].([]map[string]any)[0]
	if _, ok := q["correct"]; ok {
		t.Fatal("answer leaked")
	}
	qid := q["id"].(string)
	if err = a.SaveAnswer(ctx, student, sid, qid, AnswerInput{Choice: 0, Revision: 2}); err != nil {
		t.Fatal(err)
	}
	if err = a.SaveAnswer(ctx, student, sid, qid, AnswerInput{Choice: 3, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal(err)
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal("duplicate submission", err)
	}
	if err = a.SaveAnswer(ctx, student, sid, qid, AnswerInput{Choice: 2, Revision: 3}); err == nil {
		t.Fatal("changed submitted answer")
	}
	p, err := a.Profile(ctx, parent, "student")
	if err != nil {
		t.Fatal(err)
	}
	if len(p["results"].([]map[string]any)) != 0 || len(p["mastery"].([]map[string]any)) != 0 {
		t.Fatal("unreleased result leaked")
	}
	if _, err = a.Profile(ctx, parent, "student2"); err == nil {
		t.Fatal("unlinked child accessed")
	}
	if _, err = a.Profile(ctx, other, "student"); err == nil {
		t.Fatal("cross student access")
	}
	if err = a.SessionAction(ctx, teacher, sid, "close"); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, teacher, sid, "release"); err != nil {
		t.Fatal(err)
	}
	p, err = a.Profile(ctx, parent, "student")
	if err != nil {
		t.Fatal(err)
	}
	results := p["results"].([]map[string]any)
	if len(results) != 1 || intValue(results[0], "score") != 1 {
		t.Fatal(results)
	}
	var evidence int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM mastery_evidence").Scan(&evidence); err != nil || evidence != 1 {
		t.Fatal("duplicate evidence", evidence, err)
	}
	full, err = a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	assertStudentExamHasNoKey(t, full)
	if result := full["result"].(studentExamResult); result.Correct != 1 || len(result.Questions) != 0 {
		t.Fatal("released grading result missing", result)
	}
}
func TestIntegrationAtomicBudget(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u := testUser(t, a, "teacher")
	var success atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := a.reserve(ctx, u, ID(), "TEST", "test", 1000)
			if err == nil {
				success.Add(1)
			}
		}()
	}
	wg.Wait()
	if success.Load() != 10 {
		t.Fatal("incorrect concurrent reservation", success.Load())
	}
	var spent, reserved int64
	if err := a.DB.QueryRow(ctx, "SELECT spent,reserved FROM ai_budget WHERE id=1").Scan(&spent, &reserved); err != nil {
		t.Fatal(err)
	}
	if spent != 0 || reserved != 10000 {
		t.Fatal(spent, reserved)
	}
}
func TestIntegrationGovernanceAndPathReview(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	head := testUser(t, a, "head")
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	if _, err := a.DB.Exec(ctx, "INSERT INTO knowledge_versions(id,school_id,title,book_series,publisher,version_label,filename,checksum,status,uploaded_by) VALUES('v','school','Book','Kết nối tri thức với cuộc sống','Publisher','v1','book.pdf','hash','PROCESSING_FAILED','head')"); err != nil {
		t.Fatal(err)
	}
	if err := a.BookAction(ctx, head, "v", "publish"); err == nil {
		t.Fatal("failed source published")
	}
	if err := a.BookAction(ctx, teacher, "v", "retry"); err == nil {
		t.Fatal("teacher governed knowledge")
	}
	input := PathInput{StudentID: "student", Summary: "Review the concept"}
	input.Items = append(input.Items, struct {
		LessonID string `json:"lessonId"`
		UnitID   string `json:"unitId"`
		Title    string `json:"title"`
		Reason   string `json:"reason"`
	}{"lesson", "unit", "Review lesson", "Assessment evidence"})
	id, err := a.CreatePath(ctx, teacher, input)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.PathAction(ctx, student, id, "start"); err == nil {
		t.Fatal("unreviewed path started")
	}
	if err = a.PathAction(ctx, teacher, id, "approve"); err == nil {
		t.Fatal("unpublished lesson assigned")
	}
	if err = a.Comment(ctx, teacher, CommentInput{StudentID: "student", Body: "Private note", Visibility: "TEACHER_ONLY"}); err != nil {
		t.Fatal(err)
	}
	p, err := a.Profile(ctx, testUser(t, a, "parent"), "student")
	if err != nil {
		t.Fatal(err)
	}
	if len(p["comments"].([]map[string]any)) != 0 {
		t.Fatal("private note leaked")
	}
}
func TestCostReservationBounds(t *testing.T) {
	if domain.Cost(100, 800, 300000, 1200000) < domain.Cost(100, 100, 300000, 1200000) {
		t.Fatal("invalid cap")
	}
	_ = time.Second
}

func TestIntegrationFortyStudentsSubmitTogether(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	in := AssessmentInput{Title: "Class 40 concurrent", ClassID: "6A", Duration: 60, Questions: []domain.Question{{UnitID: "unit", Stem: "Choose one answer", Choices: []string{"a", "b", "c", "d"}, Correct: 1, Weight: 1, Difficulty: "EASY"}}}
	assessment, err := a.SaveAssessment(ctx, teacher, "", in)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.PublishAssessment(ctx, teacher, assessment); err != nil {
		t.Fatal(err)
	}
	session, err := a.OpenSession(ctx, teacher, assessment)
	if err != nil {
		t.Fatal(err)
	}
	s, err := a.Session(ctx, teacher, session)
	if err != nil {
		t.Fatal(err)
	}
	students := make([]domain.User, 40)
	for i := range students {
		id := fmt.Sprintf("load-%d", i)
		if _, err = a.DB.Exec(ctx, "INSERT INTO users(id,school_id,username,name,password_hash) VALUES($1,'school',$1,$1,'unused')", id); err != nil {
			t.Fatal(err)
		}
		if _, err = a.DB.Exec(ctx, "INSERT INTO assignments(user_id,role,class_id,school_id) VALUES($1,'STUDENT','6A','school')", id); err != nil {
			t.Fatal(err)
		}
		students[i] = testUser(t, a, id)
		if _, err = a.Join(ctx, students[i], stringValue(s, "join_code")); err != nil {
			t.Fatal(err)
		}
	}
	if err = a.SessionAction(ctx, teacher, session, "start"); err != nil {
		t.Fatal(err)
	}
	qs, err := questions(ctx, a.DB, assessment)
	if err != nil {
		t.Fatal(err)
	}
	start := time.Now()
	errs := make(chan error, 40)
	var wg sync.WaitGroup
	for _, u := range students {
		wg.Add(1)
		go func(u domain.User) {
			defer wg.Done()
			if err := a.SaveAnswer(ctx, u, session, qs[0].ID, AnswerInput{Choice: 1, Revision: 1}); err != nil {
				errs <- err
				return
			}
			errs <- a.Submit(ctx, u, session)
		}(u)
	}
	wg.Wait()
	close(errs)
	for err := range errs {
		if err != nil {
			t.Fatal(err)
		}
	}
	var count, total int
	if err = a.DB.QueryRow(ctx, "SELECT count(*),sum(score) FROM participants WHERE session_id=$1 AND submitted_at IS NOT NULL", session).Scan(&count, &total); err != nil {
		t.Fatal(err)
	}
	if count != 40 || total != 40 {
		t.Fatal(count, total)
	}
	t.Logf("40 concurrent save+submit: %s (local functional check, not production capacity proof)", time.Since(start))
}

type fixtureEmbedder struct{}

func (fixtureEmbedder) Embed(context.Context, string, bool) ([]float32, int64, error) {
	v := make([]float32, 768)
	v[0] = 1
	return v, 10, nil
}

type fixtureGenerator struct{ Input string }

func (f *fixtureGenerator) Generate(_ context.Context, _ string, input string, _ int) (string, Usage, error) {
	f.Input = input
	return `{"summary":"Ôn lại nội dung đã đánh giá","items":[{"lessonId":"lesson","unitId":"unit","title":"Đọc lại bài học","reason":"Củng cố từ bằng chứng bài làm"}]}`, Usage{100, 100}, nil
}
func publishFixture(t *testing.T, a *App) {
	t.Helper()
	ctx := context.Background()
	a.Config.EmbeddingModel = "fixture-model"
	v := make([]float32, 768)
	v[0] = 1
	_, err := a.DB.Exec(ctx, "INSERT INTO knowledge_versions(id,school_id,title,book_series,publisher,version_label,filename,checksum,status,active,uploaded_by) VALUES('published','school','Test fixture','Fixture','Fixture','v1','fixture.pdf','published-hash','PUBLISHED',true,'head'); INSERT INTO knowledge_versions(id,school_id,title,book_series,publisher,version_label,filename,checksum,status,uploaded_by) VALUES('draft','school','Unpublished','Fixture','Fixture','v2','fixture.pdf','draft-hash','READY_FOR_REVIEW','head')")
	if err != nil {
		t.Fatal(err)
	}
	for _, version := range []string{"published", "draft"} {
		if _, err = a.DB.Exec(ctx, "INSERT INTO chunks(id,version_id,lesson_id,page,position,content,embedding,embedding_model) VALUES($1,$2,'lesson',1,0,$3,$4::vector,'fixture-model')", version+"-chunk", version, "Fixture content "+version, Vector(v)); err != nil {
			t.Fatal(err)
		}
	}
}
func TestIntegrationRAGOnlyPublishedAuthorizedMatchingModel(t *testing.T) {
	a := testApp(t)
	publishFixture(t, a)
	a.Config.GeminiKey = "fixture"
	a.Embed = fixtureEmbedder{}
	u := testUser(t, a, "student")
	r, err := a.Search(context.Background(), u, "lesson", "query")
	if err != nil {
		t.Fatal(err)
	}
	if len(r) != 1 || r[0].ID != "published-chunk" {
		t.Fatal("unpublished source retrieved", r)
	}
	a.Config.EmbeddingModel = "different-model"
	if _, err = a.Search(context.Background(), u, "lesson", "query"); err == nil {
		t.Fatal("mixed embedding models")
	}
	u.SchoolID = "other"
	if _, err = a.Search(context.Background(), u, "lesson", "query"); err == nil {
		t.Fatal("cross school retrieval")
	}
}
func TestIntegrationFullImprovementAndReassessment(t *testing.T) {
	for _, course := range []struct {
		subject string
		grade   int
	}{{"TIN6", 6}, {"TOAN6", 6}, {"TIN6", 7}} {
		t.Run(fmt.Sprintf("%s/grade%d", course.subject, course.grade), func(t *testing.T) { fullImprovementLoop(t, course.subject, course.grade) })
	}
}
func fullImprovementLoop(t *testing.T, subject string, grade int) {
	a := testApp(t)
	publishFixture(t, a)
	ctx := context.Background()
	if subject != "TIN6" {
		if _, err := a.DB.Exec(ctx, "INSERT INTO subjects(school_id,code,name) VALUES('school',$1,'Additional subject fixture')", subject); err != nil {
			t.Fatal(err)
		}
		for _, q := range []string{"UPDATE lessons SET subject=$1", "UPDATE knowledge_versions SET subject=$1", "UPDATE assignments SET subject=$1", "UPDATE class_subjects SET subject=$1 WHERE school_id='school'"} {
			if _, err := a.DB.Exec(ctx, q, subject); err != nil {
				t.Fatal(err)
			}
		}
	}
	if grade != 6 {
		for _, q := range []string{"UPDATE lessons SET grade=$1", "UPDATE knowledge_versions SET grade=$1", "UPDATE classes SET grade=$1 WHERE school_id='school'"} {
			if _, err := a.DB.Exec(ctx, q, grade); err != nil {
				t.Fatal(err)
			}
		}
	}
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	teacher.ActiveSubject = subject
	student.ActiveSubject = subject
	teacher.ActiveGrade = grade
	student.ActiveGrade = grade
	newSession := func(title string) string {
		t.Helper()
		id, err := a.SaveAssessment(ctx, teacher, "", AssessmentInput{Title: title, ClassID: "6A", Duration: 60, Questions: []domain.Question{{UnitID: "unit", Stem: "Choose one answer", Choices: []string{"a", "b", "c", "d"}, Correct: 1, Weight: 1, Difficulty: "EASY"}}})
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
		return sid
	}
	take := func(sid string, choice int) {
		t.Helper()
		m, err := a.Session(ctx, teacher, sid)
		if err != nil {
			t.Fatal(err)
		}
		if _, err = a.Join(ctx, student, stringValue(m, "join_code")); err != nil {
			t.Fatal(err)
		}
		if err = a.SessionAction(ctx, teacher, sid, "start"); err != nil {
			t.Fatal(err)
		}
		qs, err := questions(ctx, a.DB, stringValue(m, "assessment_id"))
		if err != nil {
			t.Fatal(err)
		}
		if err = a.SaveAnswer(ctx, student, sid, qs[0].ID, AnswerInput{Choice: choice, Revision: 1}); err != nil {
			t.Fatal(err)
		}
		if err = a.Submit(ctx, student, sid); err != nil {
			t.Fatal(err)
		}
		if err = a.SessionAction(ctx, teacher, sid, "close"); err != nil {
			t.Fatal(err)
		}
		if err = a.SessionAction(ctx, teacher, sid, "release"); err != nil {
			t.Fatal(err)
		}
	}
	take(newSession("Baseline"), 0)
	gen := &fixtureGenerator{}
	a.AI = gen
	a.Config.DeepSeekKey = "fixture"
	a.Config.DeepSeekModel = "fixture-model"
	proposal, err := a.ProposePath(ctx, teacher, "student")
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(gen.Input, "Student 2") || strings.Contains(gen.Input, `"name"`) {
		t.Fatal("unneeded identity sent")
	}
	draft := proposal["draft"].(PathInput)
	draft.ArtifactID = proposal["artifactId"].(string)
	path, err := a.CreatePath(ctx, teacher, draft)
	if err != nil {
		t.Fatal(err)
	}
	draft.Summary = "Teacher edited goal"
	if err = a.EditPath(ctx, teacher, path, draft); err != nil {
		t.Fatal(err)
	}
	if err = a.PathAction(ctx, teacher, path, "approve"); err != nil {
		t.Fatal(err)
	}
	if err = a.PathAction(ctx, student, path, "start"); err != nil {
		t.Fatal(err)
	}
	items, err := Rows(ctx, a.DB, "SELECT id FROM path_items WHERE path_id=$1", path)
	if err != nil {
		t.Fatal(err)
	}
	for _, item := range items {
		if err = a.CompleteItem(ctx, student, stringValue(item, "id")); err != nil {
			t.Fatal(err)
		}
	}
	if err = a.PathAction(ctx, student, path, "reassessment"); err != nil {
		t.Fatal(err)
	}
	sid := newSession("Reassessment")
	if err = a.LinkReassessment(ctx, teacher, path, sid); err != nil {
		t.Fatal(err)
	}
	take(sid, 1)
	p, err := One(ctx, a.DB, "SELECT status,proposed_artifact_id FROM learning_paths WHERE id=$1", path)
	if err != nil || p["status"] != "COMPLETED" || p["proposed_artifact_id"] != draft.ArtifactID {
		t.Fatal(p, err)
	}
	profile, err := a.Profile(ctx, student, "student")
	if err != nil {
		t.Fatal(err)
	}
	if len(profile["results"].([]map[string]any)) != 2 {
		t.Fatal("new evidence missing")
	}
	var earned, possible int
	if err = a.DB.QueryRow(ctx, "SELECT sum(earned),sum(possible) FROM mastery_evidence WHERE student_id='student'").Scan(&earned, &possible); err != nil || earned != 1 || possible != 2 {
		t.Fatal(earned, possible, err)
	}
}
