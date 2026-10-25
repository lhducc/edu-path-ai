# EduPath AI — Codex Project Instructions

This file is the primary instruction document for any coding agent working on EduPath AI.

## 1. Project identity

**Product name:** EduPath AI — Hành trình học tập thông minh  
**Target context:** THCS (lower secondary school)  
**MVP scope:** one simulated THCS, Grade 6, Informatics 6, a limited number of chapters/lessons implemented end-to-end.  
**Core value loop:**

`Tự học → Đánh giá → Phân tích → Phát hiện phần cần cải thiện → Xây dựng lộ trình → Học cùng AI → Đánh giá lại → Theo dõi tiến bộ`

EduPath is **not** a generic LMS with a chatbot bolted on. The product is designed around a controlled educational knowledge base, assessment evidence, student learning profiles, teacher review, and context-aware AI.

## 2. Non-negotiable product principles

1. **AI does not replace teachers.**
   - AI may generate drafts, explanations, analyses, comments, learning-path proposals, and practice content.
   - Important academic decisions remain teacher-controlled.

2. **Data determines facts; AI explains and proposes.**
   - Scores, attempts, progress, wrong answers, test statistics, teacher comments, assignments, and permissions come from application data.
   - AI must never invent those facts.

3. **AI learning content must stay within approved school knowledge.**
   - For MVP, the approved knowledge source is primarily the Informatics 6 textbook.
   - Retrieval must filter by school/grade/subject/chapter/lesson/version/publication status when such metadata exists.

4. **No shared "knowledge admin" account.**
   - Every human user has their own account.
   - Actions must be attributable through audit logs.

5. **Knowledge governance is a product module, not just a PDF upload button.**
   - Upload → metadata → processing → review → publish → version/archive.
   - Only published knowledge may be used in student-facing or assessment-generation RAG.

6. **Subject knowledge uses individual workspace permissions (confirmed 23/10/2026, docs/49 supersedes docs/48).**
   - Admin manages school structure, users, roles, grades, classes, subjects, and assignments.
   - Subject Head authors, reviews and publishes within assigned subject scope, and assigns individual teachers to lessons. Admin owns the curriculum framework. Teacher authoring grants are enforced per lesson; explicitly granted legacy course-wide rights remain valid. A person with teacher and head assignments uses the same teacher workspace.
   - Subject Teacher consumes approved knowledge and may create assessments within assigned teaching scope.

7. **Structured application data is not automatically embedded.**
   - Student/test/progress/comment data should usually be queried from relational storage.
   - Textbook and other document knowledge may be embedded and retrieved through vector search.
   - AI context should combine structured data, current application context, and RAG only when needed.

8. **Anti-cheat must not claim certainty.**
   - The system records suspicious browser/session events such as tab blur, focus loss, fullscreen exit, disconnect, reconnect, or page exit.
   - It must not automatically conclude that a student cheated.
   - Teacher reviews the evidence.

9. **Questions must map back to curriculum/knowledge units whenever possible.**
   - This is essential for post-test analysis and personalized learning paths.

10. **MVP must prove an end-to-end value loop.**
    - Do not expand horizontally into many shallow features at the expense of the core loop.

## 3. Required reading order

For a fresh clone, first read `docs/42_REPOSITORY_AND_AGENT_HANDOFF.md` for the current implementation checkpoint, historical-document precedence and private local setup. Do not treat old session notes as current implementation status.

Before implementing a feature, read:

1. `docs/00_PROJECT_CONTEXT.md`
2. `docs/01_PRODUCT_REQUIREMENTS.md`
3. The feature-specific document
4. `docs/07_AI_CONTEXT_ENGINE.md` for any AI feature
5. `docs/08_DOMAIN_MODEL.md` for persistence changes
6. `docs/09_API_AND_STATE_MACHINES.md` for workflow/state changes
7. `docs/12_CODEX_WORKING_RULES.md`
8. `docs/14_OPEN_DECISIONS.md`
9. `docs/28_UI_VISUAL_RULES.md` for every UI change, including small fixes.

## 4. Current source of truth

Business requirements in these Markdown files are the current working specification derived from:
- the EduPath AI MVP proposal;
- the project discussion that refined knowledge governance, RAG, assessment, exam-room, personalized learning, and parent communication.

If implementation and documentation conflict, do **not** silently choose one. Inspect existing behavior, record the conflict, and update the relevant decision document before making a breaking change.

## 5. Implementation constraints

- Do not assume a programming language, framework, auth provider, AI provider, or vector database if the repository has not already chosen one.
- Prefer existing project conventions over introducing a new framework.
- Keep AI providers behind an abstraction.
- Keep vector retrieval behind an abstraction.
- Keep domain logic separate from transport/UI.
- Add migrations for schema changes.
- Add automated tests for permission boundaries and state transitions.
- Add audit logs for sensitive academic/administrative changes.
- Never make student-facing AI responses depend only on free-form model memory.
- Never pass the entire database or entire textbook to an LLM.
- Minimize and purpose-limit student data sent to external AI providers.

## 6. Definition of done for a feature

A feature is not done until:
- domain rules are enforced server-side;
- authorization is enforced server-side;
- happy path and critical negative cases are tested;
- state changes are valid and auditable;
- AI output is grounded in the required context;
- teacher-review boundaries are respected;
- user-facing errors are understandable;
- analytics events/logging needed for debugging exist;
- documentation is updated if behavior changes.
- UI changes meet `docs/28_UI_VISUAL_RULES.md`, including browser visual verification; a successful build alone is not visual acceptance.

## 7. Naming conventions

Prefer terms from this specification:

- **Knowledge Management / Knowledge Governance**: management of approved learning sources.
- **Curriculum Learning Path**: common subject/course path for all students.
- **Personalized Improvement Path**: student-specific remediation/improvement path.
- **Assessment**: a quiz/test created by teacher.
- **Test Session**: a live execution of an assessment for a class/group.
- **Waiting Room**: pre-start join state.
- **Suspicious Event**: browser/session event that may warrant teacher review.
- **Student Knowledge Profile**: structured mastery view by knowledge unit.
- **AI Context Engine**: orchestration layer that assembles structured data, application context, and retrieved knowledge.

Do not rename these concepts casually because cross-feature analytics depends on consistent semantics.

## 8. UI visual quality

**Preview/authenticated consistency (owner confirmed 23/10/2026):** Every change to screens, navigation, role/workspace presentation or workflows must cover both preview and the authenticated application. Use the latest owner-approved behavior as the shared specification, preserving newer knowledge-workspace changes; neither environment is universally the newest. Prefer shared navigation/components over separate implementations. Inspect role switching, entry links, breadcrumbs, nested screens and empty states in both modes before reporting completion. Removing a screen or combining workspaces must also remove obsolete entry points in both modes. Combining UI workspaces does not merge server roles or expand permissions: retain individual assignments, scoped authorization and audit attribution unless the owner explicitly changes policy. Do not route real users into mock adapters or claim successful persistence without backend support. Record and report any remaining integration gaps explicitly; updating only the preview or sidebar is not full workflow completion. See docs28 section13 and docs49.

Treat visual consistency as a requirement, not optional polish. Follow `docs/28_UI_VISUAL_RULES.md`: aligned headings and controls, consistent spacing and readable type, content-sized dialogs, purposeful whitespace, EduPath blue/cyan identity, and viewport-safe layouts. Preserve approved designs and business flows. Inspect related uses when changing shared CSS, and verify the rendered result at representative desktop/mobile sizes before reporting completion. State any visual checks that remain unverified.

All student question-taking views (practice, exam, mini quiz, learning paths, self-study) must reuse `QuizTakingTemplate` instead of copying the layout. Academic persistence and completion rules stay in their feature callers. The exam variant must not mount interactive AI chat; only static encouragement and a locked state are allowed while taking an official test.

## 9. Git and release workflow — owner confirmed 23/10/2026

- Use `feat/`, `fix/`, `chore/`, `docs/` or `hotfix/` branch prefixes according to the work. The owner explicitly replaced the default `codex/` prefix.
- Target workflow: protected `main`, changes via pull requests, automated CI checks before merge. Scan the exact release image before publishing to private GHCR; record commit SHA and immutable digest.
- Production deployment requires explicit release approval, a fresh backup, migrations and post-deploy checks. Keep the previous image and database backup; image rollback alone does not undo schema/data migrations.
- Continue using the existing owner-authorized AI key and spending ceiling in production. Runtime secrets belong in private VPS configuration, never source, frontend bundles or image layers.
- These are agreed policies, not evidence that remote branch protection, CI/CD gates or production deployment have been configured. See docs/55 for verified current behavior and pending setup. Agreement on the plan alone is not an instruction to push or deploy immediately.

## 10. Delivery modes

For implementation work, use the project skill `.agents/skills/edupath-delivery/SKILL.md`. Automatically estimate each task's impact and scale implementation/verification accordingly: small changes stay lightweight; risky changes receive careful checks. Default toward **kỹ** (careful) for meaningful risk; the owner's latest explicit choice of **nhanh** (fast) or **kỹ** persists as a depth preference within the conversation until changed. Both modes retain all mandatory project checks and release boundaries above.
