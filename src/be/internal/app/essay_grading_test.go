package app

import (
	"context"
	"edupath/internal/domain"
	"strings"
	"sync"
	"testing"
)

func TestEssayWaitsForTeacherAndManualGradingIsScopedAuditedAndRevisioned(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, teacher, "TEST")
	d.Questions = d.Questions[:1]
	d.Questions[0].Weight = 7
	d.Questions = append(d.Questions, domain.Question{Kind: domain.EssayQuestion, UnitID: "unit", Stem: "Giải thích cách xử lí thông tin", Choices: []string{}, Weight: 3, Difficulty: "EASY", Rubric: "Nêu đầu vào, thao tác xử lí và đầu ra."})
	d.ScoringMode = "POINTS_10"
	d.Reviewed = true
	d, err := a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	practice := d
	practice.ID = ""
	practice.IntendedUse = "PRACTICE"
	practice.ScoringMode = "WEIGHTED"
	if _, err = a.SaveQuizDeck(ctx, teacher, practice); err == nil {
		t.Fatal("essay delivered as immediate practice")
	}
	if _, err = a.SaveBank(ctx, teacher, "", BankInput{ClassID: "6A", Question: d.Questions[1]}); err != nil {
		t.Fatal("shared teacher bank rejected essay", err)
	}
	plan, err := a.CreateClassroomTest(ctx, teacher, testInput(d))
	if err != nil {
		t.Fatal(err)
	}
	room := roomFromPlan(t, plan)
	pid, sid := stringValue(plan, "id"), stringValue(room, "id")
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(room, "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	session, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	qs, err := questions(ctx, a.DB, stringValue(session, "assessment_id"))
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(JSON(session["questions"])), "rubric") {
		t.Fatal("taking leaked rubric")
	}
	if err = a.SaveAnswer(ctx, student, sid, qs[0].ID, AnswerInput{Choice: qs[0].Correct, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	response := domain.QuestionResponse{Text: "<script>Không thực thi mã; bài làm là dữ liệu.</script>"}
	if err = a.SaveAnswer(ctx, student, sid, qs[1].ID, AnswerInput{Response: &response, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	if err = a.Submit(ctx, student, sid); err != nil {
		t.Fatal(err)
	}
	session, err = a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	if session["score"] != nil || numberValue(session["auto_score"]) != 7 || numberValue(session["auto_max_score"]) != 7 || intValue(session, "pending_count") != 1 {
		t.Fatal("pending became final or zero", session["score"], session["auto_score"], session["pending_count"])
	}
	result := session["result"].(studentExamResult)
	if result.Pending != 1 || result.Correct != 1 || len(result.Questions) != 0 {
		t.Fatal("pending aggregate/privacy", result)
	}
	score := 0.0
	input := EssayGradeInput{Score: &score}
	if _, err = a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[1].ID, input); err == nil {
		t.Fatal("grading while test still running")
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	var state string
	if err = a.DB.QueryRow(ctx, "SELECT state FROM test_sessions WHERE id=$1", sid).Scan(&state); err != nil || state != "GRADING" {
		t.Fatal("closed pending session finalized", state, err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "CLOSE"); err != nil {
		t.Fatal("collection retry failed while waiting for grades", err)
	}
	for _, action := range []string{"RELEASE", "ALLOW_REVIEW"} {
		if _, err = a.ClassroomAction(ctx, teacher, pid, sid, action); err == nil {
			t.Fatal("pending result released", action)
		}
	}
	if err = setupNoOpenExams(ctx, a.DB, "6A"); err == nil {
		t.Fatal("pending grading ignored by class write guard")
	}
	if _, err = a.DB.Exec(ctx, "UPDATE academic_years SET status='CLOSED' WHERE id='fixture-year'"); err == nil {
		t.Fatal("closed year with pending grading")
	}
	if _, err = a.EssayGrading(ctx, student, sid); err == nil {
		t.Fatal("student accessed teacher rubric/grades")
	}
	if _, err = a.SaveEssayGrade(ctx, student, sid, student.ID, qs[1].ID, input); err == nil {
		t.Fatal("student graded self")
	}
	if _, err = a.SaveEssayGrade(ctx, teacher, sid, "student2", qs[1].ID, input); err == nil {
		t.Fatal("foreign student graded")
	}
	if _, err = a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[0].ID, input); err == nil {
		t.Fatal("auto question manually overwritten")
	}
	if _, err = a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[1].ID, EssayGradeInput{}); err == nil {
		t.Fatal("omitted score became zero")
	}
	excess := 3.1
	if _, err = a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[1].ID, EssayGradeInput{Score: &excess}); err == nil {
		t.Fatal("out of range accepted")
	}
	grading, err := a.EssayGrading(ctx, teacher, sid)
	if err != nil || len(grading["questions"].([]domain.Question)) != 1 {
		t.Fatal("teacher queue", err)
	}
	saved, err := a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[1].ID, input)
	if err != nil || intValue(saved, "pending_count") != 0 || numberValue(saved["score"]) != 7 {
		t.Fatal("explicit zero lost", saved, err)
	}
	if _, err = a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[1].ID, input); err == nil {
		t.Fatal("stale grade overwritten")
	}
	score = 2.5
	input.Revision = 1
	input.Comment = "Đã nêu đúng hai ý, cần làm rõ đầu ra."
	saved, err = a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[1].ID, input)
	if err != nil || numberValue(saved["score"]) != 9.5 {
		t.Fatal("teacher revision final", saved, err)
	}
	report, err := a.ClassroomTest(ctx, teacher, pid)
	if err != nil {
		t.Fatal(err)
	}
	people := roomFromPlan(t, report)["participants"].([]map[string]any)
	var reported bool
	for _, person := range people {
		if person["id"] == student.ID {
			grades := person["essayGrades"].(map[string]any)
			reported = numberValue(person["score"]) == 9.5 && len(grades) == 1 && numberValue(person["autoScore"]) == 7
		}
	}
	if !reported {
		t.Fatal("teacher report lost manual grades")
	}
	var earned float64
	if err = a.DB.QueryRow(ctx, "SELECT earned FROM mastery_evidence WHERE session_id=$1 AND student_id=$2 AND question_id=$3", sid, student.ID, qs[1].ID).Scan(&earned); err != nil || earned != 2.5 {
		t.Fatal("manual mastery", earned, err)
	}
	session, err = a.Session(ctx, student, sid)
	if err != nil || session["score"] == nil || session["result"].(studentExamResult).Pending != 0 {
		t.Fatal("final result stayed pending", err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "RELEASE"); err != nil {
		t.Fatal(err)
	}
	input.Revision = 2
	if _, err = a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[1].ID, input); err == nil {
		t.Fatal("published grade changed")
	}
	var audits int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE entity_id=$1 AND action='ESSAY_GRADE_SAVED'", sid).Scan(&audits); err != nil || audits != 2 {
		t.Fatal("grading audit", audits, err)
	}
}

func TestAllEssayPendingAndConcurrentGradesDoNotInventZeroOrOverwrite(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	d := classroomDeck(t, a, teacher, "TEST")
	d.ScoringMode = "POINTS_10"
	d.Questions = []domain.Question{{Kind: domain.EssayQuestion, UnitID: "unit", Stem: "Giải thích đầu vào", Choices: []string{}, Weight: 4, Difficulty: "EASY"}, {Kind: domain.EssayQuestion, UnitID: "unit", Stem: "Giải thích đầu ra", Choices: []string{}, Weight: 6, Difficulty: "EASY"}}
	d, err := a.SaveQuizDeck(ctx, teacher, d)
	if err != nil {
		t.Fatal(err)
	}
	plan, err := a.CreateClassroomTest(ctx, teacher, testInput(d))
	if err != nil {
		t.Fatal(err)
	}
	room := roomFromPlan(t, plan)
	pid, sid := stringValue(plan, "id"), stringValue(room, "id")
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "OPEN"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, student, stringValue(room, "joinCode")); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "START"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.ClassroomAction(ctx, teacher, pid, sid, "CLOSE"); err != nil {
		t.Fatal(err)
	}
	session, err := a.Session(ctx, student, sid)
	if err != nil {
		t.Fatal(err)
	}
	if session["score"] != nil || intValue(session, "pending_count") != 2 || numberValue(session["auto_max_score"]) != 0 {
		t.Fatal("all essays auto finalized", session)
	}
	qs, err := questions(ctx, a.DB, stringValue(session, "assessment_id"))
	if err != nil {
		t.Fatal(err)
	}
	zero := 0.0
	first, err := a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[0].ID, EssayGradeInput{Score: &zero})
	if err != nil || first["score"] != nil || intValue(first, "pending_count") != 1 {
		t.Fatal("completed before all grades", first, err)
	}
	var wg sync.WaitGroup
	out := make(chan error, 2)
	for _, score := range []float64{2.5, 3} {
		wg.Add(1)
		go func(value float64) {
			defer wg.Done()
			_, e := a.SaveEssayGrade(ctx, teacher, sid, student.ID, qs[1].ID, EssayGradeInput{Score: &value})
			out <- e
		}(score)
	}
	wg.Wait()
	close(out)
	passed, failed := 0, 0
	for e := range out {
		if e == nil {
			passed++
		} else {
			failed++
		}
	}
	if passed != 1 || failed != 1 {
		t.Fatal("concurrent revision lost", passed, failed)
	}
	var score float64
	var pending, revision int
	var state string
	if err = a.DB.QueryRow(ctx, "SELECT p.score,p.pending_count,g.revision,s.state FROM participants p JOIN essay_grades g ON g.session_id=p.session_id AND g.student_id=p.student_id JOIN test_sessions s ON s.id=p.session_id WHERE p.session_id=$1 AND p.student_id=$2 AND g.question_id=$3", sid, student.ID, qs[1].ID).Scan(&score, &pending, &revision, &state); err != nil || (score != 2.5 && score != 3) || pending != 0 || revision != 1 || state != "COMPLETED" {
		t.Fatal(score, pending, revision, state, err)
	}
}
