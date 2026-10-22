package httpapi

import (
	"context"
	"edupath/db"
	"edupath/internal/app"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

func TestFirstLoginGateAndPasswordTokenRevocation(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("requires isolated PostgreSQL test database")
	}
	ctx := context.Background()
	base, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	schema := "http_" + app.ID()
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
		base.Exec(ctx, "DROP SCHEMA "+pgx.Identifier{schema}.Sanitize()+" CASCADE")
		base.Close()
	})
	if err = db.Migrate(ctx, pool); err != nil {
		t.Fatal(err)
	}
	if _, err = pool.Exec(ctx, "INSERT INTO schools VALUES('school','Fixture'); INSERT INTO subjects VALUES('school','TIN6','Tin học')"); err != nil {
		t.Fatal(err)
	}
	hash, err := bcrypt.GenerateFromPassword([]byte("temporary-fixture-password"), bcrypt.MinCost)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = pool.Exec(ctx, "INSERT INTO users(id,school_id,username,name,password_hash,must_change_password,temporary_password_expires_at) VALUES('student','school','fixture','Fixture',$1,true,now()+interval '1 day')", string(hash)); err != nil {
		t.Fatal(err)
	}
	a := &app.App{DB: pool, Config: app.Config{JWTSecret: strings.Repeat("s", 32), PublicURL: "http://localhost:8080"}}
	u, err := a.User(ctx, "student")
	if err != nil {
		t.Fatal(err)
	}
	old := &http.Cookie{Name: "edupath_token", Value: app.Token(a.Config.JWTSecret, u, time.Now())}
	h := Server{App: a}.Routes()
	request := func(method, path, body string, cookie *http.Cookie) *httptest.ResponseRecorder {
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		r.AddCookie(cookie)
		r.Header.Set("Origin", a.Config.PublicURL)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w
	}
	for _, path := range []string{"/api/overview", "/api/bank", "/api/gradebook?studentId=student", "/api/students/student/enrollments"} {
		w := request("GET", path, "", old)
		if w.Code != 403 || !strings.Contains(w.Body.String(), "PASSWORD_CHANGE_REQUIRED") {
			t.Fatalf("gate failed %s %d", path, w.Code)
		}
	}
	if w := request("GET", "/api/me", "", old); w.Code != 200 {
		t.Fatal("me blocked")
	}
	w := request("POST", "/api/password", `{"current":"temporary-fixture-password","next":"new-fixture-password-long"}`, old)
	if w.Code != 200 {
		t.Fatalf("password change failed %d", w.Code)
	}
	cookies := w.Result().Cookies()
	if len(cookies) != 1 || !cookies[0].HttpOnly {
		t.Fatal("new HttpOnly cookie missing")
	}
	if request("GET", "/api/me", "", old).Code != 401 {
		t.Fatal("old token remains active")
	}
	if request("GET", "/api/me", "", cookies[0]).Code != 200 {
		t.Fatal("replacement token rejected")
	}
	wrong := request("POST", "/api/login", `{"username":"fixture","password":"temporary-fixture-password"}`, cookies[0])
	if wrong.Code != 401 || len(wrong.Result().Cookies()) != 0 {
		t.Fatal("old password accepted or cookie issued for failed login")
	}
	login := request("POST", "/api/login", `{"username":"  FIXTURE  ","password":"new-fixture-password-long"}`, cookies[0])
	if login.Code != 200 || len(login.Result().Cookies()) != 1 {
		t.Fatalf("normalized login failed: %d", login.Code)
	}
	active := login.Result().Cookies()[0]
	logout := request("POST", "/api/logout", `{}`, active)
	if logout.Code != 200 || len(logout.Result().Cookies()) != 1 || logout.Result().Cookies()[0].MaxAge != -1 {
		t.Fatal("logout did not expire cookie")
	}
	if request("GET", "/api/me", "", active).Code != 401 || request("GET", "/api/me", "", cookies[0]).Code != 401 {
		t.Fatal("logout left an old token active")
	}
	var logins, logouts int
	if err = pool.QueryRow(ctx, "SELECT count(*) FILTER(WHERE action='USER_LOGGED_IN'),count(*) FILTER(WHERE action='USER_LOGGED_OUT') FROM audit_logs WHERE actor_id='student'").Scan(&logins, &logouts); err != nil || logins != 1 || logouts != 1 {
		t.Fatal("missing authentication audit", logins, logouts, err)
	}
	if _, err = pool.Exec(ctx, "UPDATE users SET active=false WHERE id='student'"); err != nil {
		t.Fatal(err)
	}
	if request("POST", "/api/login", `{"username":"fixture","password":"new-fixture-password-long"}`, active).Code != 401 {
		t.Fatal("inactive account logged in")
	}
}
