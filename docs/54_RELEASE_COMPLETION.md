# Hoàn tất các mục trước trao đổi deploy — 23/10/2026

Owner now authorizes implementing all follow-ups from docs53: tutor clarity/Markdown/section context, self-contained assessment drafts, server-owned shuffling, imported explanation cleanup and approved school setup parity. Earlier “notes only” restrictions remain historical for those turns. Public deployment is a later discussion; domain/VPS are available but no connection details or deployment operation have been provided.

Additional UI instruction: teacher PDF extraction/review must be readable. Student self-study displays textbook page images only, without extracted text or shared OCR blocks. Reviewed knowledge remains available to the assistant.

Mobile self-study prioritizes the assistant, with a section selector and a collapsed textbook disclosure. Opening/closing the book keeps the same mounted assistant and book components, preserving the draft/conversation and selected section. Desktop retains book left / assistant right. This does not change official exam layouts or unlock exam AI.

Work in progress. Do not treat this document or a passing build as acceptance. Preserve current pilot data, exam snapshots, AI ledger and 5177. All synthetic academic tests run in an isolated validation database. No paid model call authorized by this implementation request alone; request explicit quality-evaluation allowance if needed.

## Owner pause and deployment planning checkpoint

Packaging/privacy review completed separately in [55_PUSH_AND_IMAGE_PRIVACY_REVIEW.md](55_PUSH_AND_IMAGE_PRIVACY_REVIEW.md): source/local history/image scans had no findings; push-main image publication, unverified GHCR visibility and final-image rescan are explicit release checks. Owner reports Cloudflare nameservers changed and Docker installed on the Ubuntu VPS; DNS records, actual server state and remote access remain unverified. No connection or publication performed.

Owner paused further feature changes to conserve quota and discuss deployment. No remote deployment, production snapshot promotion, commit or push performed in this run.

- Original approved data remains in `edupath-pilot-setup`, port5180: 68 student accounts, two lessons, eight published sources. Existing test sessions were CREATED1/COMPLETED1 at the last read; no active exam. Original runtime is still the earlier image/schema19. Import-note cleanup did create ten reviewed bank versions and revise one draft deck through the real API; exam snapshots were preserved.
- `edupath-acceptance`, port5181, is a separate migrated copy, now containing an additional **synthetic** 50-student class and completed load-test session. Never promote its database/uploads as owner data. Runtime AI disabled there. The teaching credential on this QA copy differs from the owner-confirmed original credential; private handover files retain the distinction.
- Code contains migrations020–021, section-scoped tutoring/citation parsing, Markdown rendering, self-contained question generation policy, persistent server-owned student shuffling, common admin setup/workspace changes and the mobile AI-first book disclosure. All are still local/uncommitted.
- Verification: backend `go test ./... -count=1` passed on isolated Postgres; frontend119 tests/27 files and build passed. HTTP load test:50 synthetic students,800 measured requests,0 errors, all50 full scores matched shuffled correct answers. p95 was761.54ms on this host, **not a VPS capacity guarantee**, no50-browser/SSE/provider concurrency coverage and no paid AI calls.
- Browser checked mobile390×844 and desktop1366×768: book disclosure, preserved input draft, desktop book-left/chat-right, teacher readable PDF paragraphs and bit mappings; admin student registry preview/authenticated desktop and preview mobile. These are representative checks, not acceptance of every setup dialog/state.
- Current acceptance image `sha256:5a8d40b6967fbe3c8159301639eb241fd03b81b81d18007415bfd6b240e42482` precedes the final source-only preview lesson loader correction; rebuild from the current tree before freezing the deployment image.
- Remaining release checks: real provider output quality (paid eval permission pending), final image smoke check and metadata/permissions verification on restored **owner** data, backup/rollback and target VPS sizing. Section-specific retrieval currently prioritizes section-mapped sources and does not include the shared glossary; lesson-wide retrieval still supports approved same-series shared sources. Preview cannot process/render real uploaded PDF files; do not claim simulated PDF handling as backend acceptance.
- Last original AI ledger read: ceiling50000, spent12230, reserved0, pausedfalse (microUSD);7 FINISHED requests. Preserve it, including any later owner calls. Explicitly carry the existing $0.05 ceiling when configuring production; the generic production environment example has a larger default and must not silently raise this pilot's limit.

Deployment plan: fresh backup of original5180 DB/uploads → immutable image from reviewed current source → restore original data on target → migrate once and provision runtime database grants (no seed/bootstrap) → Caddy/domain/HTTPS → small real-browser test of teacher creation/student exam/result → enable the previously authorized provider configuration with the existing ledger/cap → owner acceptance. Keep a pre-migration backup and previous image for rollback. Hosting/access details are pending; public exposure of the pilot's temporary username=password credentials requires the owner's confirmed demo scope and an explicit reset plan, not silent credential changes.

## Deferred UI refinement — owner confirmed after deploy and CI/CD

Owner identifies a system-wide visual issue: screens feel subdued because backgrounds, cards, borders and buttons have similar tones, with insufficient emphasis and visual hierarchy. This is not primarily a request to reduce whitespace or fill empty areas. The supplied document-detail screenshot is a direction reference, not a request to redesign only that screen.

Schedule this work **after deployment and CI/CD setup**. Do not resume feature/UI implementation for this item during deployment preparation.

- Review the whole system using shared tokens/components: distinguish page backgrounds from white content surfaces, add purposeful blue/cyan borders or accents, and give key icons a subtle background.
- Clarify heading/body/secondary-text hierarchy and contrast; make the primary action visibly dominant while keeping secondary actions quieter and readable.
- Preserve the approved spacious layout and existing business workflows. Do not add content to fill space, decorate every card equally, or use saturated backgrounds everywhere.
- Apply changes consistently to preview/authenticated screens and shared teacher/head workspaces, including nested and empty states. Verify representative desktop/mobile screens and text/control contrast under docs28 before acceptance.

Deployment and CI/CD remain ahead of this visual-polish backlog item. No application code changed for this request.

## Resolved implementation conflict

Approved preview separates homeroom responsibility from subject teaching in the same class; legacy AssignHomeroom required teaching that class. The shared setup keeps independent homeroom selection, validates an active individual teacher and one homeroom per academic year. This relationship does not grant subject teaching scope. Existing course permissions remain actual subject/class assignments; no shared account or merged roles.

Legacy year open/close transport now delegates to the shared setup policy: one current active year, reviewed factual summary before closure, existing open-exam and calendar locks preserved. Year summaries count published grade entries (including manual grades), without double-counting test results.
