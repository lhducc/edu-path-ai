package app

import (
	"edupath/internal/domain"
	"encoding/base64"
	"strings"
	"testing"
	"time"
)

func TestJWT(t *testing.T) {
	now := time.Now()
	secret := strings.Repeat("s", 32)
	token := Token(secret, domain.User{ID: "student", TokenVersion: 2}, now)
	c, e := Verify(secret, token, now)
	if e != nil || c.Subject != "student" || c.Version != 2 {
		t.Fatal(c, e)
	}
	if _, e = Verify(secret, token, now.Add(9*time.Hour)); e == nil {
		t.Fatal("expired accepted")
	}
	if _, e = Verify("different", token, now); e == nil {
		t.Fatal("wrong signature accepted")
	}
	parts := strings.Split(token, ".")
	parts[0] = "eyJhbGciOiJub25lIn0"
	if _, e = Verify(secret, strings.Join(parts, "."), now); e == nil {
		t.Fatal("algorithm substitution accepted")
	}
}

func TestJWTRejectsInvalidSignedClaims(t *testing.T) {
	now := time.Now()
	secret := strings.Repeat("s", 32)
	for _, c := range []Claims{
		{Subject: "student", Issued: now.Unix(), Expiry: now.Add(9 * time.Hour).Unix()},
		{Subject: "student", Issued: 0, Expiry: now.Add(time.Hour).Unix()},
		{Subject: "student", Issued: now.Unix(), Expiry: now.Unix()},
		{Subject: "student", Issued: now.Unix(), Expiry: now.Add(time.Hour).Unix(), Version: -1},
		{Subject: "student", Issued: now.Add(2 * time.Minute).Unix(), Expiry: now.Add(time.Hour).Unix()},
	} {
		header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
		payload := header + "." + base64.RawURLEncoding.EncodeToString(JSON(c))
		if _, err := Verify(secret, payload+"."+sign(secret, payload), now); err == nil {
			t.Fatal("invalid signed claims accepted", c)
		}
	}
}
