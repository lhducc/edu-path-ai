package httpapi

import (
	"edupath/internal/app"
	"edupath/internal/domain"
	"net/http"
	"time"
)

func (s Server) authCookie(value string, maxAge int) *http.Cookie {
	return &http.Cookie{Name: "edupath_token", Value: value, Path: "/", HttpOnly: true, Secure: s.App.Config.Production, SameSite: http.SameSiteStrictMode, MaxAge: maxAge}
}
func (s Server) authRoutes(mux *http.ServeMux, route func(string, Handler)) {
	mux.HandleFunc("POST /api/login", s.wrap(false, func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Username string `json:"username"`
			Password string `json:"password"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		ip, err := s.clientIP(r)
		if err != nil {
			return nil, err
		}
		u, err = s.App.Login(r.Context(), in.Username, in.Password, ip)
		if err != nil {
			return nil, err
		}
		http.SetCookie(w, s.authCookie(app.Token(s.App.Config.JWTSecret, u, time.Now()), 8*3600))
		return u, nil
	}))
	route("GET /api/me", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) { return u, nil })
	route("POST /api/logout", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		if err := s.App.Logout(r.Context(), u); err != nil {
			return nil, err
		}
		cookie := s.authCookie("", -1)
		cookie.Expires = time.Unix(1, 0).UTC()
		http.SetCookie(w, cookie)
		return ok(nil)
	})
}
