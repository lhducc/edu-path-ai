package httpapi

import (
	"edupath/internal/app"
	"net/http"
	"testing"
)

func TestAuthCookiePolicy(t *testing.T) {
	for _, production := range []bool{false, true} {
		s := Server{App: &app.App{Config: app.Config{Production: production}}}
		c := s.authCookie("token", 8*3600)
		if !c.HttpOnly || c.Secure != production || c.SameSite != http.SameSiteStrictMode || c.Path != "/" || c.MaxAge != 8*3600 {
			t.Fatal("unsafe session cookie", c)
		}
		deleted := s.authCookie("", -1)
		if deleted.MaxAge != -1 || deleted.Value != "" || deleted.Secure != production {
			t.Fatal("incorrect deletion cookie", deleted)
		}
	}
}
