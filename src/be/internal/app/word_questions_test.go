package app

import (
	"context"
	"edupath/internal/domain"
	"strings"
	"testing"
)

func wordFixtureQuestion() domain.Question {
	return domain.Question{ID: "file-q1", UnitID: "unit", Stem: "Một byte gồm bao nhiêu bit?", Choices: []string{"2 bit", "8 bit", "10 bit", "1024 bit"}, Correct: 1, Weight: 1, Difficulty: "EASY"}
}

func TestWordBankAtomicDraftAndIdempotentRetry(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	q := wordFixtureQuestion()
	in := WordBankInput{ImportID: "word-fixture-upload-01", ClassID: "6A", Purpose: "TEST", Questions: []domain.Question{q, q}}
	in.Questions[1].UnitID = "foreign-unit"
	if _, err := a.ImportWordBank(ctx, teacher, in); err == nil {
		t.Fatal("invalid unit accepted")
	}
	var count int
	a.DB.QueryRow(ctx, "SELECT count(*) FROM bank_items").Scan(&count)
	if count != 0 {
		t.Fatal("partial import committed")
	}
	in.Questions[1].UnitID = "unit"
	for range 2 {
		if _, err := a.ImportWordBank(ctx, teacher, in); err != nil {
			t.Fatal(err)
		}
	}
	a.DB.QueryRow(ctx, "SELECT count(*) FROM bank_versions WHERE status='DRAFT'").Scan(&count)
	if count != 2 {
		t.Fatal("retry duplicated or auto-approved", count)
	}
	in.Questions[0].Stem = "Nội dung đã thay đổi"
	if _, err := a.ImportWordBank(ctx, teacher, in); err == nil {
		t.Fatal("changed retry accepted")
	}
	if _, err := a.ImportWordBank(ctx, testUser(t, a, "student"), in); err == nil {
		t.Fatal("student imported")
	}
	in.ClassID = "6B"
	if _, err := a.ImportWordBank(ctx, teacher, in); err == nil {
		t.Fatal("foreign class accepted")
	}
	a.DB.QueryRow(ctx, "SELECT count(*) FROM bank_items").Scan(&count)
	if count != 2 {
		t.Fatal("failed requests changed items")
	}
	a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE action='BANK_WORD_IMPORTED'").Scan(&count)
	if count < 1 {
		t.Fatal("missing audit")
	}
}

func TestWordSharedBankKeepsEssayReferenceAndRetryIgnoresLegacyPurpose(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	teacher := testUser(t, a, "teacher")
	essay := domain.Question{ID: "word-essay", UnitID: "unit", Kind: domain.EssayQuestion, Stem: "Giải thích quá trình tính tổng hai số.", Choices: []string{}, Weight: 2.5, Difficulty: "EASY", Rubric: "Nêu đầu vào, xử lí và đầu ra.\nĐối chiếu từng ý."}
	in := WordBankInput{ImportID: "word-essay-fixture-01", ClassID: "6A", Questions: []domain.Question{wordFixtureQuestion(), essay}}
	for range 2 {
		if _, err := a.ImportWordBank(ctx, teacher, in); err != nil {
			t.Fatal(err)
		}
		in.Purpose = "PRACTICE"
	}
	var rubric string
	var points float64
	if err := a.DB.QueryRow(ctx, "SELECT body->>'rubric',(body->>'weight')::numeric FROM bank_versions WHERE body->>'kind'='ESSAY'").Scan(&rubric, &points); err != nil || rubric != essay.Rubric || points != 2.5 {
		t.Fatal("essay source lost", rubric, points, err)
	}
}

type wordEnrichmentFixture struct {
	response, input, system string
	calls                   int
}

func (f *wordEnrichmentFixture) Generate(_ context.Context, system, input string, _ int) (string, Usage, error) {
	f.calls++
	f.input = input
	f.system = system
	return f.response, Usage{100, 100}, nil
}

func TestWordEnrichmentGroundedScopeAndImmutableAnswer(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	a.Config.DeepSeekKey = "fixture"
	fake := &wordEnrichmentFixture{response: `{"questions":[{"id":"1","unitId":"unit","difficulty":"MEDIUM","explanation":"Một byte gồm 8 bit.","correct":3,"stem":"Model tries to rewrite"}]}`}
	a.AI = fake
	in := WordQuestionsInput{ClassID: "6A", LessonID: "lesson", Questions: []domain.Question{wordFixtureQuestion()}}
	teacher := testUser(t, a, "teacher")
	out, err := a.EnrichWordQuestions(ctx, teacher, in)
	if err != nil {
		t.Fatal(err)
	}
	if out[0].Correct != 1 || out[0].Stem != in.Questions[0].Stem || out[0].Choices[1] != "8 bit" || out[0].Difficulty != "MEDIUM" {
		t.Fatal("model rewrote source", out)
	}
	if !strings.Contains(fake.system, "không bắt buộc dẫn SGK") {
		t.Fatal("wrong enrichment policy")
	}
	if _, err = a.EnrichWordQuestions(ctx, testUser(t, a, "student"), in); err == nil {
		t.Fatal("student enriched")
	}
	in.LessonID = "foreign-lesson"
	if _, err = a.EnrichWordQuestions(ctx, teacher, in); err == nil {
		t.Fatal("foreign lesson accepted")
	}
	if fake.calls != 1 {
		t.Fatal("rejected scope called provider")
	}
	in.LessonID = "lesson"
	fake.response = `{"questions":[{"id":"1","unitId":"foreign-unit","difficulty":"EASY","explanation":"Wrong scope"}]}`
	if _, err = a.EnrichWordQuestions(ctx, teacher, in); err == nil {
		t.Fatal("invalid model unit accepted")
	}
	if in.Questions[0].Explanation != "" {
		t.Fatal("failed enrichment mutated caller draft")
	}
}
