# 09 — API Shape and State Machines

24/10 local student report: GET `/api/sessions/{id}` and its SSE stream return a safe `result` only to the joined student after submission, COMPLETED and teacher publication. Counts and ordered question outcomes come from the actual delivered questions; weighted score stays separate. Student responses never return answer keys, explanations or source ids, including after release. Existing teacher, practice and gradebook boundaries remain. See [68](68_STUDENT_EXAM_RESULT_REPORT.md) for contract and QA evidence.

23/10 local class-setup patch (not deployed): POST `/api/setup/class` optionally accepts `subjects: string[]` (max40, unique, same-school catalog). Omission preserves current subjects. Draft saves only the draft; confirmation atomically applies subjects/qualified teachers, audits curriculum changes and refreshes affected student sessions, retaining existing Admin/year/exam/revision gates. READY classes require staffOnly and retain enrollment. Account handover re-export does not retrieve or reset passwords. See [58](58_CLASS_SETUP_AND_HANDOVER.md).

23/10 section workspace: PUT `/api/curriculum-lessons/{id}/editors` assigns/removes an individual author (Admin/Subject Head only). GET `/api/knowledge/{id}/pages` reads physical page inventory; GET `/pages/{page}/image` renders a private bounded preview with authorization, without AI. PUT `/api/lesson-sections/{id}/pages` saves many-to-many selections with expected section revision. Draft/submitted/published boundaries apply; published selections require a new source revision before modification. See [49](49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md).

Knowledge workspace (migration 017): GET `/api/knowledge-workspace`, PUT `/api/knowledge-permissions`, POST/PUT `/api/curriculum-chapters[/{id}]` and `/api/curriculum-lessons[/{id}]`. PDF upload creates DRAFT without paid processing; PUT `/api/knowledge/{id}/pages` requires current revision, POST `/extract-text` explicitly extracts native PDF text, POST `/revision` clones a published document into a separate draft. POST `/{id}/submit` moves READY_FOR_REVIEW → SUBMITTED; `/reject` requires a note and returns to READY_FOR_REVIEW; `/publish` requires Admin or explicit reviewer and atomically replaces only this document's previous version. Published content is immutable; `/archive` removes it from retrieval. All rights are checked server-side by school/subject/grade. See [48](48_SUBJECT_KNOWLEDGE_WORKSPACE.md).

22/10: [45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md](45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md) supersedes blanket late-entry denial: teacher-approved late admission shares the existing deadline; pending applicants cannot access questions. New admission/status endpoints and acceptance are documented there.

Security correction: POST /api/admin/years/{id}/{action} supports Admin-only open (PREPARING → ACTIVE) and close (→ CLOSED), with audit. Closing rejects unresolved exams; CLOSED/past years reject academic/structural writes. Identity, approved knowledge and historical reads remain independent. See 41_SECURITY_REMEDIATION.md.

21/10/2026: the manual one-class subset now has Go route implementations with passing PostgreSQL integration tests (document 38); the complete classroom browser flow remains pending: `GET/POST /api/decks`, `GET/POST /api/deliveries`, `POST /api/deliveries/{id}/close`, `GET/POST /api/quiz-attempts`, `GET/POST /api/test-plans`, `POST /api/test-plans/{id}/rooms/{room}` (OPEN/START/CLOSE/CANCEL/RELEASE), and `DELETE /api/sessions/{id}/answers/{question}` with a revision. Practice submit requires a stable per-attempt `requestId`; a retry returns the original result, while reuse with different answers fails. This does not implement RANDOM/MANUAL variants, multiple classes, synthetic actors or demo reset in real APIs. See document 37 for boundaries and unverified states.

School setup FE update20/10: [32_SCHOOL_SETUP_FE_HANDOFF.md](32_SCHOOL_SETUP_FE_HANDOFF.md) records profile import, explicit eligibility, enrollment confirmation, staffing and one-time account handover. New `/setup/*` commands remain isolated in-memory operations, not finalized Go endpoints or server-enforced state machines. Backend tasks B0–B6 remain pending.

FE-first update 20/10/2026: document [29](29_TEST_WORKSPACE_FE_FIRST.md) records the multi-class administration workflow and variant assignment. Prototype-only `/test-plans` calls are in-memory adapter operations, not Go endpoints or finalized API contracts. Server lifecycle, transaction, timing and audit requirements below remain authoritative for real execution.

This document provides implementation guidance. If the repository already has GraphQL/RPC conventions, preserve them rather than forcing REST.

## 1. General API principles

- authorization server-side;
- idempotency for sensitive repeated actions;
- explicit state transitions;
- pagination for lists;
- validation errors with field detail;
- correlation/request id for AI/background processing;
- never return cross-school data.

The confirmed 2026-10-16 LMS extension and its concrete endpoint/state boundaries are in `19_LIFELONG_LMS_WORKFLOWS.md`: temporary credential → mandatory first password change; bank DRAFT → READY → ARCHIVED with immutable versions; practice open → submitted snapshot; grade draft → teacher-published with audited revision corrections. These workflows do not bypass existing exam-release or learning-path approval boundaries.

## 2. Possible REST-style resource groups

### Auth/User
- `GET /me`
- `GET /users`
- `POST /users`
- `PATCH /users/:id`
- `POST /role-assignments`

### School structure
- `/academic-years`
- `/grades`
- `/classes`
- `/subjects`
- `/teaching-assignments`
- `/enrollments`

### Knowledge
- `POST /knowledge-sources`
- `POST /knowledge-sources/:id/versions`
- `POST /knowledge-versions/:id/process`
- `GET /knowledge-versions/:id/status`
- `POST /knowledge-versions/:id/publish`
- `POST /knowledge-versions/:id/archive`
- `GET /knowledge-sources?...`

### Curriculum
- `GET /subjects/:id/curriculum`
- `GET /curriculum-nodes/:id`
- `GET /curriculum-nodes/:id/progress`

### AI Learning Assistant
- `POST /ai/learning-assistant/messages`
or feature-scoped equivalent.

Request should include current curriculum context id, not arbitrary client-claimed authorization scope only.

### Assessment
- `POST /assessments`
- `PATCH /assessments/:id`
- `POST /assessments/:id/generate-questions`
- `POST /assessments/:id/questions`
- `PATCH /questions/:id`
- `POST /assessments/:id/publish`

### Test session
- `POST /assessments/:id/sessions`
- `POST /test-sessions/:id/open-waiting-room`
- `POST /test-sessions/:id/join`
- `POST /test-sessions/:id/start`
- `PUT /test-sessions/:id/answers/:questionId`
- `POST /test-sessions/:id/events`
- `POST /test-sessions/:id/submit`
- `POST /test-sessions/:id/close`
- `GET /test-sessions/:id/teacher-dashboard`

### Results/analytics
- `GET /test-sessions/:id/analytics`
- `GET /students/:id/subjects/:subjectId/mastery`
- `GET /students/:id/results`

### Personalized path
- `POST /students/:id/subjects/:subjectId/learning-path-proposals`
- `PATCH /learning-paths/:id`
- `POST /learning-paths/:id/approve`
- `POST /learning-paths/:id/reject`
- `POST /learning-paths/:id/assign`
- `POST /learning-path-items/:id/complete`

### Parent
- `GET /parent/children`
- `GET /parent/children/:studentId/progress`
- `GET /parent/children/:studentId/summary`

## 3. Do not trust client scope

Example:
client sends:
```json
{"subjectId":"MATH"}
```

Backend must verify the logged-in teacher is assigned to that subject/class.

Same for:
- student id;
- class id;
- knowledge source;
- session;
- parent-child link.

## 4. Knowledge state transitions

Allowed:

- `DRAFT → UPLOADED`
- `UPLOADED → PROCESSING`
- `PROCESSING → READY_FOR_REVIEW`
- `PROCESSING → PROCESSING_FAILED`
- `PROCESSING_FAILED → PROCESSING`
- `READY_FOR_REVIEW → PUBLISHED`
- `PUBLISHED → ARCHIVED`

Forbidden examples:
- `DRAFT → PUBLISHED`
- `PROCESSING_FAILED → PUBLISHED`

Publish requirements:
- authorized Subject Head;
- processing succeeded;
- required metadata complete.

## 5. Assessment state transitions

Recommended:
- `DRAFT → REVIEW_READY`
- `REVIEW_READY → PUBLISHED`
- `PUBLISHED → ARCHIVED`

AI generation is an operation on a draft; it should not imply publication.

Published assessments should use version-safe editing:
- clone/new version for major changes if a session already exists.

## 6. Test Session state transitions

- `CREATED → WAITING_ROOM`
- `WAITING_ROOM → IN_PROGRESS`
- `IN_PROGRESS → CLOSED`
- `CLOSED → GRADING`
- `GRADING → COMPLETED`

Cancellation:
- `CREATED → CANCELLED`
- `WAITING_ROOM → CANCELLED`
- maybe `IN_PROGRESS → CANCELLED` only with explicit recovery policy.

Start must be an atomic backend transition.

## 7. Participant states

Possible:
- `NOT_JOINED`
- `JOINED_WAITING`
- `IN_PROGRESS`
- `SUBMITTED`
- `DISCONNECTED`
- `RECONNECTED`
- `EXPIRED`

Keep participant connectivity separate from final academic submission where practical.

## 8. Learning Path state transitions

- `AI_PROPOSED → TEACHER_REVIEW`
- `TEACHER_REVIEW → ASSIGNED`
- `TEACHER_REVIEW → REJECTED`
- `ASSIGNED → IN_PROGRESS`
- `IN_PROGRESS → REASSESSMENT`
- `REASSESSMENT → COMPLETED`

Teacher edits may occur in `TEACHER_REVIEW`.

## 9. Idempotency-sensitive operations

Protect against duplicate:
- assessment question generation job submission;
- knowledge processing job;
- session start;
- final test submission;
- result release;
- learning path assignment.

Use an idempotency key or state+transaction guard depending on architecture.

## 10. Realtime needs

Waiting room and live teacher dashboard benefit from:
- WebSocket;
- SSE;
- real-time database subscriptions;
- polling as fallback.

Events:
- student joined;
- student left/disconnected;
- session started;
- submission completed;
- suspicious event arrived.

The business requirement is real-time-ish visibility; exact transport is a technical decision.

## 11. Background jobs

Good candidates:
- document extraction;
- embedding;
- large AI generation;
- post-test analytics if expensive;
- parent summary generation.

Job record should track:
- id;
- type;
- status;
- progress if meaningful;
- attempts;
- error;
- created/started/finished timestamps.

## 12. Error taxonomy

Examples:
- `FORBIDDEN_SCOPE`
- `INVALID_STATE_TRANSITION`
- `KNOWLEDGE_NOT_PUBLISHED`
- `AI_PROVIDER_UNAVAILABLE`
- `AI_OUTPUT_INVALID`
- `SESSION_NOT_STARTED`
- `SESSION_ALREADY_SUBMITTED`
- `SESSION_EXPIRED`
- `PARENT_LINK_REQUIRED`

Use stable machine-readable codes plus human-readable messages.


## AI integration checkpoint (22/10/2026)

School administration addition (23/10): `PUT /api/admin/classes/{id}/homeroom` accepts `teacherId` (empty to clear). Admin only, class-year not closed/past, active same-school teacher assigned to that class, one homeroom per teacher/year; audits `CLASS_HOMEROOM_ASSIGNED`. [51](51_PILOT_SCHOOL_SETUP.md) records the narrowly scoped owner-authorized demo activation exception; the general first-login gate remains enforced for other accounts.

POST /api/assistant accepts lessonId or deliveryId/questionId, message, optional conversationId and mode HINT/SOLUTION. The server resolves activity permissions and requires a successful prior turn before SOLUTION. It returns conversationId/solutionUnlocked with answer/sources. Active official exams remain blocked. POST /api/ai-feedback accepts studentId and optional attemptId; facts are server-owned, unchanged evidence can reuse cached output, teacher feedback stays a draft until POST /api/comments (optional artifactId) with visibility. No automatic retry or publication. See document 47.


## Word question import — 24/10/2026

- `POST /api/word-questions/enrich`: scoped teacher; `{classId, lessonId, questions}` (1–20). Explicit budgeted AI call proposes only unitId/difficulty/explanation. Original question/choices/correct answer remain teacher-owned. No mandatory textbook retrieval for this specific owner-approved task. No automatic approval or retry.
- `POST /api/bank/import-word`: scoped teacher; `{importId, classId, purpose, questions}`. One transaction validates every unit/question then inserts DRAFT bank versions, audited as `BANK_WORD_IMPORTED`. Stable import ID makes identical retries safe; changed content under the same IDs returns409. Existing review/publication endpoints remain authoritative.
- No schema migration. Student AI no longer has a ten-turn demo ceiling; cost ledger, in-flight limits, permissions and official-test lock still apply.
- Production demo reset is a manual maintenance operation, outside API/CI/migrations. See docs62 for guards, preservation and approval/backup requirements.
