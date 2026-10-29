package httpapi

import (
	"edupath/internal/app"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestClassroomRoutesRequireAuthenticationAndOrigin(t *testing.T) {
	s := Server{App: &app.App{Config: app.Config{PublicURL: "http://127.0.0.1:5177", JWTSecret: strings.Repeat("s", 32)}}}
	for _, v := range []struct{ method, path string }{{"GET", "/api/decks"}, {"POST", "/api/decks"}, {"GET", "/api/deliveries"}, {"POST", "/api/quiz-attempts"}, {"POST", "/api/test-plans"}, {"GET", "/api/test-plans"}, {"POST", "/api/test-plans/p/rooms/r"}, {"DELETE", "/api/sessions/s/answers/q"}, {"GET", "/api/sessions/s/grading"}, {"PUT", "/api/sessions/s/essay-grades/student/q"}, {"POST", "/api/sessions/s/essay-suggestions/student/q"}} {
		r := httptest.NewRequest(v.method, v.path, strings.NewReader("{}"))
		r.Header.Set("Origin", s.App.Config.PublicURL)
		w := httptest.NewRecorder()
		s.Routes().ServeHTTP(w, r)
		if w.Code != 401 {
			t.Fatalf("%s %s: %d", v.method, v.path, w.Code)
		}
		if v.method != "GET" {
			r = httptest.NewRequest(v.method, v.path, strings.NewReader("{}"))
			r.Header.Set("Origin", "https://other.example")
			w = httptest.NewRecorder()
			s.Routes().ServeHTTP(w, r)
			if w.Code != 403 {
				t.Fatal("foreign origin accepted")
			}
		}
	}
}
func TestClassroomAuthoringDecodesPresentationFieldsWithoutTrustingOwner(t *testing.T) {
	var in app.QuizDeck
	err := decodeClassroom(map[string]any{"title": "Bộ câu hỏi", "owner": "untrusted", "questions": []any{map[string]any{"id": "q1", "correct": 2, "shuffleSafe": true, "choices": []string{"A", "B", "C", "D"}}}}, &in)
	if err != nil || len(in.Questions) != 1 || in.Questions[0].Correct != 2 {
		t.Fatal("cannot decode authoring contract", err)
	}
}
