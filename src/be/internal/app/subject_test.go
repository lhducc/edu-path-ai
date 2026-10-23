package app

import (
	"context"
	"edupath/internal/domain"
	"testing"
)

func TestSubjectIsolationAcrossKnowledgeAssessmentAndProfile(t *testing.T) {
	a := testApp(t)
	publishFixture(t, a)
	ctx := context.Background()
	if _, err := a.DB.Exec(ctx, `INSERT INTO subjects VALUES('school','TOAN6','Toán'); INSERT INTO class_subjects VALUES('6A','school','TOAN6'); INSERT INTO assignments VALUES('teacher','TEACHER','TOAN6','6A','school'),('student','STUDENT','TOAN6','6A','school'),('head','SUBJECT_HEAD','TOAN6','6A','school')`); err != nil {
		t.Fatal(err)
	}
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	head := testUser(t, a, "head")
	mathTeacher := teacher
	mathTeacher.ActiveSubject = "TOAN6"
	mathStudent := student
	mathStudent.ActiveSubject = "TOAN6"
	mathHead := head
	mathHead.ActiveSubject = "TOAN6"
	mathAdmin := budgetAdmin(t, a)
	mathAdmin.ActiveSubject = "TOAN6"
	lesson, err := a.CreateLesson(ctx, mathAdmin, LessonInput{Title: "Math fixture", Chapter: "Fixture", Position: 1, Units: []string{"Math unit"}})
	if err != nil {
		t.Fatal(err)
	}
	units, err := Rows(ctx, a.DB, "SELECT id FROM knowledge_units WHERE lesson_id=$1", lesson)
	if err != nil {
		t.Fatal(err)
	}
	unit := stringValue(units[0], "id")
	vector := make([]float32, 768)
	vector[0] = 1
	if _, err = a.DB.Exec(ctx, `INSERT INTO knowledge_versions(id,school_id,subject,title,book_series,publisher,version_label,filename,checksum,status,uploaded_by) VALUES('math-source','school','TOAN6','Math fixture','Fixture','Fixture','v1','fixture.pdf','math-hash','READY_FOR_REVIEW','head')`); err != nil {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, `INSERT INTO chunks(id,version_id,page,position,content,embedding,embedding_model) VALUES('math-chunk','math-source',1,0,'Math source fixture',$1::vector,'fixture-model')`, Vector(vector)); err != nil {
		t.Fatal(err)
	}
	if err = a.MapChunk(ctx, mathHead, "math-chunk", "lesson"); err == nil {
		t.Fatal("mapped source to other subject")
	}
	if err = a.MapChunk(ctx, mathHead, "math-chunk", lesson); err != nil {
		t.Fatal(err)
	}
	if err = a.BookAction(ctx, head, "math-source", "publish"); err == nil {
		t.Fatal("published source from wrong context")
	}
	if err = a.BookAction(ctx, mathHead, "math-source", "submit"); err != nil {
		t.Fatal(err)
	}
	if err = a.BookAction(ctx, mathAdmin, "math-source", "publish"); err != nil {
		t.Fatal(err)
	}
	var tinActive bool
	if err = a.DB.QueryRow(ctx, "SELECT active FROM knowledge_versions WHERE id='published'").Scan(&tinActive); err != nil || !tinActive {
		t.Fatal("other subject was archived", err)
	}
	a.Config.GeminiKey = "fixture"
	a.Embed = fixtureEmbedder{}
	if _, err = a.Search(ctx, mathStudent, "lesson", "query"); err == nil {
		t.Fatal("cross-subject retrieval")
	}
	retrieved, err := a.Search(ctx, mathStudent, lesson, "query")
	if err != nil || len(retrieved) != 1 || retrieved[0].ID != "math-chunk" {
		t.Fatal(retrieved, err)
	}
	curriculum, err := a.Curriculum(ctx, mathStudent)
	if err != nil || len(curriculum) != 1 || curriculum[0]["id"] != lesson {
		t.Fatal("mixed curriculum", curriculum, err)
	}
	if _, err = a.Lesson(ctx, mathStudent, "lesson"); err == nil {
		t.Fatal("read other subject lesson")
	}
	in := AssessmentInput{Title: "Math assessment", ClassID: "6A", Duration: 60, Questions: []domain.Question{{UnitID: "unit", Stem: "Choose one", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Weight: 1, Difficulty: "EASY"}}}
	if _, err = a.SaveAssessment(ctx, mathTeacher, "", in); err == nil {
		t.Fatal("cross-subject question unit")
	}
	in.Questions[0].UnitID = unit
	assessment, err := a.SaveAssessment(ctx, mathTeacher, "", in)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.Assessment(ctx, teacher, assessment); err == nil {
		t.Fatal("read assessment in wrong subject context")
	}
	if err = a.PublishAssessment(ctx, mathTeacher, assessment); err != nil {
		t.Fatal(err)
	}
	session, err := a.OpenSession(ctx, mathTeacher, assessment)
	if err != nil {
		t.Fatal(err)
	}
	room, err := a.Session(ctx, mathTeacher, session)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(room, "join_code")); err == nil {
		t.Fatal("joined with wrong subject")
	}
	if _, err = a.Join(ctx, mathStudent, stringValue(room, "join_code")); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, mathTeacher, session, "start"); err != nil {
		t.Fatal(err)
	}
	qs, err := questions(ctx, a.DB, assessment)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.SaveAnswer(ctx, student, session, qs[0].ID, AnswerInput{Choice: 0, Revision: 1}); err == nil {
		t.Fatal("saved from wrong subject")
	}
	if err = a.SaveAnswer(ctx, mathStudent, session, qs[0].ID, AnswerInput{Choice: 0, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	if err = a.Submit(ctx, mathStudent, session); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, mathTeacher, session, "close"); err != nil {
		t.Fatal(err)
	}
	if err = a.SessionAction(ctx, mathTeacher, session, "release"); err != nil {
		t.Fatal(err)
	}
	analytics, err := a.Analytics(ctx, mathTeacher, session)
	if err != nil {
		t.Fatal(err)
	}
	perQuestion := analytics["questions"].([]map[string]any)
	if len(perQuestion) != 1 || intValue(perQuestion[0], "submissions") != 1 || intValue(perQuestion[0], "correct_count") != 1 {
		t.Fatal("question statistics incorrect", perQuestion)
	}
	if _, err = a.Analytics(ctx, mathStudent, session); err == nil {
		t.Fatal("student accessed teacher analytics")
	}
	if err = a.Comment(ctx, teacher, CommentInput{StudentID: "student", Body: "Informatics comment", Visibility: "STUDENT_AND_PARENT_VISIBLE"}); err != nil {
		t.Fatal(err)
	}
	if err = a.Comment(ctx, mathTeacher, CommentInput{StudentID: "student", Body: "Math comment", Visibility: "STUDENT_AND_PARENT_VISIBLE"}); err != nil {
		t.Fatal(err)
	}
	mathProfile, err := a.Profile(ctx, mathStudent, "student")
	if err != nil {
		t.Fatal(err)
	}
	tinProfile, err := a.Profile(ctx, student, "student")
	if err != nil {
		t.Fatal(err)
	}
	if len(mathProfile["results"].([]map[string]any)) != 1 || len(tinProfile["results"].([]map[string]any)) != 0 {
		t.Fatal("mixed results")
	}
	if len(mathProfile["mastery"].([]map[string]any)) != 1 || len(tinProfile["mastery"].([]map[string]any)) != 0 {
		t.Fatal("mixed mastery")
	}
	for _, pair := range []struct {
		profile map[string]any
		body    string
	}{{mathProfile, "Math comment"}, {tinProfile, "Informatics comment"}} {
		comments := pair.profile["comments"].([]map[string]any)
		if len(comments) != 1 || comments[0]["body"] != pair.body {
			t.Fatal("mixed comments", comments)
		}
	}
}
