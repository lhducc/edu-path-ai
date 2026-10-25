# EduPath AI

Security remediation and verification: [current security status](docs/41_SECURITY_REMEDIATION.md). Production runtime uses a separate restricted DB role; known example secrets and malformed financial settings fail startup/preflight.

Production v0.2.0 is live at https://edupath-ai.id.vn/. See [verified release/reset checkpoint](docs/63_V020_PRODUCTION_RESET_EXECUTION.md) and [deployment runbook](docs/39_VPS_INFRASTRUCTURE.md). GitHub Actions tests and scans the exact image before publication; production deployment requires explicit approval and manual dispatch with an immutable digest. Merging alone does not deploy.

Responsive **web application**, React + TypeScript (not React Native), with a Go backend, PostgreSQL + pgvector, Gemini embeddings and DeepSeek generation.

## Repository and agent handoff

Shared project context, private-file rules and fresh-clone instructions: [repository and agent handoff](docs/42_REPOSITORY_AND_AGENT_HANDOFF.md). Keep `AGENTS.md` and reviewed `docs/` in Git; private env, user data, backups, raw QA screenshots and agent session state stay local. Never copy development secrets to production.

## Source layout

```text
src/
  fe/                 React web, mobile-first student/test flows
  be/
    cmd/edupath/      serve / worker / migrate / bootstrap commands
    internal/domain/ permissions, validation, scoring, budget arithmetic
    internal/app/    application services, data access and AI adapters
    internal/httpapi/ HTTP, JWT cookies, origin checks, SSE
    db/migrations/   versioned PostgreSQL migrations
deploy/              Docker image, production override, HTTPS proxy
scripts/             local setup and testing
docs/                business requirements, decisions and deployment guide
```

## Current scope

- Named accounts, JWT cookies, scoped access and explicit parent links.
- School dashboard, academic-year/class/subject catalogs, account directory, scoped assignments, activation/revocation and audit history. Classes can be configured for Grades 6–9; the learning demonstration currently uses Informatics 6.
- Separate workspaces for each actor, subject directory, searchable/filterable tables, contextual edit dialogs, task tabs and mobile navigation. Users with multiple assigned roles can switch workspaces.
- Subject Head PDF upload, extraction/embedding worker, lesson/unit mapping, review, publication and archive.
- Published lesson reading, completion and source-grounded AI assistant.
- Teacher manual/AI question drafts, editing, explicit publication.
- Waiting room, server-authoritative timed test, answer revisions, acknowledged autosave, idempotent submission, suspicious-event capture, SSE updates and deterministic grading.
- Knowledge-unit evidence and explainable mastery; parent/student only see released results.
- AI/manual improvement proposal, teacher review/edit/approval/rejection, student steps and linked reassessment.
- Parent-visible comments and AI summaries from permitted released facts.
- Transactional AI budget reservations shared across generation and embeddings; uncertain requests retain their reservation. No automatic provider calls without configured keys.

The `?preview=1` screen is an **isolated interactive frontend prototype**. It keeps synthetic changes in memory within one tab; switching roles preserves them, while reload/reset starts over. It never writes real academic data or calls the application AI providers and is not a completed classroom/RAG demonstration. See [the current frontend notes](docs/24_INTERACTIVE_FRONTEND.md) for supported workflows and limits. Use `?preview=1&screen=login` to review login without backend authentication.

## Local setup (Windows)

Requirements: Node.js 22.12+ (or a newer supported LTS), Go 1.26.10+ (Go can download the toolchain), Docker Desktop with Compose v2. Native Windows `worker` also needs Poppler `pdftotext`; the Docker image already includes it.

Run from the project root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1
docker compose up -d db
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backend.ps1 migrate
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backend.ps1 bootstrap
cd src/fe
npm ci
npm run build
cd ../..
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backend.ps1 serve
```

Open **http://localhost:8080**. Read your initial Admin username/password privately from `.env`; do not paste secrets into chat. Bootstrap refuses an installation that already contains users. No default production password is shipped.

To preview UI only: `cd src/fe; npm run dev`, then open `http://localhost:5173/?preview=1`. This preview needs no backend, API key or textbook. For authenticated Vite development, set `PUBLIC_URL=http://127.0.0.1:5173` for the backend and use that exact origin.

Set `GEMINI_API_KEY` and `DEEPSEEK_API_KEY` in the private `.env` only when ready to spend. Before enabling them, verify current prices, terms and Vietnamese retrieval quality. The application ceiling is USD 2.50 across the campaign by default; it is not an exact VND billing guarantee. See [deployment guide](docs/16_DEPLOYMENT_AND_VERIFICATION.md).

On Windows, scripts/setup.ps1 creates distinct runtime/migration credentials and restricts private-file permissions. scripts/backend.ps1 migrate uses the administrative connection and provisions the runtime role; serve/worker use the restricted connection and remove administrative/bootstrap credentials from their environment. Existing local configurations require POSTGRES_RUNTIME_PASSWORD and MIGRATION_DATABASE_URL; never rotate an existing database password just by editing .env.

Run the worker separately:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backend.ps1 worker
```

## Tests

For the local LMS onboarding/gradebook/practice workflow, see [operator guide](docs/19_LIFELONG_LMS_WORKFLOWS.md). Admin opens **Khóa & nhập học**, **Liên kết phụ huynh**; teachers use **Ngân hàng câu hỏi**, **Kiểm tra**, **Sổ điểm**; students use **Ôn luyện**, **Sổ liên lạc**. Confirm a class academic year before intake or recording official grades. Temporary credentials are individual, expire after seven days and require a first password change. Existing accounts remain intact.

Class enrollment does not choose a subject: Admin configures **Lớp học → Chương trình môn học** once for the class. Students inherit that curriculum; transfers inherit the destination class curriculum. Subject Heads are assigned subjects without a class. See the [latest scope correction](docs/20_CLASS_CURRICULUM_AND_STAFF_SCOPE.md).

```powershell
cd src/fe
npm test
npm run build
cd ../..
docker compose exec -T db createdb -U edupath edupath_test
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-backend.ps1
```

Create the test database only once. Integration tests use temporary schemas in `edupath_test` and clean up only those schemas. Without `TEST_DATABASE_URL`, integration tests are explicitly skipped; unit tests still run.

After local API startup, `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke-local.ps1` checks health, Admin login, JWT cookie, overview, budget validation and logout without printing credentials. It logs out the local bootstrap Admin, revoking that account's other JWTs too; do not run it against production.

## What still needs real inputs

- Bài3–4 of **Tin học6 — Kết nối tri thức với cuộc sống** have eight published source PDFs in the current demo. Additional content still requires source metadata and individual review; native extraction alone does not establish faithful illustrations/tables.
- Provider credentials and live grounding/cost validation. Do not send student identities or the whole textbook to the generation model.
- Public hosting and CI/CD are operational; future production changes still require separate release approval. Keep the previous image and verified DB/uploads backups. See docs63 for the current release and remaining operational checks.
- Phone checks on actual Android Chrome and iOS Safari, including network interruption. Browser viewport checks do not reproduce mobile OS background behavior.
- Automatic year rollover, full timetable/ERP, advanced OCR/import and notifications remain outside the agreed implementation. Shared subject catalogs and grade-scoped knowledge/assessment/AI workflows are implemented and tested with isolated fixtures. Actual textbook and live AI quality are not yet accepted; real demo setup remains Informatics 6. See [scope revision](docs/18_UX_AND_SCHOOL_SCOPE.md) and [current checkpoint](docs/17_SESSION_CHECKPOINT.md).
