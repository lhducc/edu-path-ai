# Rà soát Git và Docker image trước deploy — 23/10/2026

Scope: read-only review of publishable local source, available local Git history and the existing release-candidate image. No commit, push, registry publication or VPS connection performed. Application/CI code unchanged. Raw reports and image export remain under ignored `data/review/push-review-20261023/`.

## Results

- GitHub API confirms `lhducc/edu-path-ai` is private at review time. Package visibility on GHCR has **not** been verified; check it separately before publishing.
- Gitleaks8.30.1: no findings in the Git-candidate source snapshot (~2.46MB) or available local history (one commit, all local refs). This is not a claim about unfetched remote branches or every credential ever used.
-308 candidate files were compared with209 locally known private values (runtime credentials and pilot student identities/account credentials): no matches. Only file locations/categories would be emitted on detection; raw values were not logged.
- Trivy0.76.1 offline secret scan: no findings in image `sha256:5a8d40b6967fbe3c8159301639eb241fd03b81b81d18007415bfd6b240e42482`. Known-private-value comparisons of `/app`, image configuration and history also had no matches. Image environment contains PATH/DATA_DIR/WEB_DIR/HTTP_ADDR, not provider keys, database passwords or JWT secrets.
- Dockerfile final stage copies only compiled backend and frontend distribution. Database contents and `/data` volume are not baked into this image. Public frontend assets contain the mascot, favicon and fonts; school/customer attribution is owner-authorized public product content.
- `.gitignore` excludes local data, actual env files, keys, logs, backups, exports, screenshots and agent state. No tracked file was found in the reviewed private-data/env/key/PDF/Office/dump/screenshot groups. `.dockerignore` excludes data/docs/env/keys and other local artifacts from the build context.

Scanner results lower risk; they are not proof that arbitrary personal data or every secret pattern is absent. This was a packaging/privacy review, not a fresh whole-application security or vulnerability audit.

## What to push

| Destination | Include | Exclude |
|---|---|---|
| Private Git repository | Reviewed `src/` including migrations014–021, prompt files, tests, dependency manifests/lockfiles; `deploy/`, `scripts/`, `.github/`; project instructions/docs; placeholder-only env examples and reviewed public assets | Actual `.env`/API keys/JWT/DB/SSH credentials; `data/`, rosters, student passwords, PDF/Word originals, DB dumps, uploads, QA screenshots/reports, dependency/build/cache folders |
| Private GHCR package | Fresh image built from the exact reviewed commit, tagged with commit SHA and recorded immutable digest | Running container/volume exports, a database snapshot, an image built with real secrets as ARG/ENV, or the stale local acceptance tag as the final release |
| VPS private storage | Original owner-approved5180 DB/uploads and production secrets through a separate protected transfer/configuration step | Acceptance5181 database with50 synthetic students; Git history or image layers used as data/secret storage |

The scanned local image precedes the last source-only preview lesson loader correction. Rebuild and scan the **exact final image** before publishing or deploying it; this review does not bless a later build automatically.

## Workflow behavior to account for

1. Push to `main` runs checks and automatically publishes a SHA-tagged GHCR image after frontend/backend/infrastructure/source-secret gates pass. This is an external publication side effect, even without a deploy.
2. `image-security` currently runs **after publication** and checks vulnerabilities before deployment. It does not run a Trivy image-secret scan. To make image scanning a pre-publication gate, build/load/scan locally in CI before pushing, then publish the same tested artifact. This is a proposed follow-up, **not implemented in this review**. Until changed, scan the final local release artifact before allowing publication and keep package access private.
3. VPS deployment requires manual workflow dispatch with `deploy=true` on main and the production environment. An ordinary push does not deploy to the VPS.
4. GHCR package privacy and production environment approval settings require separate remote verification. Do not assume repository privacy verifies either setting.

Verdict: no detected secret/known pilot identity leakage in the reviewed candidates. Proceed to a controlled release preparation step, not a blanket `git add . && git push`. Confirm the exact file manifest, final image scan and private package visibility before publication. Owner has not authorized a new push in this review request.

## Agreed release policy — owner confirmed 23/10/2026

Use `feat/`, `fix/`, `chore/`, `docs/`, `hotfix/`; owner explicitly removed the `codex/` prefix. Protect `main`, use pull requests and require CI before merging. Build and scan the exact image before publishing it to private GHCR. Production deployment remains a manual approval with backup, migration and smoke checks. Preserve the existing AI provider key and spending ceiling, installing secrets privately on the VPS. No additional staging server is required by this decision. Implementation and verification of these remote settings are still pending; no push or deployment performed by recording this agreement.
