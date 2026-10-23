package app

import (
	"context"
	"strings"
	"testing"
)

func TestAssistantCitationsOnlyKnownUsedPages(t *testing.T) {
	sources := []Retrieved{{ID: "a", Title: "Sách", Page: 13}, {ID: "b", Title: "Sách", Page: 13}, {ID: "c", Title: "Sách", Page: 16}}
	text, used := assistantCitations("Giải thích.\nSOURCES: [\"a\",\"b\",\"forged\"]", sources)
	if text != "Giải thích." || len(used) != 1 || used[0].ID != "a" {
		t.Fatal(text, used)
	}
	_, used = assistantCitations("Không sử dụng nguồn.", sources)
	if len(used) != 0 {
		t.Fatal("all retrievals shown as citations")
	}
}
func TestRejectQuestionsDependingOnMissingVisual(t *testing.T) {
	for _, s := range []string{"Theo Bảng 1.2 trong bài, CAFE được mã hoá thế nào?", "Trong hình minh hoạ chữ A, hàng đầu tiên là gì?", "Theo ví dụ trong bài, nốt La chuyển thành dãy nào?"} {
		if selfContainedQuestion(s) {
			t.Fatal(s)
		}
	}
	for _, s := range []string{"Dãy bit là gì?", "Cho C=01 và A=10. CA được biểu diễn thế nào?"} {
		if !selfContainedQuestion(s) {
			t.Fatal(s)
		}
	}
}
func TestAssistantSectionCannotRetrieveOtherParts(t *testing.T) {
	a := testApp(t)
	publishFixture(t, a)
	ctx := context.Background()
	u := testUser(t, a, "student")
	_, err := a.DB.Exec(ctx, `INSERT INTO lesson_sections(id,lesson_id,title,position) VALUES('part-a','lesson','Biểu diễn',1),('part-b','lesson','Dung lượng',2);UPDATE chunks SET section_id='part-b' WHERE id='published-chunk'`)
	if err != nil {
		t.Fatal(err)
	}
	if _, _, err = a.assistantSources(ctx, u, "lesson", "part-a", "Dung lượng"); err == nil {
		t.Fatal("other section leaked")
	}
	title, sources, err := a.assistantSources(ctx, u, "lesson", "part-b", "Dung lượng")
	if err != nil || title != "Dung lượng" || len(sources) != 1 {
		t.Fatal(title, sources, err)
	}
	if _, _, err = a.assistantSources(ctx, u, "lesson", "foreign-section", "Bit"); err == nil {
		t.Fatal("forged section accepted")
	}
	if !strings.Contains(tutorPolicy, "số 6") {
		t.Fatal("reasoning recovery guidance absent")
	}
}
