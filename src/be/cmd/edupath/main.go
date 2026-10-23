package main

import (
	"context"
	"edupath/db"
	"edupath/internal/app"
	"edupath/internal/httpapi"
	"errors"
	"github.com/jackc/pgx/v5/pgxpool"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func run() error {
	if len(os.Args) > 1 && os.Args[1] == "health" {
		client := &http.Client{Timeout: 3 * time.Second}
		response, err := client.Get("http://127.0.0.1:8080/api/health")
		if err != nil {
			return err
		}
		defer response.Body.Close()
		if response.StatusCode != http.StatusOK {
			return errors.New("API health check failed")
		}
		return nil
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	config, err := app.LoadConfig()
	if err != nil {
		return err
	}
	poolConfig, err := pgxpool.ParseConfig(os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	poolConfig.MaxConns = 12
	pool, err := pgxpool.NewWithConfig(ctx, poolConfig)
	if err != nil {
		return err
	}
	defer pool.Close()
	if err = pool.Ping(ctx); err != nil {
		return err
	}
	client := &http.Client{Timeout: 85 * time.Second}
	a := &app.App{DB: pool, Config: config, AI: app.DeepSeek{Key: config.DeepSeekKey, Model: config.DeepSeekModel, Client: client}, Embed: app.Gemini{Key: config.GeminiKey, Model: config.EmbeddingModel, Client: client}}
	command := "serve"
	if len(os.Args) > 1 {
		command = os.Args[1]
	}
	if config.Production && (command == "serve" || command == "worker") {
		if err = a.VerifyRuntimeRole(ctx); err != nil {
			return err
		}
	}
	switch command {
	case "migrate":
		if err = db.Migrate(ctx, pool); err != nil {
			return err
		}
		return a.InitBudget(ctx)
	case "bootstrap":
		return a.Bootstrap(ctx, os.Getenv("BOOTSTRAP_USERNAME"), os.Getenv("BOOTSTRAP_PASSWORD"))
	case "bootstrap-empty":
		return a.BootstrapEmpty(ctx, os.Getenv("BOOTSTRAP_USERNAME"), os.Getenv("BOOTSTRAP_PASSWORD"))
	case "seed-classroom":
		host := poolConfig.ConnConfig.Host
		if config.Production || (host != "localhost" && host != "127.0.0.1" && host != "::1") {
			return errors.New("classroom seed requires a localhost development database")
		}
		return a.SeedClassroomDemo(ctx, os.Getenv("DEMO_PASSWORD"))
	case "worker":
		return a.Worker(ctx)
	case "serve":
		go func() {
			maintain := func() {
				taskCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
				defer cancel()
				if err := a.MaintainSecurityState(taskCtx); err != nil {
					slog.Error("security maintenance failed", "error", err)
				}
			}
			maintain()
			ticker := time.NewTicker(time.Minute)
			defer ticker.Stop()
			for {
				select {
				case <-ctx.Done():
					return
				case <-ticker.C:
					maintain()
				}
			}
		}()
		go func() {
			ticker := time.NewTicker(2 * time.Second)
			defer ticker.Stop()
			for {
				select {
				case <-ctx.Done():
					return
				case <-ticker.C:
					if err := a.ExpireDueSessions(ctx); err != nil {
						slog.Error("exam expiry failed", "error", err)
					}
				}
			}
		}()
		srv := &http.Server{Addr: config.Addr, Handler: httpapi.Server{App: a}.Routes(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 45 * time.Second, IdleTimeout: 90 * time.Second, MaxHeaderBytes: 16 << 10}
		go func() {
			<-ctx.Done()
			shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
			defer cancel()
			srv.Shutdown(shutdown)
		}()
		slog.Info("EduPath listening", "address", config.Addr)
		err = srv.ListenAndServe()
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	}
	return errors.New("unknown command")
}
func main() {
	if err := run(); err != nil {
		slog.Error("EduPath stopped", "error", err)
		os.Exit(1)
	}
}
