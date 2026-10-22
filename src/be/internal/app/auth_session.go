package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

// Logout revokes all tokens issued for the current version, including copied cookies.
func (a *App) Logout(ctx context.Context, u domain.User) error {
	return a.Change(ctx, u, "USER_LOGGED_OUT", u.ID, func(tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, "UPDATE users SET token_version=token_version+1 WHERE id=$1 AND school_id=$2 AND token_version=$3", u.ID, u.SchoolID, u.TokenVersion)
		if err != nil {
			return err
		}
		if tag.RowsAffected() != 1 {
			return Fail(401, "UNAUTHENTICATED", "Phiên đăng nhập đã kết thúc.")
		}
		return nil
	})
}
