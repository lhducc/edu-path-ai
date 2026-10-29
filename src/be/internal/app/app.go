package app

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/netip"
	"os"
	"time"

	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Error struct {
	Status        int
	Code, Message string
}

func (e *Error) Error() string                { return e.Message }
func Fail(status int, code, msg string) error { return &Error{status, code, msg} }

var Forbidden = Fail(403, "FORBIDDEN_SCOPE", "Bạn không có quyền thực hiện thao tác trong phạm vi này.")
var InvalidState = Fail(409, "INVALID_STATE_TRANSITION", "Trạng thái đã thay đổi. Vui lòng tải lại trước khi tiếp tục.")

type Config struct {
	Addr, PublicURL, JWTSecret, DataDir, WebDir, DeepSeekKey, DeepSeekModel, GeminiKey, EmbeddingModel string
	Production                                                                                         bool
	Budget, InputPrice, OutputPrice, EmbeddingPrice                                                    int64
	TrustedProxyCIDRs                                                                                  []netip.Prefix
}

func env(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

type App struct {
	DB     *pgxpool.Pool
	Config Config
	AI     Generator
	Embed  Embedder
}
type Queryer interface {
	Query(context.Context, string, ...any) (pgx.Rows, error)
	QueryRow(context.Context, string, ...any) pgx.Row
	Exec(context.Context, string, ...any) (pgconn.CommandTag, error)
}

func ID() string {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}
func Rows(ctx context.Context, q Queryer, sql string, args ...any) ([]map[string]any, error) {
	rows, err := q.Query(ctx, sql, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []map[string]any{}
	for rows.Next() {
		v, err := rows.Values()
		if err != nil {
			return nil, err
		}
		m := map[string]any{}
		for i, f := range rows.FieldDescriptions() {
			m[string(f.Name)] = v[i]
		}
		out = append(out, m)
	}
	return out, rows.Err()
}
func One(ctx context.Context, q Queryer, sql string, args ...any) (map[string]any, error) {
	rows, err := Rows(ctx, q, sql, args...)
	if err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, Fail(404, "NOT_FOUND", "Không tìm thấy nội dung.")
	}
	return rows[0], nil
}
func JSON(v any) []byte { b, _ := json.Marshal(v); return b }
func (a *App) Audit(ctx context.Context, q Queryer, u domain.User, action, id string, details any) error {
	_, err := q.Exec(ctx, "INSERT INTO audit_logs(school_id,actor_id,action,entity_id,details,request_id) VALUES($1,$2,$3,$4,$5,$6)", u.SchoolID, u.ID, action, id, JSON(details), RequestID(ctx))
	return err
}

type requestKey struct{}

func WithRequestID(ctx context.Context, id string) context.Context {
	return context.WithValue(ctx, requestKey{}, id)
}
func RequestID(ctx context.Context) string { s, _ := ctx.Value(requestKey{}).(string); return s }
func (a *App) Change(ctx context.Context, u domain.User, action, id string, fn func(pgx.Tx) error, details ...any) error {
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err = fn(tx); err != nil {
		return err
	}
	var recorded any = map[string]string{}
	if len(details) > 0 {
		recorded = details[0]
	}
	if err = a.Audit(ctx, tx, u, action, id, recorded); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
func require(u domain.User, role, class string) error {
	if !u.CanCourse(role, class) {
		return Forbidden
	}
	return nil
}
func stringValue(m map[string]any, k string) string { s, _ := m[k].(string); return s }
func intValue(m map[string]any, k string) int {
	switch v := m[k].(type) {
	case int:
		return v
	case int32:
		return int(v)
	case int64:
		return int(v)
	case float64:
		return int(v)
	case pgtype.Numeric:
		n, err := v.Float64Value()
		if err == nil && n.Valid {
			return int(n.Float64)
		}
	}
	return 0
}
func asTime(v any) time.Time { t, _ := v.(time.Time); return t }
func checkChanged(tag pgconn.CommandTag, err error) error {
	if err != nil {
		return err
	}
	if tag.RowsAffected() != 1 {
		return InvalidState
	}
	return nil
}
func (a *App) InitBudget(ctx context.Context) error {
	_, err := a.DB.Exec(ctx, "INSERT INTO ai_budget(id,ceiling) VALUES(1,$1) ON CONFLICT(id) DO NOTHING", a.Config.Budget)
	return err
}
func safeError(err error) error {
	var ae *Error
	if errors.As(err, &ae) {
		return err
	}
	return fmt.Errorf("operation failed: %w", err)
}
