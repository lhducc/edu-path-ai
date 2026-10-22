# Product scope and UX revision — 2026-10-14

Latest correction (2026-10-16): document 20 separates class enrollment from curriculum subjects and removes the student subject-exploration page from the Subject Head workspace. Demo content is configuration only; it is not a product-wide scope limit.

## Delivery clarification — 2026-10-16

The user explicitly requires development and verification **only on local/dev** for now. Do not publish, provision external hosting, expose the local services publicly or make paid AI calls. Keep production-level authorization, validation, data integrity, auditing and critical negative tests in dev; security is not a demo shortcut.

The target is the complete specified EduPath product workflow, configured initially only for Grade 6/Informatics 6. Do not label all product features complete while requirements remain unmet. Other subjects are configuration/content expansion, not separately hardcoded applications. The visual preview may contain isolated synthetic examples, while the actual database must not be populated with other subjects' academic data merely to make the product look larger.

The user clarified that Informatics 6 limits the **demonstration content**, not the school product's identity. The application shell must present a school platform with subjects, classes, users and actor-specific workflows. This supersedes the prior pilot-only administration boundary in documents 15–17; it does not declare all subjects' AI/content pipelines verified.

Implementation scope for this revision:

- School Admin: a real school overview, academic years, Grade 6–9 classes, shared subject catalog, account search/detail/name updates, explicit role/class/subject assignments, account activation, parent-child links, school name settings, source processing status, budget and audit view. Persist mutations with scope validation and audits. No destructive deletion or automatic year rollover.
- Existing classes retain their IDs and data. Their academic year remains unset until Admin chooses it; migration must not guess historical dates.
- Student: subject directory before curriculum, clear next actions, mobile exams remain focused. Teacher: overview separate from assessment creation and student support. Subject Head: overview separate from governance work. Parent: child context and released progress.
- All actors share navigation, typography, spacing, badges, filters and responsive states. Refer to https://lucianlabs.dev/uxui-prompt/ for interaction ideas (tabs, filters, contextual details, progress and activity views); no external code/skill installation is required.
- Multi-subject configuration and learning workflows use a selected subject/grade context, enforced server-side against role assignments. Subjects are shared across grades; classes, curriculum, sources, assessment grade snapshots, profiles, comments, paths and AI artifacts carry the grade. Subject Heads govern all grades of their assigned subjects. Other subject cards show configuration/readiness honestly. Only Informatics 6 content will be loaded for this demo; real textbook and live AI quality have not been accepted.
- No new mastery thresholds, automatic promotion, timetable, billing, notifications, school ERP or production SLA are decided here. Unresolved decisions in document 14 remain unresolved.

This revision adds migrations 006–007 and school-admin API groups. Existing data defaults to TIN6/Grade 6, preserving the prior demo. Tests must cover non-Admin and cross-school denial, invalid year/grade/subject references, account revocation, protection of the last active Admin, audit attribution and separation between subjects. The query parameter `subject` is context, never proof of authorization; every service must enforce the relevant assignment. Subject codes remain immutable and are scoped to one school.

Teacher workspaces use overview → searchable/paginated student list → individual support, and assessment list → session detail. Session snapshots preserve previously requested analytics and show connection status. Per-question correct/submitted counts come from graded attempts. Knowledge metadata can be corrected before publication; published/processing sources cannot be silently edited. A revoked processing requester causes a failed queue item with audit, and an authorized retry records the new requester. Timed exam finalization does not depend on a teacher's active login and never auto-releases answers.
