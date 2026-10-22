# 11 — Non-Functional Requirements

## 1. Security

- backend authorization for every sensitive action;
- individual accounts only;
- secure password/auth-provider handling;
- least privilege;
- file-upload validation;
- private academic/student data not publicly addressable;
- server-side scope filtering;
- no cross-school data leakage;
- secrets in environment/secret manager, not source control.

## 2. Privacy

Student data is sensitive.

Use:
- minimum necessary data;
- role-based visibility;
- parent-child explicit links;
- teacher-comment visibility controls;
- AI input minimization;
- audit of sensitive changes.

Avoid sending full student records to an external AI provider when only a few facts are required.

## 3. Auditability

Must audit:
- permissions/role changes;
- knowledge publish/archive;
- assessment publish;
- test start/close;
- result release;
- personalized path approval;
- comment visibility changes.

## 4. Reliability

Critical flows:
- answer save;
- final submission;
- session state transition;
- scoring;
- knowledge publication.

Use:
- transactions;
- idempotency;
- retries for background jobs;
- status tracking;
- safe reconnect behavior.

## 5. Performance

MVP targets do not require hyperscale, but avoid obvious bottlenecks.

- paginate large lists;
- index frequent filters;
- do not send full textbook to model;
- retrieve small top-K chunks;
- cache stable curriculum/metadata where appropriate;
- batch analytics queries where useful.

## 6. AI latency

User-facing AI calls should:
- show progress/loading;
- timeout gracefully;
- preserve user state;
- support retry;
- never block the rest of the application indefinitely.

Question generation may run as a background job if response time is long.

## 7. Observability

Recommended:
- structured logs;
- request/correlation id;
- error tracking;
- AI call latency/error metrics;
- retrieval latency;
- token usage/cost where available;
- document processing metrics;
- session/answer persistence errors.

Do not log raw sensitive student data unnecessarily.

## 8. Data provenance

For AI-generated academic content, retain:
- model/provider;
- prompt/policy version;
- source chunks;
- creation time;
- human review status.

## 9. Accessibility/usability

Target includes school users.

Prioritize:
- clear Vietnamese labels;
- simple flows;
- readable typography;
- keyboard usability where practical;
- color is not the only status signal;
- responsive layout for common student devices.

## 10. Realtime resilience

Waiting-room and test-session realtime should tolerate:
- temporary disconnect;
- reconnect;
- duplicate client events;
- stale UI state.

Server state is authoritative.

## 11. Data integrity

Use constraints for:
- one participant per student per session;
- one logical answer per student/question/session;
- valid state transitions;
- valid role scope;
- published knowledge selection.

## 12. Backup/recovery

For production:
- relational database backup;
- original knowledge file backup/object durability;
- vector index rebuildability from stored chunks;
- migration rollback/recovery plan.

The vector index should be reconstructible; it should not be the only copy of knowledge.

## 13. Responsible AI

- teacher review for generated assessments;
- teacher review for personalized paths before assignment;
- no automatic cheating verdict;
- no medical/psychological diagnosis;
- no fabricated parent comments;
- grounded student learning assistant.
