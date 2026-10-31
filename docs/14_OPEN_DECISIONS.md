# 14 — Open Decisions / Do Not Assume

29/10 owner-approved frontend demo parity (docs77): remove reset/empty-school/year-transition buttons; reuse production UI with a fully seeded, in-memory FE adapter. All demo actions remain local, no API/server writes; reload restores the seed. Only display names may come from production identities; enrollments, accounts, relationships and academic evidence are fictional. Package published Informatics6 curriculum/SGK as static demo assets; exclude draft/private data. Keep role switching usable in focused demo screens. Authenticated users retain real APIs and scoped permissions. Separate feature-demo launcher remains deferred; implementation approval is not production release approval.

Owner confirmed27/10 authoring refinement: create practice/test → basic-name/course popup → expanded in-app composer (no browser fullscreen) → upload Word → review one question with grouped navigation → confirm inclusion. All imported questions are included by default; exclusion is reversible within review, edits stay when changing questions. Unsupported essays in practice must be corrected or explicitly excluded. Exam authoring/preview has no explanation section; practice retains it. Structure changes require choosing exact questions before reducing an existing group and preserve remaining points. Lesson/knowledge mapping and AI difficulty classification are deferred; this UI pass keeps the existing mandatory persistence contract and must not claim automatic mapping/classification is solved. ZIP guidelines, shared-bank purpose-policy migration and general UI audit remain separate unfinished work. See docs74 checkpoint14.

Owner authorized 24/10: implement the deferred notes autonomously on local QA, prioritizing clear, low-risk work, with tests and browser review. Do not push, deploy production, reset academic data or increase/reset quota. This supersedes the plan-only restrictions below for the docs59 backlog; unresolved product policies and paid AI limits remain unchanged.

Latest customer demo plan (23/10): see [60](60_CUSTOMER_DEMO_PREPARATION_PLAN.md). Grades6–9, Informatics demo, only existing6A4/6A7 and no new classes; remove the 10-turn student AI demo quota while retaining the authorized spending ceiling. Word-import explanations may use model reasoning without mandatory SGK citation, scoped to that teacher-reviewed import feature. Production reset scope, including the original ten bank questions, is not yet finalized. This turn is plan-only, not execution/release approval.

Latest owner direction 23/10: no production deployment while collecting fixes. Class setup and issued-account handover are local work in [58](58_CLASS_SETUP_AND_HANDOVER.md). New tutor clarity/source-attribution feedback, global spacing/information hierarchy review and full-test preview popup are **plan only** in [59](59_DEFERRED_AI_AND_UI_REFINEMENTS.md). Do not implement that backlog or call paid AI from these notes alone.

Confirmed23/10 after real generation test: owner accepts the current demo temporarily and requests **plan only** for self-contained text questions that do not rely on absent figures/tables or arbitrary memorized bit strings. Implementation, any automatic checks and quality evaluation are deferred; do not change current generation policy or existing drafts or call paid regeneration based on this feedback. Details in docs53.

Confirmed 23/10 assessment demo setup: owner authorized the three areas in docs53, including real DeepSeek for owner-operated generation and temporary same-username student passwords/no first-login for both agreed classes. Local5180 is now populated; the earlier owner-guided stop has been superseded only for these three areas. No automatic paid generation, wider setup redesign, AI class-summary feature or public deployment is authorized by this step.

Confirmed 23/10 ongoing parity requirement: future screen, navigation and role/workspace changes must be synchronized across preview and authenticated FE against the latest approved decisions, including removal of obsolete entry points. Preserve newer knowledge changes. Shared workspaces do not imply merged backend roles or expanded permissions. Document remaining backend gaps and verify both modes before claiming full completion; see AGENTS section8 and docs28 section13. This is a working rule, not a claim that all existing discrepancies have been repaired.

Confirmed 23/10 navigation: the approved preview school sidebar is the shared menu for preview and authenticated Admin. Student cohorts have their own entry; staff permissions and assignments belong inside Cán bộ nhà trường. Preserve the newer KnowledgeWorkspace (docs49) in the authenticated app. Sidebar parity does not certify full school-setup workflow parity; prototype profile-first enrollment/account handover remains an integration gap in docs31–32.

Confirmed 23/10 fresh setup: [52_CLEAN_PILOT_SETUP_AND_RELEASE_DATA.md](52_CLEAN_PILOT_SETUP_AND_RELEASE_DATA.md). Owner guides a new empty local school at localhost:5180. Keep previous 5177 data, paid AI disabled, later promote the approved data snapshot rather than reseeding/reprocessing on production. Load-test synthetic records belong only to a clone; no automatic roster import or public deployment is authorized by this initialization.

Confirmed 23/10: [49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md](49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md) supersedes document 48's restriction on Subject Head publication. Heads manage authoring/review/publication within assigned subject scope and delegate per lesson. School Admin owns structure. Upload multiple PDFs at lesson level, then reuse pages across section cards. Student study uses focused viewport with book left/AI right and explicit starter questions; no auto paid calls.

Confirmed knowledge workspace: [48_SUBJECT_KNOWLEDGE_WORKSPACE.md](48_SUBJECT_KNOWLEDGE_WORKSPACE.md) replaces implicit Subject Head publication. Use individual editor/reviewer grants, Admin-owned curriculum structure, independent document versions and approved shared glossary. Upload does not authorize paid OCR/vision. No shared subject account; no automatic extra grants to existing teachers.

Confirmed 22/10 AI/self-study scope: [46_AI_PILOT_AND_STRUCTURED_SELF_STUDY_PLAN.md](46_AI_PILOT_AND_STRUCTURED_SELF_STUDY_PLAN.md). No section prerequisite locks; prioritize Lesson 3 assessment/revision and Lesson 4 self-study. Total AI budget 200,000 VND across providers/document processing. Exact solution-reveal thresholds, document reader and cloud setup remain open; no paid AI or public deployment performed.

Confirmed 22/10: late entry now requires teacher approval and shares the existing exam deadline; location remains proposal-only, not collected. See [45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md](45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md), which supersedes earlier blanket late-entry denial.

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

29/10 owner-approved implementation: the teacher Kiểm tra entry is one page with exam decks above and individual class sessions below; no separate Đề đã soạn page or intermediate plan screen. Multi-select classes creates independent sessions named from deck title + class, starting CREATED without scheduled opening. Keep immutable snapshots, permissions and legacy data; a persisted plan may remain an internal grouping, never a shared control/state for the classes. Room controls return directly to the common page. Collection settings move out of creation into each room: off by default, or a user-entered positive integer threshold, editable in CREATED/WAITING_ROOM and locked from START onwards. Server must lock/validate/audit updates; changing one class must not affect another. Existing deadline collection remains unchanged; this choice concerns screen departures. TBM and live-AI acceptance remain deferred.

23/10 pilot decisions are recorded in [51_PILOT_SCHOOL_SETUP.md](51_PILOT_SCHOOL_SETUP.md): 2026–2027, separate admin/teaching accounts, two classes and homeroom assignment. Owner explicitly requested skipping first-login for the 70 pilot accounts and student passwords equal to usernames, including the public demo. This is a scoped data exception; it does not remove the global first-login policy or establish readiness for regular production.

Not defined.

Build production-minded behavior but do not invent enterprise SLA numbers.

28/10 subject gradebook decision: the owner wants automatic TBM but explicitly deferred supplying its formula. Do not implement manual averages or choose coefficients/rounding/required assessment counts. The integrated gradebook may show classified published ĐGTX/GK/CK now, with TBM left as an em dash. Owner subsequently explicitly authorized copying the production DB/uploads into private local QA; docs74 checkpoint26 records successful restore/migration/QA. This resolves the earlier data-copy approval block, not release approval. Production deployment remains a separate decision.

2026-10-16 delivery clarification: development and verification are local/dev only until the user changes that boundary. Existing production configuration is retained for future review; do not deploy publicly now. Shared subjects, grade-scoped workflows and manual school administration are clarified in document 18; these do not resolve textbook edition, live AI acceptance, mastery thresholds or year-promotion policy.
