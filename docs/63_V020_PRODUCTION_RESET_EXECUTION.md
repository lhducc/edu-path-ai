# v0.2.0 production release and demo reset — 24/10/2026

Production is live at https://edupath-ai.id.vn/. Owner explicitly approved reset and deployment after local Word acceptance. This execution checkpoint supersedes the earlier pending/no-deploy statements in docs58/60/62.

- Merged PR4: https://github.com/lhducc/edu-path-ai/pull/4, all application, infrastructure, source-secret and exact-container security gates passed.
- Source: `d5307adaa9f3fa0283471bc58f17a3501510ddd9`.
- Scanned immutable image: `ghcr.io/lhducc/edu-path-ai@sha256:81c31487a11e09001c44bf77964e9a86e117debfc07e2ca8110b01594a355a37`.
- Successful manual production workflow: https://github.com/lhducc/edu-path-ai/actions/runs/39997352126.
- Release/tag: https://github.com/lhducc/edu-path-ai/releases/tag/v0.2.0.
- Redundant push workflow39997350037 on the same SHA was canceled before publication; the manual release workflow reran all required gates and scanned/published/deployed its own exact artifact. No gate was bypassed.

## Deployed behavior

Class setup/handover fixes from docs58 and Word import/quota changes from docs62 are live. No new dependency or database migration beyond021. Word answers remain teacher reviewed; AI enrichment is an explicit budgeted operation. Removing the ten-turn demo quota does not remove the spending ceiling or official-test AI lock. Preview uses mock AI; authenticated production uses the existing scoped provider integration.

## Backup and reset execution

Before maintenance, backup `edupath-20261023T173543Z-Jg72AT` was copied into ignored private local storage, checksummed and restored into a new isolated local DB; all eight restored PDFs matched knowledge-version checksums. Reset was rehearsed with rollback and commit on that restore. It preserved70 users,68 enrollments, two lessons and eight published sources while clearing the selected academic data and draft6A1.

After the new release was healthy, the API/worker were stopped under the production deployment lock. A fresh DB/uploads backup `edupath-20261023T175135Z-fu0os2` was created and checksummed. Its database was restored into a temporary DB on the VPS and the exact reset script was applied there. Production rollback output matched the fresh-restore rehearsal exactly before the approved commit. Academic-year triggers, FK checks, protected-table fingerprints, scope/class/schema guards and reset audit were retained. The API restarted healthy; the temporary VPS rehearsal DB was removed. The fresh backup was copied off VPS and its checksums verified again locally.

The reset cleared all question bank items/versions, assessments/questions/sessions/rosters/answers/evidence/events, attempts/grades, progress/chat, paths/comments, quiz decks/deliveries and generated AI artifacts for the demo school. Only the approved empty, unassigned draft6A1 was removed. Subject catalog entries were retained; removing its two class-subject links did not remove subjects from the school.

Post-reset state verified:

| Kept | Count |
|---|---:|
| Accounts and existing password state |70|
| Existing enrollments |68|
| Classes6A4/6A7 |2|
| Prepared lessons Bài3/Bài4 |2|
| Published source PDFs |8|

Bank items, assessments, sessions and the checked academic/generated-data tables are empty. Reset audit exists. Profiles, school roles, teacher assignments, year/catalog/grades6–9, knowledge content, existing audit, AI call/request ledger and cost budget were protected by in-transaction comparisons. No bootstrap/reseed, password reset, AI-budget reset, paid AI probe or synthetic QA data promotion occurred. Subsequent owner use may legitimately change these counts; this is an execution snapshot.

## Verification and recovery

HTTPS health and all three containers are healthy. Admin/teacher/student login, scoped overview reads, admin setup access and empty teacher bank passed. Student admin/bank access is denied; a published textbook page renders as PNG. Real production browser shows the new Word entry, clean bank and exactly6A4/6A7 with Bài3/Bài4. Production Word upload/paid enrichment was not used as a probe, so the clean bank is preserved for the client. Prior real QA Word upload compared all10 stems,40 options and10 keys; edit/save/reload persisted a manual explanation as DRAFT.

Previous image is retained as `ghcr.io/lhducc/edu-path-ai@sha256:705107117df09e5c643f189e7fa1f133431bb51420eea2f694ab87a26dbebcdd`. Backups remain private under `/home/deploy/edupath/backups` and ignored local `data/release-20261024`. Image rollback alone cannot restore deleted records; restore the verified DB/uploads backup if a data rollback is required and account for any post-maintenance writes.

Detailed private receipts and screenshot remain under ignored local `data/release-20261024`; production maintenance receipts are in the private `/home/deploy/edupath/maintenance-20261024` directory. Runtime secrets were not printed, published or changed. No automatic reset is wired into future CI/deploys. Release remains manual dispatch; GitHub plan restrictions on branch protection/environment reviewers remain as documented in docs55/56.

Limits: paid-provider output quality, full uploaded-editor responsive/preview/composer round-trip, final native PDF pagination, zero-downtime deployment and50-user VPS load are not newly certified by this release. The remaining AI/UI improvements in docs59 stay deferred.
