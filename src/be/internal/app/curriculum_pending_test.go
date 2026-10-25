package app

import (
	"context"
	"testing"
)

func TestPendingLessonVisibleWithoutCompletionOrAssistantSources(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u := testUser(t, a, "student")
	lessons, err := a.Curriculum(ctx, u)
	if err != nil || len(lessons) != 1 || intValue(lessons[0], "content_count") != 0 {
		t.Fatal("pending curriculum hidden", lessons, err)
	}
	if err = a.CompleteLesson(ctx, u, "lesson"); err == nil {
		t.Fatal("pending lesson completed")
	}
	if _, _, err = a.assistantSources(ctx, u, "lesson", "", "Giải thích bài học"); err == nil {
		t.Fatal("pending lesson supplied AI knowledge")
	}
	var count int
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM progress").Scan(&count); err != nil || count != 0 {
		t.Fatal("pending progress written", count, err)
	}
	publishFixture(t, a)
	if err = a.CompleteLesson(ctx, u, "lesson"); err != nil {
		t.Fatal("published lesson cannot complete", err)
	}
	if err = a.CompleteLesson(ctx, u, "lesson"); err != nil {
		t.Fatal("repeat completion failed", err)
	}
	if err = a.DB.QueryRow(ctx, "SELECT count(*) FROM progress").Scan(&count); err != nil || count != 1 {
		t.Fatal("completion duplicated", count, err)
	}
}
