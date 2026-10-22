package app

import (
	"context"
	"errors"
)

func (a *App) VerifyRuntimeRole(ctx context.Context) error {
	var elevated bool
	err := a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM pg_roles r WHERE (r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR r.rolbypassrls) AND (r.rolname=current_user OR pg_has_role(current_user,r.oid,'MEMBER')))`).Scan(&elevated)
	if err != nil {
		return err
	}
	if elevated {
		return errors.New("runtime database account must not have administrative privileges or membership")
	}
	return nil
}
