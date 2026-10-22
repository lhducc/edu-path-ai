# EduPath backend

Go backend using the existing application/domain/HTTP layers and PostgreSQL migrations.

```text
cmd/edupath/         startup, dependency wiring and explicit local commands
internal/domain/    provider-independent domain types and rules
internal/app/       use cases, scoped queries, transactions and audit
internal/httpapi/   HTTP contracts, authentication boundary and route handlers
db/migrations/      ordered, transactional schema changes
```

Tests stay beside their Go packages as `*_test.go`. Database tests require an isolated `TEST_DATABASE_URL`; a passing run without that variable does not prove integration behavior.

The manual classroom integration is in `quiz_catalog.go` (authoring/delivery/practice), `classroom_tests.go` (test workspace using existing Assessment/TestSession), `exam_answers.go` (clear and expiry), and `httpapi/classroom.go` (transport). The synthetic seed is isolated in `classroom_demo.go`; it does not call AI or generate student results.

Authentication HTTP contracts/cookies live in `internal/httpapi/auth.go`; credential verification is in `internal/app/auth.go`, and audited session revocation is in `internal/app/auth_session.go`. See [authentication verification](../../docs/38_AUTHENTICATION_INTEGRATION.md).

This remains an incremental architecture: application services currently contain SQL, and existing large packages have not been converted into separate business modules. Split at real boundaries as those modules grow; do not introduce an interface for every query or put business rules in HTTP handlers.

See [the manual classroom scope and verification](../../docs/37_MANUAL_CLASSROOM_BACKEND.md) for local commands, supported configurations and acceptance status.
