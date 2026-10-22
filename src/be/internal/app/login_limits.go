package app

import (
	"context"
	"github.com/jackc/pgx/v5"
)

var loginLimited = Fail(429, "LOGIN_LIMIT", "Đã thử đăng nhập nhiều lần. Vui lòng thử lại sau.")

// Serialize only small limiter transactions, never password hashing or login itself.
func lockLoginLimits(ctx context.Context, tx pgx.Tx) error {
	_, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(7261842)")
	return err
}
func bumpLoginLimit(ctx context.Context, tx pgx.Tx, key string, window int) error {
	_, err := tx.Exec(ctx, `INSERT INTO login_limits(key,attempts,reset_at) VALUES($1,1,now()+make_interval(secs=>$2)) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN login_limits.reset_at<=now() THEN 1 ELSE login_limits.attempts+1 END, reset_at=CASE WHEN login_limits.reset_at<=now() THEN now()+make_interval(secs=>$2) ELSE login_limits.reset_at END`, key, window)
	return err
}
func (a *App) checkLoginRate(ctx context.Context, username, ip string) error {
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err = lockLoginLimits(ctx, tx); err != nil {
		return err
	}
	// Expired keys must not occupy the cardinality limit until a worker runs.
	if _, err = tx.Exec(ctx, "DELETE FROM login_limits WHERE reset_at<=now()"); err != nil {
		return err
	}
	var blocked bool
	if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM login_limits WHERE (key=$1 AND attempts>=1000) OR (key=$2 AND attempts>=300) OR (key=$3 AND attempts>=15))`, "burst-ip:"+ip, "fail-ip:"+ip, "account:"+username).Scan(&blocked); err != nil {
		return err
	}
	if blocked {
		return loginLimited
	}
	var count int
	if err = tx.QueryRow(ctx, "SELECT count(*) FROM login_limits").Scan(&count); err != nil {
		return err
	}
	if count >= 19998 {
		return loginLimited
	}
	if err = bumpLoginLimit(ctx, tx, "burst-ip:"+ip, 60); err != nil {
		return err
	}
	var known bool
	if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM users WHERE username=$1 AND active)", username).Scan(&known); err != nil {
		return err
	}
	// Reserve the account attempt before hashing so concurrent guesses cannot race the limit.
	if known {
		if err = bumpLoginLimit(ctx, tx, "account:"+username, 900); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}
func (a *App) recordLoginFailure(ctx context.Context, ip string) error {
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err = lockLoginLimits(ctx, tx); err != nil {
		return err
	}
	var count int
	if err = tx.QueryRow(ctx, "SELECT count(*) FROM login_limits").Scan(&count); err != nil {
		return err
	}
	if count >= 19998 {
		return loginLimited
	}
	if err = bumpLoginLimit(ctx, tx, "fail-ip:"+ip, 900); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
