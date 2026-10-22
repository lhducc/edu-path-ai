package httpapi

import (
	"edupath/internal/app"
	"net/http/httptest"
	"net/netip"
	"testing"
)

func TestClientIPTrustBoundary(t *testing.T) {
	s := Server{App: &app.App{Config: app.Config{TrustedProxyCIDRs: []netip.Prefix{netip.MustParsePrefix("172.30.10.2/32")}}}}
	for _, test := range []struct {
		peer, header, want string
		bad                bool
	}{
		{"192.0.2.5:1234", "198.51.100.7", "192.0.2.5", false},
		{"172.30.10.2:1234", "198.51.100.7", "198.51.100.7", false},
		{"172.30.10.2:1234", "203.0.113.1, 198.51.100.7", "198.51.100.7", false},
		{"172.30.10.2:1234", "invalid", "", true},
		{"172.30.10.2:1234", "", "", true},
	} {
		r := httptest.NewRequest("POST", "/api/login", nil)
		r.RemoteAddr = test.peer
		r.Header.Set("X-Forwarded-For", test.header)
		got, err := s.clientIP(r)
		if (err != nil) != test.bad || got != test.want {
			t.Fatal(test, got, err)
		}
	}
}
