# Deployment and verification

**Latest infrastructure preparation — 2026-10-21:** follow [39_VPS_INFRASTRUCTURE.md](39_VPS_INFRASTRUCTURE.md) for the GitHub Actions/GHCR digest release and production setup. The production override now runs prebuilt images, hides both DB/API host ports, and makes the AI worker opt-in. The older source-build production commands below are historical and superseded; no VPS has been deployed by this preparation.

## Latest local frontend verification — 2026-10-19

Interactive frontend prototype at `http://localhost:5173/?preview=1`, independent of backend. 35 FE tests and TypeScript/Vite build passed. Login/StudentHome/join viewport, quiz/assessment interactions and role-specific pages were checked in-browser; details and evidence in [24_INTERACTIVE_FRONTEND.md](24_INTERACTIVE_FRONTEND.md). No backend/schema change, application AI provider call or real academic writes. Docker engine was unavailable, so no new image/8080 update or HTTP smoke is claimed in this revision. Earlier Docker/HTTP verification below is historical.

## Confirmed delivery boundary

2026-10-14: user has no VPS/hosting/domain yet and requested **deployment configuration first**. Do not report the app as publicly deployed. Production secrets, the source textbook, API keys and an external backup destination have not been supplied.

## Production preparation

The production override starts with API memory limited to 512 MiB and worker memory to 1 GiB / 0.75 CPU, both with PID limits. These protect the exam API from background work; validate and adjust them on the actual host and PDF, rather than treating them as proven sizing.

1. Choose a host and a domain. A 2 vCPU / 4 GB VPS is a starting point to measure, not a capacity guarantee. OCR/embedding jobs should not compete without resource controls with a scheduled exam.
2. Copy the repository; create a private `.env` using `.env.example`. Use independent long random passwords/JWT secret; set `DOMAIN`, `APP_ENV=production`, `PUBLIC_URL=https://your-domain`. Pin and record the tested container image digests for the release.
3. Point DNS to the server. Allow 80/443 and restricted administration access; PostgreSQL is **not** exposed by the production override. Caddy obtains the HTTPS certificate when DNS/ports are correct.
4. Build and start the database, apply migrations explicitly, bootstrap the first Admin once, then start API/worker/proxy:

```sh
docker compose -f compose.yml -f deploy/compose.production.yml build
docker compose -f compose.yml -f deploy/compose.production.yml up -d db
docker compose -f compose.yml -f deploy/compose.production.yml run --rm api migrate
docker compose -f compose.yml -f deploy/compose.production.yml run --rm api bootstrap
docker compose -f compose.yml -f deploy/compose.production.yml up -d
```

5. Verify `https://your-domain/api/health`, login, logout/revocation and correct role scope. Do not use test users/passwords from integration fixtures in production.

The image provides an internal HTTP health command. Compose checks API readiness before starting the production proxy. API and worker share `EDUPATH_IMAGE` (default `edupath-app:local`); use an immutable release tag/digest when shipping. Remove bootstrap credentials from the server environment after the initial Admin is created.
6. Provision Teacher, Subject Head, Student and Parent accounts with explicit links. Review the actual source PDF, enter curriculum/knowledge units, upload it, map extracted chunks and publish only after review. A replacement archives the prior active version while preserving provenance.
7. Set API keys via the server's private environment, update conservative model prices and restart API/worker. Run a small approved-book retrieval test before opening AI to students. Keys are server-only.

## Data and recovery

- PostgreSQL and original PDFs use separate persistent volumes. A redeploy must preserve both. Never run `docker compose down -v` against classroom data.
- Back up PostgreSQL using a consistent database backup (`pg_dump` custom format is sufficient for the pilot), and back up the uploads volume. Copy encrypted backups **outside the VPS**. A backup stored only on that VPS does not protect against VPS loss.
- `bash deploy/backup.sh` writes a private database dump, PDF archive and checksum manifest to a new directory in `data/backups` (or `EDUPATH_BACKUP_ROOT`). It never overwrites earlier backups. Schedule outside processing/exam windows; arrange encryption and external transfer on the selected host. This helper does not imply those external operations are configured.
- Schedule backups based on the loss window the school agrees to, and take one before/after important classroom sessions and before migrations. Restore into a separate database and verify users, source provenance, participant counts and results before declaring backup ready.
- Retain prior application images. Back up before migrations; recovery may require restoring the compatible database backup, not only switching the image.
- Monitor HTTPS/health, worker availability, disk space, database errors, answer failures and AI budget/reservations. Do not log raw passwords, tokens, textbook chunks or unnecessary student data.
- One VPS remains a single point of failure. No high-availability or enterprise SLA is claimed.

## AI budget

- `AI_BUDGET_MICRO_USD=2500000` = USD 2.50 application ceiling for the whole campaign, no monthly reset. At the planning FX rate 27,000 VND/USD this is 67,500 VND, leaving a buffer within the 100,000 VND allowance. Real provider payment amounts and minimum top-up may differ.
- Generation reserves a byte-based conservative input estimate plus bounded output at configured peak/cache-miss prices. Embeddings use a conservative byte-based estimate, so the internal ledger can overestimate real billing.
- `spent + reserved` is checked and updated under a database row lock before every provider call. Every retry is a new explicit budgeted request; the app does not retry automatically.
- An interrupted provider call keeps its reservation as `UNCERTAIN`. A stale `RESERVED` request becomes uncertain after 15 minutes; it is never automatically refunded. Admin must confirm the actual provider charge and record a billing reference in the budget panel. No amount defaults to zero.
- Reconciliation records already-incurred charges accurately, even if they exceed the reservation or ceiling. Admission of new calls remains capped. A known charge cannot silently be reduced to a guessed zero; actual costs above the reservation leave AI paused. Every reconciliation records actor, amount and reference in audit logs.
- After all pending/uncertain calls are resolved, Admin explicitly confirms model/price review before resuming. Resume cannot increase the ceiling and is rejected if the remaining budget is exhausted. Migration, restart and reconciliation do not automatically unpause or refill the budget. Provider-billing import is not implemented.
- No automatic fallback to a more expensive model. Model/price changes require explicit configuration review. A measured cost above its reservation freezes new AI work for review.
- Book embeddings are reused on processing retry when content/model are unchanged. Query embeddings still cost per query. A change of embedding model requires re-embedding and review of the active source; do not mix models.

## Exam correctness and mobile behavior

- No questions in waiting-room payloads; no answer key before teacher release. Join codes do not bypass identity/enrollment checks.
- Server time defines the end; revisions prevent stale saves from overwriting newer answers. Final submission/grade/evidence are atomic and idempotent.
- The phone shows save state and retains pending answers in the open page for retry. **This is not offline exam support**: unacknowledged answers are not guaranteed to survive a forced reload, process kill or OS eviction. Do not display them as saved.
- Worker finalizes expired sessions independently of document processing. Fullscreen is not required. Client focus/visibility events are evidence only; mobile app switching, incoming calls and power saving can create gaps or events.
- Link reassessment while its session is in the waiting room; its questions must cover the path's KnowledgeUnits. It updates the same evidence profile. Path completion means a reassessment was submitted, not that a mastery target is scientifically established.

## Verification record

### Rounded education UI / grouped navigation — 2026-10-17

- Removed the space-consuming preview banner; preview controls are in a closed topbar disclosure (icon on mobile). Production role assignments/authorization unchanged. Actor navigation is grouped with short descriptions; unit checks ensure every actor's existing page appears once without adding other actors' pages.
- Nunito 400/600/700/800/900 is served locally with its SIL OFL license. Font and cyan/radius/shadow values observed from the public reference page; brand robot and students use original soft 2D artwork, not that site's mascot. Prompt and selected asset: `docs/artwork/edupath-robot-soft-2d.prompt.md` and `.png`.
- 20 FE tests, TypeScript/Vite build and final Docker build passed. Local API/database/worker healthy; HTTP smoke passed after final image update. No backend/schema changes or Go suite rerun.
- Browser QA resumed successfully on localhost:8080 after refresh: Student desktop and 390px, menu role switching to Admin, class table/curriculum modal, Student drawer, login desktop and 360px. No horizontal overflow on checked Student390/login360; local Nunito loading checked. Preview-menu Escape closes and restores focus. Desktop curriculum grid fits the checked viewport after the spacing fix. These checks do not certify all forms, keyboard behavior on real devices, or real classroom mutations.
- Screenshots: `screenshots/education-workspace-student.jpg`, `education-workspace-mobile.jpg`, `education-login-2d.jpg`. Previous blocked-browser notes below are historical. Operator/design scope: latest section of document 21. No public deployment or live learning-AI provider call.

### Frontend workspace revision — 2026-10-17

- Frontend only: compact/collapsible sidebar, viewport shell with content scrolling, management tables and shared native dialogs. Original AI robot artwork replaces the garden illustration; no owl assets from the trial are shipped. Existing API/domain/schema and review gates retained.
- 17 frontend tests, TypeScript/Vite build and final Docker build passed. Local API/database/worker healthy and HTTP smoke passed after image update. No Go suite rerun for this frontend-only revision, no public deployment and no application AI provider call.
- Visual acceptance of the updated pages remains pending: browser timed out on temporary Vite loopback server and blocked its data-URL error page on reload. Browser work stopped; temporary dev server stopped. Do not cite older UI screenshots as evidence for this revision. Full scope, artwork prompt location and remaining checks: document 21.

### Class curriculum and staff scope — 2026-10-16; local restart 2026-10-17

- Migration 010 applied locally on October 16 after private backup `data/backups/pre-class-scope-6b06450600734e599da190dd0fc36795/database.dump` (99,307 bytes; restoration not rehearsed). Student course access derives from current enrollment and class curriculum; school roles and subject heads no longer require fabricated class assignments. Operator rules and superseded intake semantics: document 20.
- October 16: 37 top-level Go tests, 15 frontend tests, Go vet, TypeScript/Vite build and Docker build passed. Tests cover empty-curriculum identity without empty-course access, parent provisioning, destination curriculum on transfer, school/subject head boundaries, JWT revocation and curriculum restrictions. Forty concurrent service save/submissions passed in 0.6302361 seconds; not an HTTP capacity benchmark.
- HTTP smoke passed after migration 010. On October 17 the existing local images were restarted; API, database and worker reported healthy, and HTTP smoke passed again, including Admin overview/school/intake, HttpOnly cookie, billing validation, private-file protection and logout. No source changes or full test rerun on October 17.
- October 16 preview observations: subject-head overview/navigation, intake without subject selection and class curriculum entry buttons. Current evidence: `screenshots/subject-head-scope.jpg` and `screenshots/intake-class-only.jpg`. The older `lms-onboarding.jpg` has obsolete intake fields.
- Supplemental visual checks of the curriculum dialog, staff-role dependent fields and responsive layouts remain pending: browser policy blocked acquiring the local tab on October 17, and browser work stopped. Automated UI coverage does not substitute for these pending visual checks. No classroom records, public deployment or paid AI calls were made.

### Longitudinal LMS revision — 2026-10-16

- 34 top-level Go tests passed with PostgreSQL integration schemas, including HTTP first-login denial and JWT replacement/revocation, distinct temporary passwords, expiry/reset, duplicate intake, enrollment history/stale exam join, practice answer secrecy/isolation/snapshot grading, grade publication/corrections/history and atomic/idempotent score imports. `go vet ./...` passed.
- 11 frontend tests and final TypeScript/Vite build passed; final Docker image built. No new dependency or live provider call.
- Test helper now prepares pgvector in test database `public` before parallel Go packages, avoiding extension ownership by a temporary schema. No application data is copied into tests.
- Pre-LMS backup: `data/backups/pre-lms-8c5001af296f4baf949877035d82f7f5/database.dump`, 73,142 bytes. Migrations 008–009 applied to local app database after backup. Existing identities, attempts and grades preserved; no student/cohort/year/academic fixture seeded into app DB.
- Local API/database healthy, worker running. Real HTTP smoke passed Admin login, HttpOnly JWT, school/Intake collections, private-file protection, billing validation and logout. The end-to-end new academic mutations were exercised on isolated PostgreSQL test schemas; no real classroom onboarding was performed.
- UI preview reviewed desktop intake, teacher bank/single-subject display and score-import form; parent communication sheet at 390px had no page overflow. Preview intentionally does not create credentials, import scores or show fabricated official gradebook records. Password-gate HTTP and server-rendered UI checked; actual mobile keyboards, real devices and file uploads with classroom data remain unverified.
- Basic bank import stages one JSON question per file for review; score imports accept TSV/TXT or pasted tab columns. Word/PDF bank import, bulk question import and legacy-profile bulk normalization are not implemented. Practice answer choices are not autosaved before submission. No term average, automatic promotion, self-service parent pairing or new AI prompt was invented.

Current operator instructions: document 19. Still local/dev only; no public deployment or paid AI use.

### Current local revision — 2026-10-16

- User delivery boundary: local/dev only. Base Compose binds database/API to loopback and now also applies API/worker memory/PID limits and worker CPU limit. Production override was not used.
- 28 top-level Go tests passed with isolated PostgreSQL test schemas (plus full-loop subtests for TIN6/Grade 6, TOAN6/Grade 6 and TIN6/Grade 7); `go vet ./...` passed. Includes scoped database foreign keys, school administration, revocation, publication governance, exam expiry without an active teacher and queue retry attribution.
- 40 concurrent application-service save/submissions passed in 0.491 seconds in this run; this is not HTTP/Internet capacity acceptance.
- Seven frontend tests and TypeScript/Vite build passed. Final Docker build passed. No dependency changed; no new dependency audit was run in this revision.
- Pre-migration database dump saved privately under `data/backups/pre-subject-0ed4718fc076441aa1a638e7b8037c92/database.dump` (60,764 bytes). Migrations through 007 applied; API/database healthy and worker started. This dump has not been restore-tested.
- Real local HTTP smoke passed Admin login, HttpOnly JWT, school overview/admin collections, billing input rejection, private-file protection and logout/revocation.
- UI preview checks: desktop Admin dashboard/account search/detail, teacher class filter/individual support, Head governance navigation and Parent single page title. Student 390px and exam 360px showed no horizontal page overflow; answer selection and submission confirmation worked. Screenshots are synthetic previews, not academic evidence.
- No official textbook imported, live AI call, paid API use or public deployment. Real mobile devices, full network failure scenarios and provider quality still require verification.

### Historical verification — 2026-10-14

Verified locally on 2026-10-14 after resuming:

- 19 Go tests passed with the PostgreSQL integration database, including the improvement/reassessment loop, scope boundaries, exam transitions and budget reconciliation. `go vet ./...` passed.
- The 40-participant concurrent save/submission service test passed in 3.356 seconds in this run. This is a functional integrity check, not an HTTP/Internet load test or assurance about a purchased VPS.
- Three frontend tests passed; the production build passed; full dependency audit reported zero vulnerabilities.
- The final Docker image built, migrations through `005` applied locally, API/PostgreSQL reported healthy and the worker started without logged errors.
- Real local HTTP smoke checks passed health, Admin login, HttpOnly JWT, overview, invalid billing reconciliation rejection, static secret protection and logout/revocation. No credentials were printed.
- Responsive fixture checks covered student/exam screens at 360/390px and desktop; answer selection and pre-submission confirmation worked. These checks use synthetic preview data, not textbook acceptance evidence.
- `deploy/backup.sh` passed Bash syntax validation in the application container. The helper has not yet been run end-to-end on a production host, and no restoration or external transfer has been verified.

No paid provider calls or public deployment were performed.

Still required before classroom production: actual-book retrieval accuracy/citation review, live API usage reconciliation, restore rehearsal on the chosen host, real Android/iOS checks and a realistic timed multi-question network test.
# Cập nhật kiểm chứng frontend — 17/10/2026

Đợt task-first UI đã hoàn tất local theo [22_TASK_FIRST_UX.md](22_TASK_FIRST_UX.md). 26 FE tests, TypeScript/Vite/Docker build và HTTP smoke cuối passed; API/DB/worker healthy. Browser kiểm tra các màn chính theo vai trò, Student và bảng lớp mobile390px, modal và page editor, không thực hiện ghi dữ liệu học vụ hoặc gọi AI live. Bằng chứng/giới hạn ở docs/22; chưa nghiệm thu điện thoại thật, phụ huynh nhiều con với API thật hoặc toàn bộ sản phẩm. Chỉ local/dev, không public deploy. Các mục phía dưới giữ lịch sử triển khai.

