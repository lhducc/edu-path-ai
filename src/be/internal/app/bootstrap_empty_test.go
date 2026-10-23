package app

import (
	"context"
	"strings"
	"testing"
)

func TestBootstrapEmptyHasNoSampleDataAndCannotResetInstallation(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	password := "fixture-password-only"
	if err := a.BootstrapEmpty(ctx, "owner.admin", password); err == nil {
		t.Fatal("bootstrap must reject an existing installation")
	}
	// This schema belongs only to this test; remove the synthetic testApp fixtures.
	if _, err := a.DB.Exec(ctx, "TRUNCATE schools CASCADE"); err != nil {
		t.Fatal(err)
	}
	if err := a.BootstrapEmpty(ctx, "owner.admin", "short"); err == nil {
		t.Fatal("weak bootstrap password accepted")
	}
	if err := a.BootstrapEmpty(ctx, "owner.admin", password); err != nil {
		t.Fatal(err)
	}
	for _, table := range []string{"subjects", "classes", "academic_years", "lessons", "knowledge_versions", "student_profiles", "cohorts"} {
		var count int
		if err := a.DB.QueryRow(ctx, "SELECT count(*) FROM "+table).Scan(&count); err != nil || count != 0 {
			t.Fatal("nonempty school", table, count, err)
		}
	}
	var id, hash string
	if err := a.DB.QueryRow(ctx, "SELECT id,password_hash FROM users WHERE username='owner.admin'").Scan(&id, &hash); err != nil {
		t.Fatal(err)
	}
	if hash == password || !strings.HasPrefix(hash, "$2") {
		t.Fatal("password not hashed")
	}
	u, err := a.User(ctx, id)
	if err != nil || !u.Can("ADMIN", "", "") {
		t.Fatal("missing administrator", err)
	}
	if err := a.BootstrapEmpty(ctx, "another.admin", password); err == nil {
		t.Fatal("second bootstrap reset installation")
	}
	var users, audit int
	if err := a.DB.QueryRow(ctx, "SELECT count(*) FROM users").Scan(&users); err != nil || users != 1 {
		t.Fatal("extra account", users, err)
	}
	if err := a.DB.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE action='INSTALLATION_BOOTSTRAPPED' AND details->>'emptySchool'='true'").Scan(&audit); err != nil || audit != 1 {
		t.Fatal("bootstrap audit missing", audit, err)
	}
}
