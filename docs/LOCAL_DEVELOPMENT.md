# EduPath AI — Local development

See the [repository handoff](42_REPOSITORY_AND_AGENT_HANDOFF.md) for current project status and private-file rules. Keep local credentials, school data and backups out of Git.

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

Set `GEMINI_API_KEY` and `DEEPSEEK_API_KEY` in the private `.env` only when ready to spend. Before enabling them, verify current prices, terms and Vietnamese retrieval quality. The application ceiling is USD 2.50 across the campaign by default; it is not an exact VND billing guarantee. See [deployment guide](16_DEPLOYMENT_AND_VERIFICATION.md).

On Windows, scripts/setup.ps1 creates distinct runtime/migration credentials and restricts private-file permissions. scripts/backend.ps1 migrate uses the administrative connection and provisions the runtime role; serve/worker use the restricted connection and remove administrative/bootstrap credentials from their environment. Existing local configurations require POSTGRES_RUNTIME_PASSWORD and MIGRATION_DATABASE_URL; never rotate an existing database password just by editing .env.

Run the worker separately:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backend.ps1 worker
```

## Tests

For the local LMS onboarding/gradebook/practice workflow, see [operator guide](19_LIFELONG_LMS_WORKFLOWS.md). Admin opens **Khóa & nhập học**, **Liên kết phụ huynh**; teachers use **Ngân hàng câu hỏi**, **Kiểm tra**, **Sổ điểm**; students use **Ôn luyện**, **Sổ liên lạc**. Confirm a class academic year before intake or recording official grades. Temporary credentials are individual, expire after seven days and require a first password change. Existing accounts remain intact.

Class enrollment does not choose a subject: Admin configures **Lớp học → Chương trình môn học** once for the class. Students inherit that curriculum; transfers inherit the destination class curriculum. Subject Heads are assigned subjects without a class. See the [latest scope correction](20_CLASS_CURRICULUM_AND_STAFF_SCOPE.md).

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

## Verification boundaries

Before a classroom rollout, verify source quality, model grounding, costs, and recovery from interruptions on real Android and iOS devices. Do not send student identities or a whole textbook to the model. See the [security notes](41_SECURITY_REMEDIATION.md) and [deployment runbook](39_VPS_INFRASTRUCTURE.md). Production deployment requires separate approval, an immutable image digest and verified backups.
