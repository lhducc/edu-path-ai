# 12 — Working Rules for Codex

## 1. Before coding

For every task:

1. Read `AGENTS.md`.
2. Inspect repository structure.
3. Identify existing architecture, stack, coding conventions, test framework, and migration mechanism.
4. Read the relevant domain docs.
5. Locate existing related entities/endpoints/components.
6. State any requirement conflict in code comments/PR notes or a decision file rather than silently inventing behavior.

## 2. Do not introduce stack drift

If the repo uses:
- Go, continue Go;
- Java, continue Java;
- Node, continue Node;
- existing ORM, continue it unless there is a strong reason;
- existing frontend system, follow it.

Do not add a second backend framework because a code example seems easier.

## 3. Domain-first implementation

Prefer:
- domain/service layer for rules;
- repository/data layer;
- API/controller layer;
- UI layer.

Do not place critical permission or state logic only in the client.

## 4. AI integration rules

All AI calls should go through centralized services.

Do not call LLM SDK directly from random:
- controllers;
- React components;
- database hooks.

Required abstractions:
- AI generation;
- embeddings;
- knowledge retrieval;
- context assembly;
- schema validation.

## 5. Deterministic logic stays deterministic

Use code/SQL for:
- counts;
- averages;
- correctness;
- session state;
- timing;
- authorization;
- result aggregation;
- mastery formula if formula-based.

Use AI for:
- explanation;
- draft generation;
- summarization;
- proposal;
- natural-language feedback.

## 6. AI output persistence

When AI output changes academic state:
- store original AI artifact;
- validate schema;
- require human review where specified;
- record accepted/final form separately when useful.

## 7. Migrations

Every schema change:
- add a migration;
- keep backward safety in mind;
- add indexes/constraints needed by queries;
- do not manually edit production schema.

## 8. Testing priorities

Highest-value tests:

### Authorization
- Subject Head cannot publish another subject.
- Teacher cannot access another class.
- Parent cannot access an unlinked student.
- Student cannot access another student's result.

### State
- cannot publish failed knowledge processing;
- cannot start a session twice;
- cannot submit after terminal state without policy;
- cannot assign unreviewed AI learning path.

### AI grounding
- retrieval filters published status;
- retrieval filters school/subject/grade;
- active test policy blocks learning assistant if required.

### Data integrity
- duplicate participant prevented;
- duplicate final submission handled;
- mastery update traces to evidence.

## 9. Background processing

Long operations should be modeled as jobs where architecture supports it:
- document processing;
- embeddings;
- large generation;
- batch analysis.

Jobs must expose status and error.

## 10. Error handling

Do not return generic 500 for expected business errors.

Use typed/domain errors.

Examples:
- forbidden scope;
- invalid state;
- AI unavailable;
- knowledge not ready;
- test not started;
- already submitted.

## 11. Logging

Log:
- request id;
- entity ids;
- action;
- duration;
- errors.

Avoid:
- full textbook chunks in logs;
- full AI prompts with student data;
- raw passwords/tokens;
- unnecessary PII.

## 12. UI behavior

UI should mirror server state.

Examples:
- publish button disabled when not ready;
- student test locked in waiting room;
- path shows "Awaiting teacher review";
- suspicious events use neutral language.

But UI restrictions are convenience only; backend still enforces.

## 13. Documentation updates

If implementation introduces a new business rule:
- update the relevant document;
- if unresolved, add it to `14_OPEN_DECISIONS.md`.

## 14. Feature flags

Use feature flags or config for experimental/optional items where existing architecture supports it:
- assessment import;
- advanced AI analysis;
- parent AI summary;
- suspicious-event heuristics.

## 15. Seed data

Keep seed scripts deterministic and safe.

Demo data must not include:
- real student sensitive data without consent;
- secrets;
- production credentials.

## 16. Avoid speculative complexity

Do not implement:
- event sourcing;
- microservices;
- Kafka;
- multi-region;
- complex ML pipelines

unless the repository or an explicit requirement demands it.

MVP architecture should be production-minded but proportionate.

## 17. Pull request/task completion notes

When finishing a feature, report:
- what changed;
- migrations;
- new endpoints/components;
- authorization rules;
- tests added;
- AI prompt/schema changes;
- known limitations;
- follow-up decisions.

## 18. Golden rule

Whenever choosing between:
- an impressive AI demo;
- a traceable educational workflow;

prefer the traceable workflow.

## 19. Required UI visual review

For any UI implementation or adjustment, read and apply [28_UI_VISUAL_RULES.md](28_UI_VISUAL_RULES.md). Review the whole affected composition, not only the changed element. Inspect related callers before changing shared styles. Verify alignment, spacing, reading order, modal size/action order and viewport behavior in the rendered browser. Build/tests do not establish that the UI looks correct. Include concise evidence and disclose unverified states; do not mark all UI reviewed after checking one screen.


## Frontend folder organization — 2026-10-21

Follow `src/fe/README.md`: app shell in `src/app`, modules in `src/features`, shared API/UI/helpers in `src/shared`, local adapter and fixtures in `src/preview`, global CSS in `src/styles`, and automated checks in `tests/`. Keep only the entry point at the source root. Preserve global stylesheet import order when moving files. Run `npm test` and `npm run build` after changing imports or test discovery.

## Backend organization for subsequent implementation — 2026-10-21

The user requires maintainable folder architecture for future backend work. This convention does not authorize backend implementation while the current scope is frontend-only.

- Build on the existing Go layout (`cmd`, `internal`, `db`) and existing `internal/app`, `internal/domain`, and `internal/httpapi` boundaries. These are the starting structure, not a claim that modularization is complete.
- Organize growing business areas into cohesive packages as needed. Split large files and packages at real business boundaries; do not create empty modules or duplicate the same rules across layers.
- Keep HTTP request/response mapping in the transport layer. Enforce use-case authorization, valid state transitions, transaction boundaries, and audit requirements in application services; keep domain rules independent of HTTP, database, and AI provider details.
- Separate database access and external integrations from business decisions. Keep AI, retrieval, and storage implementations behind the required abstractions; add interfaces where they establish a useful boundary, not for every function.
- Keep schema migrations and repeatable seed data under the database area. Do not embed deployment setup into request handlers.
- Follow Go conventions for package-local `*_test.go` files. Keep integration fixtures and setup explicit, and test permission boundaries and critical state transitions when implementing them.
- Wire concrete dependencies at application startup. Keep dependency direction clear and avoid import cycles, catch-all utility packages, and a single service accumulating every feature.
- Refactor incrementally with relevant checks; preserve existing API contracts unless a documented requirement changes them. Do not introduce microservices or extra architectural layers merely to populate folders.
