# EduPath AI Documentation Index

Latest section/source/role decision: [49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md](49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md), migration 018; supersedes corresponding governance clauses in 48.

Latest knowledge governance and implementation: [48_SUBJECT_KNOWLEDGE_WORKSPACE.md](48_SUBJECT_KNOWLEDGE_WORKSPACE.md). Reuses Học liệu & chương trình with scoped edit/review, curriculum sections, document versions and shared glossary; migration 017. This supersedes legacy Subject Head publication policy.

Use this folder as the product + technical context pack for coding agents.

Latest exam policy and UI: [45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md](45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md). Teacher approval allows late admission using the class deadline; location remains proposal-only.

Local review of the compiled release frontend and real backend: [44_LOCAL_RELEASE_REVIEW.md](44_LOCAL_RELEASE_REVIEW.md). Includes isolated credentials/data, start/stop commands, browser acceptance and remaining production/load checks.

Latest cleanup: [43_FRONTEND_UNUSED_CLEANUP.md](43_FRONTEND_UNUSED_CLEANUP.md) — unused assets/components removed, current artwork, verification and push still deferred.

**Current entry point (22/10/2026):** [42_REPOSITORY_AND_AGENT_HANDOFF.md](42_REPOSITORY_AND_AGENT_HANDOFF.md). Read it before older checkpoints below. It records implemented backend/security work, remaining verification and the Git/private-file policy. Screenshots referenced by historical QA notes are local evidence excluded from Git until reviewed; their absence in a clone is expected.

## Read first

- `../AGENTS.md` — mandatory coding-agent rules
- `00_PROJECT_CONTEXT.md` — product purpose, MVP, core loop
- `01_PRODUCT_REQUIREMENTS.md` — feature requirements and priorities

## By area

- `02_ROLES_AND_PERMISSIONS.md` — actors, access boundaries
- `03_KNOWLEDGE_GOVERNANCE.md` — textbook ingestion, publishing, RAG source lifecycle
- `04_ASSESSMENT_AND_EXAM_FLOW.md` — assessment generation, waiting room, test session, suspicious events, analytics
- `05_PERSONALIZED_LEARNING.md` — curriculum map, mastery, personalized path, AI assistant
- `06_PARENT_COMMUNICATION.md` — parent tracking and AI summaries
- `07_AI_CONTEXT_ENGINE.md` — structured context + application context + RAG
- `08_DOMAIN_MODEL.md` — entities and relationships
- `09_API_AND_STATE_MACHINES.md` — endpoint guidance and state machines
- `10_MVP_DELIVERY_AND_DEMO.md` — implementation order and demo story
- `11_NON_FUNCTIONAL_REQUIREMENTS.md` — security, privacy, reliability, audit
- `12_CODEX_WORKING_RULES.md` — coding workflow rules
- `13_SOURCE_TRACEABILITY.md` — proposal/event/conversation traceability
- `14_OPEN_DECISIONS.md` — unresolved choices Codex must not invent
- `15_IMPLEMENTATION_DECISIONS.md` — confirmed implementation choices and remaining blockers
- `16_DEPLOYMENT_AND_VERIFICATION.md` — deployment, recovery, budget and verification limits
- `17_SESSION_CHECKPOINT.md` — latest handoff context, paused state and remaining verification
- `18_UX_AND_SCHOOL_SCOPE.md` — general school platform versus demo content scope
- `19_LIFELONG_LMS_WORKFLOWS.md` — student lifecycle, family links, practice and gradebook
- `20_CLASS_CURRICULUM_AND_STAFF_SCOPE.md` — class curriculum and subject staff scope
- `21_FRONTEND_WORKSPACE_REVISION.md` — frontend shell, visual identity and earlier UI verification
- `22_TASK_FIRST_UX.md` — task-first UI changes and local verification
- `23_FRONTEND_DISCOVERY_PLAN.md` — latest feedback, independent frontend prototype plan and unresolved workflow questions
- `24_INTERACTIVE_FRONTEND.md` — interactive frontend implementation, local preview, verified flows and remaining limitations

## Current planning checkpoint

The user authorized implementation on 19/10/2026. Read `24_INTERACTIVE_FRONTEND.md` for the current interactive frontend and local preview; `23_FRONTEND_DISCOVERY_PLAN.md` retains the requirements and unresolved decisions. Review frontend workflows with synthetic data before further backend integration. Setup prerequisites come before the main value loop; long-term LMS workflows must not block it. The Grade 6 Informatics demo remains a configuration/content scope within a general THCS platform. Read `17_SESSION_CHECKPOINT.md` for the latest handoff state.

## Recommended Codex prompt

Latest Stage 1 frontend handoff: [27_STAGE_ONE_FRONTEND.md](27_STAGE_ONE_FRONTEND.md). This supersedes the earlier prototype checkpoint for UI/setup, retains local-only scope, and lists remaining gaps before backend integration.

Latest test workspace extension: [29_TEST_WORKSPACE_FE_FIRST.md](29_TEST_WORKSPACE_FE_FIRST.md). Common/manual/generated variants, multi-class test records and the live dashboard are FE-first prototypes; server contracts and integration gaps are explicitly tracked there.

Cross-role heading/spacing audit and test-review/batch-assignment UI follow-up: [30_HEADING_AND_SPACING_AUDIT.md](30_HEADING_AND_SPACING_AUDIT.md).

School setup from an empty school: [31_SCHOOL_SETUP_IMPLEMENTATION_PLAN.md](31_SCHOOL_SETUP_IMPLEMENTATION_PLAN.md). Includes FE/BE tasks, dependencies, acceptance criteria and edge cases; implementation remains FE-first. Open proposals are explicitly separated from confirmed requirements.

F3–F8 frontend handoff and demo instructions: [32_SCHOOL_SETUP_FE_HANDOFF.md](32_SCHOOL_SETUP_FE_HANDOFF.md). Includes empty-school intake, class diagrams, staffing, account handover, progression/retention fixtures and validation limits. Backend tasks remain pending.

When starting in the repository:

> Read `AGENTS.md` and all documents under `docs/`. First inspect the existing repository and summarize the current architecture, existing features, gaps against the EduPath MVP specification, and any conflicts. Do not code yet. Then propose the smallest vertical implementation plan that can demonstrate the full EduPath value loop. Do not invent unresolved decisions listed in `docs/14_OPEN_DECISIONS.md`.

For a single feature:

> Read `AGENTS.md` plus the relevant EduPath docs. Inspect the existing implementation first. Implement the feature using existing project conventions, enforce backend authorization and valid state transitions, add migrations/tests as needed, and update documentation if the final behavior changes the specification.

Security audit snapshot: [40_SECURITY_AUDIT_2026-10-21.md](40_SECURITY_AUDIT_2026-10-21.md). Remediation and acceptance: [41_SECURITY_REMEDIATION.md](41_SECURITY_REMEDIATION.md).

Approved AI pilot and structured self-study plan (Lesson 3 assessment, Lesson 4 advance study; free section navigation): [46_AI_PILOT_AND_STRUCTURED_SELF_STUDY_PLAN.md](46_AI_PILOT_AND_STRUCTURED_SELF_STUDY_PLAN.md). Plan is separate from current implementation status.

- [47 — AI feature integration](47_AI_FEATURE_INTEGRATION.md): current wiring, local opt-in configuration and source prerequisites.
