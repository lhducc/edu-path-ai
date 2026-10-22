# 14 — Open Decisions / Do Not Assume

Security remediation decisions and verification now live in 41_SECURITY_REMEDIATION.md: restricted runtime DB, explicit trusted proxy, fail-closed secrets/money configuration, atomic AI request quota and authoritative year closure. This does not enable paid AI or authorize public deployment.

School setup clarification20/10: [31_SCHOOL_SETUP_IMPLEMENTATION_PLAN.md](31_SCHOOL_SETUP_IMPLEMENTATION_PLAN.md) records confirmed requirements, open proposals, FE/BE tasks, dependencies and acceptance criteria. Code remains FE-first; do not treat the proposed code format, year lifecycle or parent/reset policy as finalized backend decisions.

Confirmed 20/10/2026: separate teacher test workspace, multi-class administration record, common/manual/pre-generated random variants, balanced or manual assignment; FE-first scope and backend gaps are recorded in [29_TEST_WORKSPACE_FE_FIRST.md](29_TEST_WORKSPACE_FE_FIRST.md). These are confirmed workflow directions, not completed server functionality.

These items were not fully fixed in the current project discussion.

**Update 2026-10-14:** see [15_IMPLEMENTATION_DECISIONS.md](15_IMPLEMENTATION_DECISIONS.md) for choices explicitly confirmed in the subsequent project conversation (Go, React web, JWT, book series, exam policies, mastery formula, and budget). The unresolved list below is historical context; do not override confirmed decisions. Hosting and source-PDF validation remain open.

The later user clarification about a general school platform with a narrow content demo is recorded in [18_UX_AND_SCHOOL_SCOPE.md](18_UX_AND_SCHOOL_SCOPE.md). It expands school administration and actor UX; it does not resolve unspecified academic policies or certify other subjects' learning engines.

Confirmed organizational correction (2026-10-16): [20_CLASS_CURRICULUM_AND_STAFF_SCOPE.md](20_CLASS_CURRICULUM_AND_STAFF_SCOPE.md). Students enroll into classes and inherit class curriculum; subject heads have assigned subject scope across the school. This supersedes per-student subject selection at intake/transfer, without deciding the outstanding academic policies below.

Codex must not silently choose a permanent architecture for them without inspecting the repository or receiving a project decision.

## 1. Application stack

Not fixed in the current product specification:
- backend language/framework;
- frontend framework;
- ORM;
- deployment platform.

Rule:
**follow the existing repository.**

## 2. Authentication provider

Not yet fixed:
- custom JWT;
- managed auth;
- school SSO;
- other.

Product requirement:
- individual user accounts;
- role/scope authorization;
- auditable identity.

## 3. Vector database

Not fixed:
- pgvector;
- Qdrant;
- Pinecone;
- Weaviate;
- other.

Product requirement:
- filtered retrieval by school/subject/grade/version/status;
- provenance.

## 4. AI provider/model

Not fixed.

Product requirement:
- provider abstraction;
- structured output support preferred;
- configurable model;
- provenance/logging;
- graceful failure.

## 5. Textbook parsing/OCR

Exact source PDF quality and parser pipeline are not fixed.

Do not add heavy OCR unless source documents require it.

## 6. Mastery algorithm

Not fixed.

MVP may use a simple explainable weighted formula.

Must record:
- formula version;
- evidence;
- confidence/limitations.

## 7. Difficulty taxonomy

Current business idea uses easy/medium/hard.

Whether mapping to Bloom taxonomy or a local cognitive-level standard is not yet decided.

Keep extensible.

## 8. Assessment import

Optional.

Do not let it block MVP.

## 9. Essay/subjective grading

Not MVP-critical and not currently specified.

Do not implement automatic high-stakes AI grading by default.

## 10. Late join policy

Need explicit decision:
- allow;
- deny;
- teacher approval;
- start timer from session start vs student start.

Do not infer silently.

## 11. Result release policy

Need decision:
- immediate;
- teacher release;
- reveal answers immediately or later.

Recommended default for implementation safety:
teacher-controlled release.

## 12. AI Assistant during active assessment

Need explicit policy.

Recommended MVP default:
disable or restrict learning assistant during an active formal test.

## 13. Parent authentication/onboarding

Not yet defined.

Must still enforce explicit ParentStudentLink.

Confirmed 2026-10-16: school-admin verified provisioning/linking, separate parent identities, individual temporary passwords and mandatory first change. Names/phone numbers never automatically establish access. See document 19. Self-service pairing and SMS/email recovery remain undecided; only Admin issues replacements after verification.

## 14. School management role

Proposal mentions school management/admin overview.

MVP may share this with Admin, then split later.

Do not add a complex separate role unless useful.

## 15. Knowledge approval workflow depth

Current recommendation:
Subject Head can review and publish own-subject knowledge.

Possible future:
two-person approval or Admin compliance approval.

Not required now.

## 16. Notifications

Email/push/SMS are future scope unless repo already includes them.

## 17. Realtime technology

Need follow repository:
- WebSocket;
- SSE;
- polling;
- realtime service.

Product requirement is live enough for waiting room/session monitoring.

## 18. Deployment and production SLA

Not defined.

Build production-minded behavior but do not invent enterprise SLA numbers.

2026-10-16 delivery clarification: development and verification are local/dev only until the user changes that boundary. Existing production configuration is retained for future review; do not deploy publicly now. Shared subjects, grade-scoped workflows and manual school administration are clarified in document 18; these do not resolve textbook edition, live AI acceptance, mastery thresholds or year-promotion policy.
