package httpapi

import (
	"edupath/internal/app"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestUnauthenticatedAndOriginBoundaries(t *testing.T) {
	s := Server{App: &app.App{Config: app.Config{PublicURL: "https://school.example", JWTSecret: strings.Repeat("s", 32)}}}
	handler := s.Routes()
	for _, v := range []struct {
		method, path, origin, body string
		status                     int
	}{{"GET", "/api/me", "", "", 401}, {"GET", "/api/report-card?studentId=student", "", "", 401}, {"POST", "/api/login", "https://evil.example", `{}`, 403}, {"POST", "/api/sessions/a/submit", "https://school.example", `{}`, 401}, {"POST", "/api/paths/p/approve", "https://school.example", `{}`, 401}} {
		r := httptest.NewRequest(v.method, v.path, strings.NewReader(v.body))
		r.Header.Set("Origin", v.origin)
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, r)
		if w.Code != v.status {
			t.Fatalf("%s: %d %s", v.path, w.Code, w.Body.String())
		}
	}
}
func TestRejectsTrailingJSON(t *testing.T) {
	r := httptest.NewRequest("POST", "/", strings.NewReader(`{"name":"one"}{"name":"two"}`))
	var in struct {
		Name string `json:"name"`
	}
	if body(r, &in) == nil {
		t.Fatal("trailing payload accepted")
	}
}
func TestGradeInputRequiresExplicitZeroAndMaximum(t *testing.T) {
	for _, data := range []string{`{"maxScore":10}`, `{"score":null,"maxScore":10}`, `{"score":0}`, `{"score":0,"maxScore":10,"unexpected":true}`} {
		var in app.GradeInput
		if body(httptest.NewRequest("POST", "/", strings.NewReader(data)), &in) == nil {
			t.Fatal("missing/unknown grade value accepted")
		}
	}
	var in app.GradeInput
	if err := body(httptest.NewRequest("POST", "/", strings.NewReader(`{"score":0,"maxScore":10}`)), &in); err != nil {
		t.Fatal("explicit zero rejected", err)
	}
}
