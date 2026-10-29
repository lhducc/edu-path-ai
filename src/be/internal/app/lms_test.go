package app

import (
	"context"
	"edupath/internal/domain"
	"strings"
	"testing"
)

func intakeFixture(t *testing.T, a *App) (domain.User, string, string) {
	t.Helper()
	ctx := context.Background()
	u := testUser(t, a, "teacher")
	u.Assignments = append(u.Assignments, domain.Assignment{Role: "ADMIN"})
	year, err := a.SaveSchoolResource(ctx, u, "years", "fixture-year", SchoolInput{Name: "2026–2027", StartDate: "2026-09-01", EndDate: "2027-05-31"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveSchoolResource(ctx, u, "classes", "6A", SchoolInput{Name: "6A", Grade: 6, YearID: year}); err != nil {
		t.Fatal(err)
	}
	cohort, err := a.CreateCohort(ctx, u, CohortInput{Code: "k01", Name: "Khóa 1", EntryYear: 2026})
	if err != nil {
		t.Fatal(err)
	}
	return u, cohort, year
}
func TestIntakeActivationResetAndEnrollmentHistory(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin, cohort, year := intakeFixture(t, a)
	in := IntakeInput{CohortID: cohort, ClassID: "6A", Rows: []StudentRow{{Name: "Nguyễn Minh An", Code: "000123"}, {Name: "Nguyễn Minh An", Code: "000124"}}}
	if _, err := a.Intake(ctx, testUser(t, a, "student"), in); err == nil {
		t.Fatal("student intake")
	}
	preview, err := a.Intake(ctx, admin, in)
	if err != nil || preview["valid"] != true {
		t.Fatal(preview, err)
	}
	in.Confirm = true
	result, err := a.Intake(ctx, admin, in)
	if err != nil {
		t.Fatal(err)
	}
	c := result["credentials"].([]map[string]any)
	if c[0]["temporaryPassword"] == c[1]["temporaryPassword"] {
		t.Fatal("shared password")
	}
	if c[0]["username"] != "annm000123" {
		t.Fatal("leading zero lost")
	}
	if _, err = a.Intake(ctx, admin, in); err == nil {
		t.Fatal("duplicate import created accounts")
	}
	user, err := a.Login(ctx, c[0]["username"].(string), c[0]["temporaryPassword"].(string), "test")
	if err != nil || !user.MustChangePassword {
		t.Fatal("activation", err)
	}
	if err = a.ChangePassword(ctx, user, "wrong", "a-new-long-password"); err == nil {
		t.Fatal("wrong old password accepted")
	}
	if err = a.ChangePassword(ctx, user, c[0]["temporaryPassword"].(string), "a-new-long-password"); err != nil {
		t.Fatal(err)
	}
	user = testUser(t, a, user.ID)
	if user.MustChangePassword || user.TokenVersion != 1 {
		t.Fatal("activation not revoked")
	}
	reset, err := a.ResetPassword(ctx, admin, user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.Login(ctx, user.Username, "a-new-long-password", "test"); err == nil {
		t.Fatal("old password works")
	}
	user, err = a.Login(ctx, user.Username, reset["temporaryPassword"].(string), "test")
	if err != nil || !user.MustChangePassword {
		t.Fatal(err)
	}
	if _, err = a.DB.Exec(ctx, "UPDATE users SET temporary_password_expires_at=now()-interval '1 day' WHERE id=$1", user.ID); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Login(ctx, user.Username, reset["temporaryPassword"].(string), "test"); err == nil {
		t.Fatal("expired temp password")
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "classes", "6B", SchoolInput{Name: "6B", Grade: 6, YearID: year}); err != nil {
		t.Fatal(err)
	}
	if err = a.TransferStudent(ctx, admin, user.ID, TransferInput{ClassID: "6B", Reason: "Chuyển lớp theo xác nhận"}); err != nil {
		t.Fatal(err)
	}
	history, err := a.EnrollmentHistory(ctx, admin, user.ID)
	if err != nil || len(history) != 2 {
		t.Fatal(history, err)
	}
	if err = a.Assign(ctx, admin, AssignmentInput{UserID: user.ID, Role: "STUDENT", Subject: "TIN6", ClassID: "6A"}, false); err == nil {
		t.Fatal("bypassed enrollment")
	}
	assessment, err := a.SaveAssessment(ctx, admin, "", AssessmentInput{Title: "Old class test", ClassID: "6A", Duration: 60, Questions: []domain.Question{{UnitID: "unit", Stem: "Fixture question", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Weight: 1, Difficulty: "EASY"}}})
	if err != nil {
		t.Fatal(err)
	}
	if err = a.PublishAssessment(ctx, admin, assessment); err != nil {
		t.Fatal(err)
	}
	session, err := a.OpenSession(ctx, admin, assessment)
	if err != nil {
		t.Fatal(err)
	}
	details, err := a.Session(ctx, admin, session)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.Join(ctx, user, stringValue(details, "join_code")); err == nil {
		t.Fatal("stale user joined prior class after transfer")
	}
	var leaks int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE details::text LIKE $1", "%"+reset["temporaryPassword"].(string)+"%").Scan(&leaks); err != nil || leaks != 0 {
		t.Fatal("credential audit leak", err)
	}
}
func bankFixture(t *testing.T, a *App, purpose string) (string, string) {
	t.Helper()
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	id, err := a.SaveBank(ctx, teacher, "", BankInput{ClassID: "6A", Purpose: purpose, Question: domain.Question{UnitID: "unit", Stem: "Fixture question", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Explanation: "Fixture explanation", Weight: 1, Difficulty: "EASY"}})
	if err != nil {
		t.Fatal(err)
	}
	bank, err := a.Bank(ctx, teacher)
	if err != nil {
		t.Fatal(err)
	}
	var version string
	for _, r := range bank {
		if r["id"] == id {
			version = stringValue(r, "version_id")
		}
	}
	if err = a.BankAction(ctx, teacher, version, "approve"); err != nil {
		t.Fatal(err)
	}
	return id, version
}
func TestSharedBankPracticeKeepsKeysPrivateAndDoesNotChangeMastery(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	_, testVersion := bankFixture(t, a, "TEST")
	item, version := bankFixture(t, a, "PRACTICE")
	// Legacy purpose tags remain stored but no longer split the approved bank.
	if _, err := a.DB.Exec(ctx, "UPDATE bank_versions SET purpose=CASE WHEN id=$1 THEN 'TEST' ELSE 'PRACTICE' END", testVersion); err != nil {
		t.Fatal(err)
	}
	attempt, err := a.StartPractice(ctx, student, "")
	if err != nil {
		t.Fatal(err)
	}
	same, err := a.StartPractice(ctx, student, "")
	if err != nil || same != attempt {
		t.Fatal("open attempt duplicated")
	}
	before, err := a.Practice(ctx, student, attempt)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(JSON(before["questions"])), "explanation") || strings.Contains(string(JSON(before["questions"])), "correct") {
		t.Fatal("answer key leaked")
	}
	if _, err = a.Practice(ctx, testUser(t, a, "student2"), attempt); err == nil {
		t.Fatal("other student attempt")
	}
	question := domain.Question{UnitID: "unit", Stem: "Edited question", Choices: []string{"a", "b", "c", "d"}, Correct: 1, Weight: 1, Difficulty: "EASY"}
	if _, err = a.SaveBank(ctx, teacher, item, BankInput{ClassID: "6A", Purpose: "PRACTICE", Question: question, Revision: 1}); err != nil {
		t.Fatal(err)
	}
	if err = a.SubmitPractice(ctx, student, attempt, map[string]int{"not-in-snapshot": 0}); err == nil {
		t.Fatal("unknown answer accepted")
	}
	if err = a.SubmitPractice(ctx, student, attempt, map[string]int{version: 0, testVersion: 0}); err != nil {
		t.Fatal(err)
	}
	if err = a.SubmitPractice(ctx, student, attempt, map[string]int{version: 1}); err != nil {
		t.Fatal(err)
	}
	after, err := a.Practice(ctx, student, attempt)
	if err != nil || intValue(after, "score") != 2 {
		t.Fatal("snapshot/idempotent grading", after, err)
	}
	var n int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM mastery_evidence").Scan(&n); err != nil || n != 0 {
		t.Fatal("practice inflated mastery")
	}
	if _, err = a.SaveAssessment(ctx, teacher, "", AssessmentInput{Title: "From question bank", ClassID: "6A", Duration: 60, Questions: []domain.Question{{BankVersionID: testVersion}}}); err != nil {
		t.Fatal("bank could not compose test", err)
	}
}
func TestGradebookPublicationCorrectionAndFamilyHistory(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin, _, year := intakeFixture(t, a)
	teacher := testUser(t, a, "teacher")
	student := testUser(t, a, "student")
	parent := testUser(t, a, "parent")
	in := GradeInput{StudentID: "student", ClassID: "6A", Semester: 1, Title: "Điểm nhập ngoài", Score: 8, MaxScore: 10, Category: "REGULAR"}
	id, err := a.SaveGrade(ctx, teacher, "", in)
	if err != nil {
		t.Fatal(err)
	}
	for _, u := range []domain.User{student, parent} {
		rows, err := a.Gradebook(ctx, u, "student")
		if err != nil || len(rows) != 0 {
			t.Fatal("draft leaked", err)
		}
	}
	if err = a.PublishGrade(ctx, student, id, 1); err == nil {
		t.Fatal("student publishes")
	}
	if err = a.PublishGrade(ctx, teacher, id, 1); err != nil {
		t.Fatal(err)
	}
	if _, err = a.Gradebook(ctx, parent, "student2"); err == nil {
		t.Fatal("unlinked child")
	}
	in.Revision = 2
	in.Score = 9
	if _, err = a.SaveGrade(ctx, teacher, id, in); err == nil {
		t.Fatal("correction without reason")
	}
	in.Reason = "Nhập nhầm điểm từ phiếu"
	if _, err = a.SaveGrade(ctx, teacher, id, in); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveGrade(ctx, teacher, id, in); err == nil {
		t.Fatal("stale update overwrote")
	}
	if _, err = a.SaveSchoolResource(ctx, admin, "classes", "6B", SchoolInput{Name: "6B", Grade: 6, YearID: year}); err != nil {
		t.Fatal(err)
	}
	if err = a.TransferStudent(ctx, admin, "student", TransferInput{ClassID: "6B", Reason: "Chuyển lớp giữ lịch sử"}); err != nil {
		t.Fatal(err)
	}
	rows, err := a.Gradebook(ctx, parent, "student")
	if err != nil || len(rows) != 1 || rows[0]["class_name"] != "6A" || numberValue(rows[0]["score"]) != 9 {
		t.Fatal("history lost", rows, err)
	}
}

func TestGradeImportIsAtomicScopedAndIdempotent(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin, cohort, _ := intakeFixture(t, a)
	created, err := a.Intake(ctx, admin, IntakeInput{CohortID: cohort, ClassID: "6A", Confirm: true, Rows: []StudentRow{{Name: "Fixture Student", Code: "0001"}}})
	if err != nil {
		t.Fatal(err)
	}
	student := created["credentials"].([]map[string]any)[0]["id"].(string)
	teacher := testUser(t, a, "teacher")
	score, max := 8.5, 10.0
	in := GradeImport{ClassID: "6A", Title: "Imported fixture", Semester: 1, Category:"MIDTERM", Rows: []GradeRow{{Code: "0001", Score: &score, MaxScore: &max}, {Code: "missing", Score: &score, MaxScore: &max}}}
	p, err := a.ImportGrades(ctx, teacher, in)
	if err != nil || p["valid"] != false {
		t.Fatal("invalid row not detected", err)
	}
	in.Confirm = true
	in.BatchID = ID()
	if _, err = a.ImportGrades(ctx, teacher, in); err == nil {
		t.Fatal("partial import")
	}
	in.Rows = in.Rows[:1]
	in.Confirm = false
	p, err = a.ImportGrades(ctx, teacher, in)
	if err != nil || p["valid"] != true {
		t.Fatal(p, err)
	}
	in.Confirm = true
	in.BatchID = p["batchId"].(string)
	for range 2 {
		if _, err = a.ImportGrades(ctx, teacher, in); err != nil {
			t.Fatal(err)
		}
	}
	var n int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM grade_entries WHERE student_id=$1 AND category='MIDTERM'", student).Scan(&n); err != nil || n != 1 {
		t.Fatal("duplicate import", n, err)
	}
	in.BatchID = ID()
	if _, err = a.ImportGrades(ctx, teacher, in); err == nil {
		t.Fatal("same content reimported")
	}
	if _, err = a.ImportGrades(ctx, testUser(t, a, "student"), in); err == nil {
		t.Fatal("student imports grades")
	}
}
