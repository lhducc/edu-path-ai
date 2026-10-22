package app

import (
	"context"
	"edupath/internal/domain"
	"testing"
)

func budgetAdmin(t *testing.T, a *App) domain.User {
	t.Helper()
	u := testUser(t, a, "teacher")
	u.Assignments = append(u.Assignments, domain.Assignment{Role: "ADMIN", Subject: "TIN6", ClassID: "6A"})
	return u
}
func TestIntegrationBudgetReconciliationKeepsPauseAndRecordsActual(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	id, err := a.reserve(ctx, admin, "TEST", "TEST", "test", 1000)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.settle(id, 1500, false, "", nil); err == nil {
		t.Fatal("over-reservation did not pause")
	}
	if _, err = a.reserve(ctx, admin, "NEXT", "TEST", "test", 1); err == nil {
		t.Fatal("paused budget admitted request")
	}
	if err = a.ReconcileBudget(ctx, testUser(t, a, "student"), id, 1500, "usage-report"); err == nil {
		t.Fatal("student reconciled billing")
	}
	foreign := admin
	foreign.SchoolID = "other"
	if err = a.ReconcileBudget(ctx, foreign, id, 1500, "usage-report"); err == nil {
		t.Fatal("foreign school reconciled billing")
	}
	if err = a.ReconcileBudget(ctx, admin, id, 0, "usage-report"); err == nil {
		t.Fatal("recorded usage silently refunded")
	}
	if err = a.ReconcileBudget(ctx, admin, id, 1500, ""); err == nil {
		t.Fatal("missing evidence accepted")
	}
	if err = a.ReconcileBudget(ctx, admin, id, 1500, "provider report 001"); err != nil {
		t.Fatal(err)
	}
	if err = a.ReconcileBudget(ctx, admin, id, 1500, "provider report 001"); err != nil {
		t.Fatal("duplicate reconciliation", err)
	}
	var spent, reserved, ceiling int64
	var paused bool
	if err = a.DB.QueryRow(ctx, "SELECT spent,reserved,ceiling,paused FROM ai_budget WHERE id=1").Scan(&spent, &reserved, &ceiling, &paused); err != nil {
		t.Fatal(err)
	}
	if spent != 1500 || reserved != 0 || ceiling != 10000 || !paused {
		t.Fatal(spent, reserved, ceiling, paused)
	}
	if err = a.InitBudget(ctx); err != nil {
		t.Fatal(err)
	}
	if _, err = a.reserve(ctx, admin, "AFTER_MIGRATE", "TEST", "test", 1); err == nil {
		t.Fatal("migration removed pause")
	}
	if err = a.ResumeBudget(ctx, admin); err != nil {
		t.Fatal(err)
	}
	if _, err = a.reserve(ctx, admin, "AFTER_REVIEW", "TEST", "test", 100); err != nil {
		t.Fatal(err)
	}
}

func TestIntegrationBudgetUncertainCallsBlockResumeAndDoNotReset(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	admin := budgetAdmin(t, a)
	id, err := a.reserve(ctx, admin, "TEST", "TEST", "test", 9000)
	if err != nil {
		t.Fatal(err)
	}
	if err = a.settle(id, 0, true, "", nil); err != nil {
		t.Fatal(err)
	}
	if err = a.ResumeBudget(ctx, admin); err == nil {
		t.Fatal("unresolved calls allowed resume")
	}
	if err = a.ReconcileBudget(ctx, admin, id, 12000, "provider report 002"); err != nil {
		t.Fatal("actual over ceiling must be recorded", err)
	}
	if err = a.ResumeBudget(ctx, admin); err == nil {
		t.Fatal("over ceiling allowed resume")
	}
	a.Config.Budget = 20000
	if err = a.InitBudget(ctx); err != nil {
		t.Fatal(err)
	}
	var ceiling, spent int64
	if err = a.DB.QueryRow(ctx, "SELECT ceiling,spent FROM ai_budget WHERE id=1").Scan(&ceiling, &spent); err != nil {
		t.Fatal(err)
	}
	if ceiling != 10000 || spent != 12000 {
		t.Fatal("migration reset budget", ceiling, spent)
	}
	if _, err = a.reserve(ctx, admin, "NEXT", "TEST", "test", 1); err == nil {
		t.Fatal("budget exceeded")
	}
}

func TestIntegrationReducedConfigBudgetPreventsNewReservations(t *testing.T) {
	a := testApp(t)
	ctx := context.Background()
	u := testUser(t, a, "teacher")
	a.Config.Budget = 500
	if _, err := a.reserve(ctx, u, "TEST", "TEST", "test", 501); err == nil {
		t.Fatal("configured lower cap ignored")
	}
}
