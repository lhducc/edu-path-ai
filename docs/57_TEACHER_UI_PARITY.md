# Teacher UI parity patch — 23/10/2026

Owner requested five corrections after initial production acceptance: account layout, preview logout trapping real login, teacher preview/authenticated parity, teacher-friendly bank presentation without JSON, and removal of UAT provenance from customer screens.

## Final behavior

- Shared TeacherOverview, TeacherClasses and QuestionBank are mounted in preview and real authentication. Real requests still use the backend, while the preview adapter remains isolated. The duplicate preview bank screen is removed.
- Teacher classes open as cards, then a scoped student list. Subject/homeroom tabs use the actual assigned class metadata; homeroom does not create subject access. Overview classes add year and homeroom teacher metadata under the existing authorization query, without adding rows or changing permissions/schema. No migration is needed.
- Overview deck/delivery counts are fetched from their authorized endpoints, with a loading placeholder rather than invented zeroes. Active test-room entry links remain available.
- Preview exit navigates to the real root. Legacy ?preview=1&screen=login URLs are normalized before the mock adapter mounts, including after refresh. An existing real session is restored normally; exiting preview does not invalidate another session.
- Account profile/security panels share a responsive layout; password rules and session revocation are unchanged. Preview cannot change real credentials.
- Bank JSON import UI is removed. Search/purpose filters, paginated cards, detail choices/correct answer/explanation, editing, approval and archive use existing APIs. Long stems wrap instead of overflowing a table column. Preview preserves selected purpose/class/revision metadata.
- Published approval notes and known legacy setup version labels are absent from customer-facing source summaries. Rejection instructions still display for unpublished sources. Original metadata and audit records are preserved. Old imported answer provenance remains stripped by the existing explanation cleaner.

## Verification

122 frontend tests pass; frontend production build passes. HTTP API tests pass locally; full PostgreSQL race/integration suite is delegated to PR CI. Browser checks on isolated acceptance5181: legacy URL recovery plus real teacher login, shared overview, subject-class cards, homeroom6A4, opening its32-student list, bank cards and answer detail, preview role switching/bank/account/exit, and source detail without the published approval banner. Checked desktop1280x720 and mobile390x844; temporary viewport reset. No paid AI calls or production academic mutations.

Local QA contains synthetic load-test records and must not be promoted as production data. The patched image only replaces the QA application; production database/uploads remain untouched. Production release requires explicit approval, successful CI, backup and post-deploy verification. Planned patch tag: v0.1.1 only after deployment of the approved commit. Screenshots remain in ignored data/review.
