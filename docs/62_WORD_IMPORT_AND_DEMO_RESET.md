# Word import and scoped demo reset — 24/10/2026

**Execution completed24/10:** released as v0.2.0 and production demo reset performed with fresh verified backup/restore rehearsal. See [63](63_V020_PRODUCTION_RESET_EXECUTION.md). Pending/no-production statements below describe their earlier checkpoints.

## Owner-approved scope

Implement docs60. Clear the entire demo question bank, including the ten original Bài3 questions; delete only the empty draft6A1. Preserve all users/passwords, profiles, enrollments and assignments of6A4/6A7, grades6–9, existing subject catalog, approved Bài3–4 content/PDFs, runtime configuration, audit and AI financial ledger. Do not create classes or curriculum content for grades7–9. Production release/reset remains a separately reviewed operation; no production writes have been performed by this implementation.

## Word flow

Shared Word import dialog in teacher question bank and QuizWorkspace, in authenticated and preview modes. Read `.docx` locally → show editable questions/answer keys → optionally request AI metadata → teacher confirms → save drafts. Preview explicitly uses mock AI and local data; real mode uses scoped server endpoints. No JSON editing is required.

The browser uses its ZIP/Deflate and XML APIs, with no new dependency. Limits:10MB file,4MB expanded document XML,20 questions, four ordered A–D choices. Direct underline on the answer label or complete answer text determines the key. Missing/multiple keys require manual choice. Unsupported images, embedded objects/formulas, tracked changes and malformed structures fail visibly rather than dropping content. Style-inherited underlining and arbitrary Word layouts are not promised; the supplied sample uses direct run formatting.

AI is an explicit paid action using existing provider/budget infrastructure. Only difficulty/unit/explanation are accepted from the model. The underlined key, stem and choices cannot be overwritten by model output. Explanations may use professional reasoning without compulsory SGK citation for this feature only; tutor/RAG policy elsewhere is unchanged. Errors retain parsed content. No automatic paid retry, answer approval or publication.

Bank import validates all questions before atomic insertion. Deterministic per-batch IDs prevent duplicate records after a lost response; changed content under the same saved IDs is rejected. All inserted versions are DRAFT and audited. Composer import adds questions to its existing review/save flow.

## Ten-turn limit

Removed the hard ten-turn checks in request admission, budget reservation and assistant entry. In-flight request guard, abandoned-request recovery, uncertain charge accounting, cost ceiling, authorization and official-test AI lock remain. Billing history is never reset to reopen a budget.

## Manual reset procedure

`deploy/reset-demo-data.sql` is NOT a migration, startup seed or CI step. It always ends in `ROLLBACK` unless the operator deliberately changes the single `RESET_DEFAULT_ROLLBACK` marker after approval. Run using an administrative DB connection with explicit session settings `edupath.reset_school`, `edupath.reset_actor`, `edupath.reset_empty_class`, `edupath.reset_backup`; never use public app credentials or put passwords in command history.

1. Refresh read-only inventory and get concrete release/reset approval. Stop API/worker writers for the maintenance window; do not rely on a one-time active-session count while clients can still write.
2. Run existing `deploy/backup.sh` for DB + uploads, validate checksums and restore both into an isolated environment. Record backup reference and previous image digest. A listed archive alone is not restore verification. Keep backup private and off-host where possible.
3. Run default rollback script against restored DB first. Review counts and invariants, then run it on production with rollback while writers remain stopped. The script verifies migration021, takes write-excluding table locks, uses lock/statement timeouts and rejects missing admin/scope, changed class inventory, occupied/assigned/history-bearing6A1, closed year and active exam/AI work. Do not disable academic-year triggers or FK checks.
4. With reviewed counts, run the exact same script replacing only final ROLLBACK with COMMIT. Explicit FK-safe deletes clear academic attempts/sessions/grades/paths/comments/chat/progress/decks/bank and generated AI artifacts. AI call/request/cost metadata and existing audit remain. Removing artifacts also prevents reusing cached demo prose after reset.
5. Verify only6A4/6A7 remain,70 accounts/password state retained,68 enrollments retained, Bài3–4/eight published sources and PDF files intact, empty bank/academic counters, unchanged budget and reset audit. Restart the reviewed image, check three-role permissions and tutor/exam boundaries. Never restore QA5181 into production.

The script fingerprints protected tables and compares retained class/subject rows inside the transaction; any mismatch aborts. Audit records actor, backup reference and counts, with no passwords or student responses. Interrupted/failed execution rolls back. Re-running after a committed reset deliberately fails the missing6A1 guard rather than silently widening scope. Image rollback does not restore deleted data: restore the verified DB/uploads backup if needed, accounting for any writes after maintenance.

## Read-only production inventory

Observed23/10:70 users;6A4 has32 students,6A7 has36,6A1 is DRAFT with0 students; grades6–9 already configured. Two lessons/eight published sources.10 bank items/21 versions;2 decks;3 assessments/3 sessions,0 in progress;1 grade entry;4 progress rows;17 assistant turns. No practice attempts/paths/comments at that observation. Counts must be refreshed at maintenance time; they are not a guarantee of current state.

## Verification and limits

- Supplied Word sample: ZIP/XML extraction and parser verified locally against10 questions,40 options and answer sequence B A B D B A B C B C. Raw sample/receipts stay under ignored private data.
-131 frontend tests and production frontend build passed at initial implementation; relevant tests/build rerun after final edits below.
- Full backend suite passed with real isolated PostgreSQL. Added reset tests cover rollback, committed reset on synthetic data, foreign class preservation, financial/user/knowledge invariants, occupied/history-bearing class rejection, active AI rejection and missing scope rejection. Word tests cover atomic failure, idempotent retry, authorization and immutable imported keys with mock AI.
- Shared import entry/dialog checked on real QA and preview. Authenticated dialog checked at desktop and390×844 with no horizontal overflow. Full uploaded/editor/save browser flow remains pending: Chrome extension rejected file selection until the owner enables local file access. No browser-security setting was weakened or bypassed. The owner asked the agent to enable it, but browser policy blocks chrome://extensions; use manual file selection in QA instead.
- Paid-provider output quality has not been evaluated. No production reset/release, backup restore rehearsal on the actual production snapshot, image publication or claim of complete browser acceptance yet. These remain before release approval.


Final local checks: focused Word frontend tests5/5 and TypeScript/Vite build passed after preview scope checks. Reset five-case PostgreSQL test passed again after adding foreign-school bank records and migration021 guard; Word/quota security tests passed. Infrastructure checks6 passed with5 Linux-only tests skipped on Windows; both source-snapshot tests passed after using a workspace-local temporary directory (the sandbox OS temp directory initially denied access). Offline Gitleaks scan of publishable source found no secrets. Working branch: `feat/word-import-demo-preparation`; no push, merge or deploy.

## Browser follow-up — 24/10/2026

Owner manually uploaded and saved the Word sample on QA5181. Read-only DB comparison verified ten imported bank items, all ten stems and answer keys and all forty choices exactly match the source; every imported version remained DRAFT. The existing ten reviewed QA items were retained, so the bank has twenty items total (not duplicate upload). Imported class is the disposable6QA50, not production data.

Opened the imported question detail in the real browser and confirmed key B for the computer representation question. Added one manual explanation to that draft through the existing edit form, saved revision2, reloaded the page and reopened detail: explanation and correct key persisted, with no automatic approval. All other imported questions still have empty explanations and default EASY until explicit AI enrichment or teacher editing. No paid AI call, question approval or production write. Private screenshot: data/review/word-import/saved-question-verified.png.

This supersedes the earlier pending saved-bank browser check. Complete imported-editor responsive QA, preview/composer file round-trip and real-provider evaluation remain separate checks; successful upload does not prove AI quality or automatic unit classification.


## Release/reset authorization — 24/10/2026

Owner explicitly requested production reset and deployment after the Word save verification. This authorizes the reviewed entire-bank/generated-academic-data reset and removal of the still-empty draft6A1, preserving accounts/passwords,6A4/6A7 enrollments/assignments and Bài3–4 knowledge. Proceed only after CI/image scan and fresh backup/restore verification; do not broaden scope if preflight guards fail. No paid-provider quality probe is included. Release target v0.2.0 includes class setup/handover fixes from docs58 and Word/quota changes from docs62. Execution evidence and immutable digest will be recorded separately.
