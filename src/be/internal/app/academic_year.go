package app

import (
	"context"
	"edupath/internal/domain"
)

// Legacy transport uses the same state/review policy as the shared setup workspace.
func (a *App) YearAction(ctx context.Context, u domain.User, id, action string) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	if action != "open" && action != "close" {
		return InvalidState
	}
	_, err := a.SetupChange(ctx, u, action+"-year", setupMap{"yearId": id})
	return err
}
