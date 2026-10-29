package app

import (
	"context"
	"edupath/internal/domain"
	"testing"
)

func TestSharedBankEssayIsReusableForExamButNeverPractice(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher, student := testUser(t, a, "teacher"), testUser(t, a, "student")
	q := domain.Question{UnitID: "unit", Kind: domain.EssayQuestion, Stem: "Giải thích khái niệm thông tin", Choices: []string{}, Weight: 3, Difficulty: "EASY", Rubric: "Thông tin là hiểu biết của con người."}
	id, err := a.SaveBank(ctx, teacher, "", BankInput{ClassID: "6A", Question: q})
	if err != nil {
		t.Fatal(err)
	}
	rows, err := a.Bank(ctx, teacher)
	if err != nil || len(rows) != 1 || rows[0]["purpose"] != "SHARED" {
		t.Fatal(rows, err)
	}
	version := stringValue(rows[0], "version_id")
	if err = a.BankAction(ctx, teacher, version, "approve"); err != nil {
		t.Fatal(err)
	}
	if _, err = a.StartPractice(ctx, student, ""); err == nil {
		t.Fatal("essay entered practice")
	}
	if _, err = a.SaveAssessment(ctx, teacher, "", AssessmentInput{Title: "Đề từ ngân hàng dùng chung", ClassID: "6A", Duration: 60, Questions: []domain.Question{{BankVersionID: version}}}); err != nil {
		t.Fatal(err)
	}
	if _, err = a.SaveBank(ctx, testUser(t, a, "student"), id, BankInput{ClassID: "6A", Question: q, Revision: 1}); err == nil {
		t.Fatal("student edited bank")
	}
	if _, err = a.SaveBank(ctx, teacher, id, BankInput{ClassID: "6B", Question: q, Revision: 1}); err == nil {
		t.Fatal("foreign class edited bank")
	}
	if _, err = a.SaveQuizDeck(ctx, teacher, QuizDeck{Title: "Ôn không tự luận", Subject: teacher.SubjectCode(), Grade: teacher.GradeLevel(), IntendedUse: "PRACTICE", Questions: []domain.Question{q}}); err == nil {
		t.Fatal("essay practice deck saved")
	}
}
