# Implementation decisions — 2026-10-14

## Confirmed by the user in this conversation

- Responsive React web application, **not React Native**. React + TypeScript + Vite.
- Mobile student workflows first, especially assessment on phone browsers.
- Textbook: Informatics 6, **Kết nối tri thức với cuộc sống**, entire book in scope. Source PDF has not yet been provided; never synthesize official textbook contents.
- Backend Go; PostgreSQL + pgvector; Gemini embedding and DeepSeek generation behind separate interfaces.
- One class of 40 students. Production hosting required, separately funded.
- AI budget: VND 100,000 for the demo campaign. No automatic recurring reset/top-up.
- JWT authentication (user corrected the proposed opaque session authentication).
- Admin provisions named individual accounts; parent access uses an explicit link.
- Deny late join; official timer starts when teacher starts.
- Teacher controls result release, including answers. AI assistant unavailable to a student with an active unsubmitted formal assessment.
- Mastery: earned / possible points by KnowledgeUnit over graded questions, version `weighted-points-v1`, with evidence count. Completion alone is not mastery. No invented weakness threshold.

## Proportionate implementation choices

- JWT HS256, 8-hour expiry in HttpOnly/SameSite=Strict cookies, Secure in production. Validate current active account and token version on every authenticated request. Logout revokes outstanding tokens for that account. Same-origin checks protect mutations.
- HTTP for acknowledged writes, SSE snapshots every 2 seconds for a session, server state authoritative. Single-instance baseline, no message broker.
- 768-dimensional vectors and exact search inside authorized published school/grade/subject/lesson/version scope. Embedding model must remain identical for query and document vectors.
- Demo student quota: 10 explanation attempts across the campaign. USD 2.50 internal AI ceiling in integer micro-USD leaves room within VND 100,000 for FX/payment variance. This is a configurable proposal, not a provider billing guarantee.
- Reserve conservative input/output cost in a transaction before every external call. Uncertain calls keep their reservation until explicit reconciliation. No automatic retries or silent budget reset.
- Billing reconciliation requires an Admin-confirmed amount and provider reference. A dedicated persisted pause flag survives reconciliation/migration; resume is an explicit audited action requiring resolved calls and remaining funds. Already-incurred overages are recorded, never hidden by capping the ledger at the reservation.
- Native PDF extraction via Poppler. Scans/layout-heavy pages require review and a separate OCR decision. No textbook is pre-published or downloaded automatically.
- Provider keys and production infrastructure are not available yet. Actual deployment must be verified on the chosen host; Docker files alone do not prove production readiness.

## Conflicts addressed

- Reassessment is required to demonstrate the complete loop even though document 01 calls it P1. Treat minimal reassessment as required in this implementation.
- `approve` both approves and assigns a path atomically (`TEACHER_REVIEW → ASSIGNED`); no unreviewed assignment endpoint.
- Admin has no implicit academic publishing override. Subject Head scope is mandatory.

## Still open

- Actual source PDF/edition and validated extraction quality; handling decorative/front-matter pages and OCR.
- Hosting provider, domain, backup destination, operational objectives, and production secrets.
- Formula confidence calibration / weakness thresholds; no statistical certainty claimed.
- Automatic school-year rollover and historical enrollment promotion policy; manual school/year administration and switching among existing assigned roles are implemented.
- Model quality on approved Vietnamese textbook content and provider data-processing terms.
# Subsequent scope clarification

The user requested a general school platform whose demonstration data is Informatics 6, rather than an application branded and organized exclusively around that subject. See [18_UX_AND_SCHOOL_SCOPE.md](18_UX_AND_SCHOOL_SCOPE.md). Academic years, Grade 6–9 class catalogs, subjects, assignments, account activation and actor navigation are now part of the implementation. Preserve existing academic history; no automatic year rollover is decided.

As of 2026-10-16, work and verification remain local/dev only. Production-quality constraints apply to that local implementation. Subjects are a shared school catalog; grade belongs to classes and academic artifacts, not to the subject record. Migrations 006–007 preserve the existing TIN6/Grade 6 data and add scoped foreign keys. A selected subject/grade is context, not authorization. Expiry is an audited system operation that grades due attempts without releasing results, even if the teacher account has been revoked.

