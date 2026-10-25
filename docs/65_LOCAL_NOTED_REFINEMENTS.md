# 65 — Local noted refinements — 24/10/2026

**Tiếp tục25/10:** xem [69](69_SESSION_SUPPORT_DRAFTS_AND_UI_FOLLOWUP.md). Đã bổ sung nháp hỗ trợ học sinh trong bộ nhớ tab và kiểm tra khôi phục khi chuyển màn ở authenticated/preview; đóng QA bảng giáo viên preview desktop còn thiếu; sửa Tiến bộ từ chữ9–11px sang14–16px và metric mobile thành hàng gọn.163 FE tests/build đạt. Hộp thoại native unload chưa kiểm tra được do quyền điều khiển cửa sổ; toàn bộ UI audit chưa hoàn tất. Image cuối/ảnh/boundaries ở69, supersede các trạng thái pending tương ứng bên dưới. Không push/deploy.

## Resumed24/10: student exam report closed locally

**End-of-run checkpoint:** three complete units are ready for owner QA: student published-result report (68), recoverable progress/report load failures, and teacher result-table readability plus working local table sorting. Latest healthy QA image `sha256:ffa84e98018b60b54462b82075f64e4bdaa78cfa9d3b022d9f1ea980b881a1cf`, FE `index-wZfFQCGI.js` / `index-ybJeZsE2.css`.158 frontend tests/36 files and build passed. Backend full suite with no skips remains current. Quota95% used; no reset/purchase/paid provider call. Local only, no push/deploy.

Owner resumed autonomous big update, still no push/deploy. [68](68_STUDENT_EXAM_RESULT_REPORT.md) records completed own-student correct/wrong/unanswered reporting after teacher publication, safe GET/SSE, weighted scoring and persisted reopen entry. Full backend suite passed with no skip;150 FE tests/34 files and build passed. Browser authenticated/preview desktop/mobile checks passed, including prepublication hiding, locked exam AI, submit, automatic publication update, long stems, Tiến bộ reopen and reload. Latest QA image/assets and QA-only data receipt are recorded in68. Broader UI audit remains unfinished; earlier paused/plan-only status for this particular feature is superseded. No paid AI/reset credit or production action.

### Closed: recoverable loading errors for progress/report

Profile previously stayed at “Đang đọc bằng chứng học tập…” after a failed request, with no local retry. It now has an accessible error region, Vietnamese network guidance and retry; scoped server messages remain intact. Old-request failures after student changes are ignored. Preview keeps its existing data adapter; no artificial error is injected into demo data. Exam report load errors use the same understandable network wording, an explicit return to Tiến bộ and retry, with valid block HTML.

154 frontend tests/35 files and build passed; four Profile regression cases cover retry/recovery, stale rejection, missing student and forbidden data. Browser QA stopped only the acceptance API (not DB/pilot/production), checked mobile390×844 and desktop1366×768 error/retry layouts,44px retry action and no overflow, then restarted API and recovered without re-login. Report load failure and return action were inspected at both sizes; EventSource also recovered a report after reconnection. API was restored after each fault. Images in `student-report/profile-error-*` and `report-error-*-final.jpg`; no academic writes beyond the earlier QA report fixture.

Latest local image `sha256:06ededa671f98693615eda624de19eb52fc0bf4cb04f056ee8f2c9cd4ba15c2c`; frontend `index-CLGNBgDH.js` / `index-Bh8BMBOe.css`. Existing bundle warning remains. The backend suite from68 is still current; these follow-ups changed frontend only. No push/deploy.

### Closed: readable teacher results and functional local table sorting

Observed result-table body12px, headers10px and student name/code running together. Scoped the teacher exam reports to16px desktop cells/14px headers, darker header text, wrapped content,15px actions and separated bold name/14px code. Existing mobile card rule keeps15px cells. Other global table typography is not claimed audited. Removed the misleading “Kết quả mô phỏng” from authenticated teacher attempt details; preview retains it, along with its existing mock-result badge.

Browser also exposed a functional bug: uncontrolled ResponsiveTable changed sort arrows but never reordered tbody rows. It now uses the existing stable sort helper on its complete supplied rows, including nested cell text. Controlled tables retain external sorting (before their pagination), and sortable=false remains fixed order. Four regression cases cover desktop/mobile controls, natural names/numbers/ratios, associated row actions and controlled/disabled boundaries.158 FE tests/36 files and build passed; existing bundle warning unchanged. No backend changes in this unit.

Authenticated QA on the existing50-student completed synthetic class6QA50: desktop1366×768 and mobile390×844 table/cards, actual ascending001/descending050, unchanged result counts/scores, open the matching attempt, no false simulation label, no horizontal overflow. Read-only; no new teacher assessment/grade publication. Preview: created one explicitly QA-titled20-question/40-student test using existing tab-local simulation controls, progressed once and collected saved answers; populated mobile table, Vietnamese ascending/descending names, correct linked attempt and explicit simulation label verified. No new QR fixture/backend scenario was added. Evidence `data/review/noted-refinements/teacher-report/`. Populated preview desktop was **not** verified: browser viewport capability kept targeting the other managed tab; preview stayed390px. Shared desktop component was verified authenticated, but this cross-mode visual combination remains an explicit QA gap.

Remaining: full role/screen/dialog/error/contrast audit, populated preview desktop teacher report, extreme teacher-person-name fixture, real older-teacher usability, paid-provider answer-quality acceptance, and policy for support-form recovery across navigation. Full Tin6 home study still awaits owner-split PDFs (only Bài3/Bài4 folders present; original whole-book PDF is not an approved import plan). QR demo remains a separate later release. Do not resume production work from this checkpoint.

## Authorized scope

Owner authorized autonomous implementation of clear deferred notes using the remaining current five-hour quota. Local QA only; no push, production deployment, data reset, paid AI probe or quota reset/purchase. Branch: `fix/local-noted-refinements`. Earlier plan-only wording in docs59/14 is superseded for this batch. Cleanup changes in docs64 and the owner's existing notes remain preserved.

## Implemented; targeted browser acceptance completed, broader review remains

- Full-deck preview is now a wide, scrollable native modal using existing QuestionDetail. Editor/question selection, unsaved inputs and review checkbox stay mounted. X, Escape and the return action close only the preview. Shared Modal now explicitly restores focus to its connected opener. Empty decks cannot launch preview. The composer navigator no longer sticks over question content.
- Student lesson selection remains local to PublishedLesson; explicit button types guard against accidental submission. The current source already returned from a section to its list; do not claim a reproduced routing bug. LessonAssistant no longer remounts on every section change; section ids scope conversations while the lesson preserves messages/draft. Changing lessons remounts lesson state to prevent cross-lesson leakage. Completion and academic state are unchanged.
- School name uses balanced wrapping rather than hard-coded breaks or smaller text. Completion button has a separate spacing rule. Known flex toolbars use gap without the legacy extra adjacent-button margin. Single selects have a padded chevron; mobile answer previews put the correct-answer badge on a separate row.
- Source comparison displays each chunk in a separate readable card with a 78ch reading measure, 16px content, source metadata and section title. Presentation-only paragraph reflow keeps A–D labels with their option text; stored source content is unchanged.
- Teacher student support groups identity, assessment evidence, path review/authoring and teacher comments. Desktop uses two task columns when space permits; mobile stacks them. Evidence labels are readable and wrap. No fake evidence, new permission or automatic teacher approval. Clearing a path unit selection no longer dereferences an absent unit.
- Tutor prompt registry v5 encourages smaller explanations, arithmetic reasoning and familiar examples inside approved lesson scope, distinguishes explanation from textbook claims, emits source metadata for the footer and limits solution mode to the exercise currently discussed. History retains six recent scoped turns, each answer bounded to 3,000 characters. Existing source/publication, active-test, guidance and budget checks stay enforced. No paid-provider quality acceptance claimed.

## Verification so far

- Frontend: 133 tests across 31 files and TypeScript/Vite build passed. Existing bundle-size warning remains.
- New FE regression tests cover unsent draft/messages/conversation scope through section transitions and option-label reflow without changing source words.
- Chrome QA authenticated teacher: full preview at 1366×768 and 390×844, ten questions, no horizontal overflow; unsaved question 3 retained; X/Escape/return restore focus. Test edits were discarded without saving the deck.
- Student support: authenticated synthetic QA student viewed at desktop/mobile, task columns stack without overflow. Source details: two comparison cards, 16px text and no horizontal overflow on mobile. Latest minor style changes still require final rendered review.
- Final backend run passed: 93 tests, zero failures, one skipped test (`TestSecurityRuntimeDatabaseRole`, missing runtime-role test configuration). The six-turn, bounded-answer and section-isolation regression passed. No paid provider was used.

## QA runtime

Pilot remains http://localhost:5180/ unchanged. Owner acceptance target is http://localhost:5181/. QA DB/uploads are the existing isolated acceptance volumes; never promote synthetic QA data to production.

The final image `edupath-app:noted-qa` contains both the frontend build and a Linux backend built from this working tree, based on the existing acceptance runtime. Image id: `sha256:de59260db120e3c62aecd8503ce5998f6790162e75f5711d3380cd5792d6d8ea`. QA API and DB were healthy after restart. Private build/compose helpers and screenshots are in ignored `data/review/noted-refinements`; no secrets are stored in source. Startup uses the existing acceptance Compose files plus that folder's `compose.override.yml` with `--pull never --no-build`. Pilot and production were not updated.

## Still to complete / limits

- Final QA image and backend verification are complete. Authenticated student desktop/mobile round-trip verified: section → Các phần học returns to the same lesson's four cards, retains the unsent AI draft, and does not complete the lesson. Mobile section selection and book collapse preserve the draft. Outer Bản đồ học tập still returns to the curriculum. No AI message was sent. At 1280×720 book/assistant fit the viewport without horizontal overflow; completion gap measured 24px. Full preview-mode populated-workflow browser parity remains unverified; shared implementation and adapter tests do not replace that check.
- Desktop/mobile source/support layouts were inspected, but final small follow-ups (15px evidence labels, select chevron, mobile answer badge and option paragraph reflow) still need a final rendered recheck. Do not claim a whole-system spacing/contrast audit is complete.
- Whole-system UI audit and older-teacher usability testing are broader than these targeted fixes. Do not mark every screen reviewed. Preserve EduPath cyan/raised buttons; WeDo is a composition reference only.
- Prompt changes and fake-provider tests do not prove live model explanation quality. Owner can test the original multi-turn example later within the existing spending cap.
- No schema migration or production change is required by this batch.

## Stop checkpoint

The current five-hour quota reported 100% used at the last check. No quota reset, purchase or automation was created. Source changes remain local and uncommitted on the working branch; no push, PR or deployment was performed. Further implementation and outstanding visual checks are left for the next authorized work window.

## Follow-up QA closure — owner resumed 24/10/2026

Owner confirmed: finish and verify each task before starting another; questions/approvals that cannot be answered go to a named backlog while independent work continues. Local/QA only; no push or production deployment.

### Closed: full-deck preview

The long-scroll mobile check exposed a fragile footer inside the scrolling body. Modal now supports an optional footer outside its body, used only by full-deck preview; other callers retain their current layout. Preview content is a named focusable region for keyboard scrolling. Native modal cancellation and focus restoration remain.

Verified against the updated QA image `b17c34dc670a6d31eb1f16dfbb048971dce801061774918cda5f6a654bdabb69`: authenticated ten-question deck and synthetic preview 100-question deck, desktop1366×768/mobile390×844, End to the final question, content bottom above footer, no horizontal overflow, Escape/return focus, selected question and unsaved input retained. Review checkbox retained in the authenticated long-draft case. Empty-deck preview disabled. Test edits were discarded, not saved. Frontend133 tests/build passed before adding the focusable region; TypeScript/build passed after that attribute-only change. No other source changes followed before browser acceptance.

Evidence in ignored `data/review/noted-refinements/qa-closure`: preview-end-desktop.jpg, preview-end-mobile.jpg, preview-100-mobile.jpg. This closes popup-specific parity, not the entire preview/role audit.

### Closed: student support layout and draft preservation

Saving one support form previously refreshed the entire student selection and discarded the other form's draft. Refresh now preserves mounted forms and checks the active student/request before applying late responses. Changing students still clears drafts. Path summaries and review actions occupy separate rows so long goals remain readable on mobile. The section is named “Lộ trình của học sinh” because it includes multiple statuses.

Preview exposed two existing integration gaps: comment submission and editing a pending path were unsupported. Both now operate in tab-local synthetic storage. Preview checks teacher class access, comment length/visibility, family visibility and pending-review edit state; no request falls through to the real API. This is not backend persistence. Existing authenticated server rules remain unchanged.

Verification:140 frontend tests/32 files and TypeScript/Vite build passed. Four draft/late-response regressions and three adapter permission/state tests were added. Authenticated support checked at1366×768,1280×720 and390×844; preview save/comment/path edit checked through UI and mobile390×844. No horizontal overflow; mobile path summary gets full card width. Empty-evidence state checked read-only on a cloned pilot student. Saving comments retained unsaved goals; saving paths retained unsaved comments and visibility; changing students cleared drafts.

Only synthetic QA Load Student001 in isolated acceptance DB received two explicitly marked TEACHER_ONLY comments and one TEACHER_REVIEW path. No path approval or parent sharing occurred. Receipt: ignored `qa-closure/student-support-persistence.json`. Browser evidence: support-desktop.jpg, support-empty-desktop.jpg, support-path-mobile.jpg, support-preview-mobile.jpg. No paid AI call was made.

Latest local QA image: `sha256:d2197810460471802168117d75fe0ebce9617c99d247510dbc699657ae95c4da`, frontend `index-DUf0Yd5_.js`. It supersedes earlier image ids above. Both acceptance services healthy; pilot5180 and production untouched. Source remains uncommitted, no push.

Remaining: final source-comparison rendered checks, populated self-study preview parity, broader screen-by-screen visual audit. Real teacher usability and paid-provider answer quality remain separate acceptance work. Unsaved navigation away from support forms has no new confirmation/autosave policy; do not imply cross-navigation recovery.

### Closed: source-comparison reading cards

Authenticated published page15 checked at1280×720 and390×844: two separate comparison cards,16px content, no horizontal overflow, and every A–D label stays with its option. The source wording/storage is unchanged. Preview source card checked at1366×768 using the existing explicitly illustrative source. Its unsupported “Mở PDF gốc” real-API link is replaced by “Nguồn minh họa · chưa có PDF gốc”; authenticated sources retain their PDF link. Preview does not process or render real uploaded PDFs.

Evidence: source-compare-desktop.jpg, source-compare-mobile.jpg, source-compare-preview-desktop.jpg in the ignored QA closure folder.140 frontend tests and build passed after this correction. Local QA now uses image `sha256:86c3f8bb65043c56dec61d331e81984f6460c79ba19c25c57f81561f4b1b84ff`, frontend `index-DXQeDp76.js`; services healthy.

### Closed: teacher overview hierarchy

Grouped greeting and existing factual metrics into one light-cyan introduction, with a cyan edge and book icon. The assessment task gets a stronger border; task icons help distinguish groups. Descriptions are16px with a readable line height, and the subject label uses the selected subject rather than hard-coded Informatics. No extra metrics or decorative content were added; navigation and permissions are unchanged.

Measured the old white-on-cyan primary button at2.44:1. On this overview only, cyan is darkened to#007fa9 (white text4.56:1; hover#006d91); raised-button geometry is preserved. This is deliberately scoped: shared-button contrast elsewhere remains an audit item and is not claimed fixed.

Verification:140 FE tests/build passed; authenticated1280×720 and390×844 plus preview1366×768 and390×844 visually inspected. No horizontal overflow,44px main action on mobile, empty homeroom copy and real counts retained. Main authoring action and class entry actions lead to their existing screens. Evidence: teacher-overview-low-desktop.jpg, teacher-overview-mobile.jpg, teacher-overview-preview-desktop.jpg, teacher-overview-preview-mobile.jpg. No academic data was written.

Current QA image superseding previous ids: `sha256:6c62545dfba41b1ab6fb910556dc9c0b1817159e81d3485f645dbd37761a1614`, frontend `index-COMa8cNk.js`/`index-SFL-Z3KW.css`. Healthy on5181; no push/deploy.

### Current visual audit coverage

| Area | Actual acceptance scope | Remaining |
|---|---|---|
| Composer full-deck preview | Authenticated10 questions + preview100, desktop/mobile, footer/focus/draft | Other authoring dialogs |
| Student support | Authenticated + preview, empty/filled paths, save/draft boundaries, desktop/mobile | Human teacher usability; unsaved-navigation policy |
| Source comparison | Authenticated2 chunks desktop/mobile; preview illustrative chunk desktop/mobile | Other source workflow states |
| Teacher overview | Authenticated + preview desktop/mobile, empty homeroom, navigation | Live-session card state, extremely long names |
| Student lesson navigation | Authenticated desktop/mobile; preview configured sections desktop/mobile; continuity regression | Preview actual PDF processing remains unsupported by design |
| Shared controls and other workspaces | Targeted spacing/select/school-name fixes only | Full role/screen inventory, contrast/focus/error/loading audit |

Decision/approval backlog: paid-provider tutoring quality evaluation (no paid call), real older-teacher usability session, and support-form recovery across navigation (no autosave/confirmation behavior invented). None blocks independent local UI work.

### Closed: duplicate comment submission guard

CommentForm now locks the save action and inputs while submitting, shows “Đang lưu nhận xét…”, and blocks a second synchronous submission with a ref guard. Failure unlocks without clearing text or visibility; success resets once. AI feedback is disabled during save and an already-running AI response cannot overwrite the submitted draft during that save. This is a single-form guard, not a claim of cross-tab/server idempotency.

Added a deferred-request regression covering duplicate submit, locked fields, late AI draft, failure preservation and successful retry.141 frontend tests/build passed. Browser QA: real backend validation failure on synthetic QA Load Student001 retained text/TEACHER_ONLY and re-enabled Save; no new comment was persisted. Preview mobile successful save still clears the submitted form and reports success. No paid AI request.

Latest QA image: `sha256:29de75ea3d702e2af5a332a318204c5f1b753ab42ddc6a8dd9b9f092eae54643`, frontend `index-BzXQYb7o.js`; services healthy. Evidence: comment-validation-error.jpg. Pending-request timing was verified deterministically in tests; the browser backend is too fast to claim a visual timing observation.

### Closed: preview section-navigation parity and mobile card arrows

Created two explicitly named QA sections through the preview admin framework UI, then switched to the student workspace in the same tab. At1366×768 and390×844, opening either section and pressing “Các phần học” returns to that lesson's section list and preserves the unsent AI draft. Mobile section select/book collapse also retain the draft. No completion action or AI send was performed. Sections correctly say content is being prepared; this verifies navigation with configured sections, not real PDF rendering or textbook acceptance. All setup writes were synthetic tab-local state.

This check found mobile card arrows wrapping to a new left-aligned row. Shared mobile card layout now uses icon/content/arrow grid columns; teacher status badges have a separate row. Verified student preview with a long title and authenticated teacher's four published sections at390×844. No horizontal overflow; arrows stay at the right. Desktop1366×768 reviewed after the change.141 frontend tests/32files and TypeScript/Vite build passed.

Preview source reading also checked at390×844 with screenshot source-compare-preview-mobile.jpg. Other evidence: study-preview-roundtrip-desktop.jpg, study-preview-roundtrip-mobile.jpg, lesson-cards-teacher-mobile.jpg.

### Current handoff checkpoint

Latest exact QA image: `sha256:11806e1aaecde9dfc487b65706f04a957083be55dd4f81158ca905e1037b3522`; frontend `index-CsMIWO0A.js`/`index-C1oDSBuq.css`. All changes remain local on `fix/local-noted-refinements`, uncommitted. No push, PR, release or production deployment. Acceptance DB retains the existing synthetic data; only the two private comments and one unapproved path described above were persisted in this resumed work. Failed validation probes did not add comments. Backend test result remains93 passed/one configuration-dependent skip; subsequent changes were frontend only.

At the final planning check, the current5-hour window was95% used. No reset/purchase/scheduled automation. Prioritize completing verification/hand-off over beginning another large task near the limit. The overall autonomous goal remains unfinished; the targeted items above are accepted within their stated scope.

Next independent work: screen-by-screen shared-button contrast and focus audit; remaining admin/head/student/parent screens and dialogs, including errors/loading/long content; teacher live-session overview state and long-name case. Admin subject catalog currently has no card entry to the curriculum workspace (available under Operations); assess discoverability before changing navigation.

Owner-dependent backlog remains: paid-provider tutoring quality budget, older-teacher task testing, and unsaved support-form navigation recovery policy. Nothing was auto-approved while the owner was away.

Final small closure: source headers omit absent author metadata and hide an empty action strip. Preview mobile confirmed no blank attribution/separator and no overflow; authenticated published page15 retains its author/editor/reviewer, PDF link and version actions.141 tests/build passed. Evidence updated in source-compare-preview-mobile.jpg and source-header-final-desktop.jpg. Final QA image superseding all ids above: `sha256:dd3798e13a3055a73fa5f4d6d82f8d8b307e8df5794094614c71f4a56c966d35`, frontend `index-CN-5rbhD.js`/`index-6ErpbWqW.css`.

### Resumed24/10 afternoon: shared primary-button contrast and keyboard focus — closed

Owner explicitly resumed the interrupted local work. New quota-window snapshot was13% used; no reset credit was used. The production USD2 operational adjustment remains separate (docs66). The newly noted student correct/wrong report remains plan-only in docs59, not part of this implementation batch.

Separated actionable button colors from bright brand accent: common primary/default/dark buttons use#007fa9, hover#006d91, raised base#006887. Removed the now-redundant teacher-overview-only override. Geometry, white labels, event handlers, disabled behavior and role permissions are unchanged. Added a common#12678a focus ring to controls, native summary, search wrapper, navigation fold, book disclosure and teacher student cards. Search inputs keep a single wrapper focus indicator.

Rendered measurements: enabled white-text primary buttons4.56:1 (previously2.44:1); hover color5.84:1 calculated from CSS, not a browser-hover timing claim. Normal task buttons44px; login50px.141 tests/32 files and TypeScript/Vite build passed. Existing bundle warning remains. No business logic, backend or academic data changed; no paid AI request.

| Browser acceptance | Dimensions / states |
|---|---|
| Preview student home + practice |1366×768,390×844; primary keyboard focus; disabled previous/submit/send; answering2 questions enables submit; cancel confirmation retains both answers; no submission or AI send |
| Authenticated teacher |1366×768 home/classes and empty composer;390×844 composer, discard confirmation and account; editor discarded without saving |
| Preview teacher/admin | Shared overview; subject-create modal1366×768 and390×844; Save focus through keyboard; closed without creating records |
| Preview subject head/parent | Head overview1366×768; parent1366×768/390×844; native disclosure keyboard focus, no AI request |
| Authenticated login |390×844 and1280×720; readable primary/focus; logout/login QA teacher succeeds |

All measured pages had no horizontal overflow. This accepts shared control colors/focus across representative uses, not every screen, all text colors or a complete accessibility audit. Admin/head/parent authenticated workflows were not exercised in this CSS-only pass; representative actual teacher/login and shared preview components were checked. Remaining visual work includes secondary text, non-button clickable cards/tabs/badges, dense tables and unreviewed workflow states.

Private evidence in ignored `data/review/noted-refinements/control-audit`: controls-verification.json, student-primary-focus.jpg, practice-confirm-mobile.jpg, authoring-mobile.jpg, admin-subject-mobile.jpg, parent-mobile.jpg, login-mobile.jpg and desktop counterparts. Latest QA image `sha256:e3a8ef9e41a11b1b7f66d315ee1130785b7d6e6a2660d9d0afb0f0dc01fba260`; frontend `index-DyX5tQME.js`/`index-CcrQViPx.css`. Healthy on5181. Pilot5180 and production untouched by this work; no push/deploy.

### Closed: fresh active-room cards on teacher overview

Reproduced an actual stale-data bug: creating/opening a QA room after initial login did not appear on overview after navigating back; a full reload was required. TeacherOverview now fetches fresh scoped `/overview` alongside decks/deliveries when entering or changing context. It clears old summaries during refresh, ignores late responses after cleanup and reports errors rather than treating cached rooms as current. This refreshes on entry/context change; it does not add continuous polling while remaining on the home screen.

Active-room titles wrap within the card; desktop action keeps its width, mobile places a full-width action below the title. Preview now projects authorized teacher-owned test-room summaries through its overview contract, without participants, questions or answers. It uses the same authorized-plan selection as its teacher test list; non-teacher roles do not receive these new room summaries.

146 frontend tests/33 files and build passed. Regression cases cover fresh summaries/navigation, changed-context races, pending refresh, error handling, preview room lifecycle and loss of teaching assignment. Backend unchanged; prior93 passed/one configuration skip remains the last backend result.

Authenticated QA: long-title WAITING_ROOM and IN_PROGRESS cards checked at1280×720/1366×768 and390×844; no horizontal overflow,44px action, correct room link. Server state changed while away from overview and navigation back showed the current state without reload. Closing the empty QA room removed it from the active group on return. Starting the empty room used the QA API; UI Start correctly stayed disabled with0 participants, so UI start/admission was not accepted by this test. Preview: created a tab-local plan through the UI, opened waiting room, returned to overview and opened the matching room from its new mobile card. Extremely long teacher-person names remain a separate visual case; no real account identity was changed to manufacture a fixture.

Persistent QA artifact: one clearly titled `QA tổng quan` plan in synthetic class6QA50, now COMPLETED,0 participants joined, no result publication or gradebook writes. Receipt `control-audit/overview-room.json`; screenshots `live-waiting-low-desktop.jpg`, `live-waiting-mobile.jpg`, `live-progress-mobile.jpg`, `live-progress-desktop.jpg`, `live-preview-mobile.jpg`. Preview setup is ephemeral tab-local data only.

Latest QA image `sha256:02d6d546aca7336bf5b87f985d8c035465339b4e4b78eba131b96f46abf0226b`, frontend `index-Cf12R81F.js`/`index--6MOwd4J.css`. Healthy5181. All work remains local/uncommitted; no push/deploy. Mid-turn quota snapshot52% used in the5-hour window, no reset credit used. Overall role/screen audit remains unfinished.

### Closed: navigation group-label readability

Measured sidebar group headings at12px/#7890a3 on white (3.32:1) and the navigation caption at9px. Group headings now13px/#526b7b (5.60:1), caption12px using existing muted token (4.62:1), with reduced letter spacing. Link labels, order, permissions and routing are unchanged; collapsed mode still hides group labels.

CSS-only follow-up: build passed; preceding146-test result remains applicable (no logic change). Authenticated teacher1366×768 expanded/collapsed and390×844 drawer visually checked, including class navigation. Preview student and admin390×844 drawers checked; admin Operations disclosure still expands, dense menu stays internally scrollable. No horizontal overflow. This is shared-navigation acceptance with representative roles, not a claim of full authenticated admin/head/parent workflow coverage.

Evidence `nav-before-desktop.jpg`, `nav-after-desktop.jpg`, `nav-collapsed-desktop.jpg`, `nav-student-mobile.jpg`, `nav-admin-mobile.jpg`, `nav-teacher-mobile.jpg`. Latest healthy QA image `sha256:b93fc61eacb1b5f53970ba35614e3af1c9d5263f55503c0ec9d44cde96a28c60`, frontend `index-BTgaLQpa.js`/`index-BhiID0us.css`. Pilot and production unchanged.

### Closed: consistent neutral status badges

The shared Badge accepted `gray` but had no global gray style. Closed school years and lesson sections without a source therefore inherited the green default; the subject catalog had a separate, lower-contrast gray override. Added one shared neutral palette (#526b7b on#f1f5f8) and removed the catalog override. Labels, role checks, workflow states and persistence are unchanged. No other badge palette was altered in this pass.

Browser verification on preview catalog390×844 and closed-year list/detail1366×768 +390×844, using the existing tab-local year-transition demo. Neutral labels remain readable and no horizontal overflow; closed-year detail still exposes its existing read-only information. This accepts the shared CSS and representative preview states, not authenticated year-transition operations. No real year, student enrollment or account was modified. Build passed; preceding146-test suite remains the latest logic verification. Evidence `badge-neutral-catalog-mobile.jpg`, `badge-closed-year-mobile.jpg`, `badge-closed-year-desktop.jpg`.

Latest healthy QA image `sha256:78a867a2748f59163da066298f8f1d154a338177e99221e1b57059b8526beace`; frontend `index-C0l-ctPt.js`/`index-B9_4pByK.css`. No push/deploy. At the latest quota check,68% of the5-hour window was used. Remaining audit includes other badge tones (notably purple difficulty), secondary text, dense tables and unreviewed dialogs/workflow states.

### Closed: hard-difficulty badge; owner requested stopping after this item

Reproduced `.badge.purple` falling back to the default green palette for “Khó” (3.23:1). Added the intended purple style #684296 on#f3edfa (6.52:1). No difficulty classification, academic content, correct answer, workflow or permission logic changed.

Build passed. Preview browser QA used one explicitly titled `QA màu nhãn` question, saved only into ephemeral tab-local state; its deliberately assigned HARD level tests the label, not academic classification. Checked filtered bank card at1366×768 and detail dialog at390×844; no horizontal overflow, text labels retained, green correct-answer marker remains distinct. Evidence `badge-hard-desktop.jpg`, `badge-hard-dialog-mobile.jpg`. This is common CSS acceptance with preview data; authenticated HARD-question creation was not performed. Authenticated existing bank was inspected read-only before this change; no real bank content was edited or published.

Final local QA image `sha256:4372439fc73fc55f347f58d1fd9a5276352e5a82b5e16a2a861537b25e216f78`; frontend `index-DztO-0cf.js`/`index-BOQQci-3.css`. Services healthy on5181. Latest logic suite146 passed/33 files; subsequent changes were CSS only and each build passed. Existing bundle-size warning remains. No push, PR, release or production deployment.

Owner then explicitly asked to finish the current item and stop for discussion. Current item is closed; do not begin additional tasks until owner resumes. Remaining work is preserved in docs59 and the audit coverage above: unreviewed role screens/dialogs/loading/errors, secondary-text contrast and dense tables, extreme teacher-person-name visual case, paid-provider tutoring quality, real older-teacher usability and unsaved support-form recovery policy. Student correct/wrong report remains plan-only. No reset credit/purchase/paid AI call was used. Existing changes remain uncommitted on `fix/local-noted-refinements`.

Owner subsequently requested a manual QA scenario proposal. [67_LOCAL_OWNER_QA_SCENARIOS.md](67_LOCAL_OWNER_QA_SCENARIOS.md) contains13 cases with setup, steps, expected results and a blank result ledger; AI live-provider review is optional and separate. This is documentation only, not a restart of autonomous implementation, execution of those cases or owner acceptance.

### Owner QA adjustment: restore bright cyan primary buttons system-wide

Owner preferred the existing production login color and then explicitly extended the request to primary buttons throughout the application, including “Tiếp tục làm bài”. Restored shared action tokens to brand fill#1cb0f6, hover#0fa5ed and raised base#0797d6. Kept layout, spacing, labels, focus ring, neutral/status badges and semantic secondary/danger buttons. This supersedes the darker primary-button palette accepted earlier in this log; do not report its4.56:1 contrast result for the restored bright palette (previous measurement2.44:1). docs28 records the owner's revised visual preference.

CSS-only change; TypeScript/Vite build passed, existing bundle warning retained. Browser checked real login page and preview practice exit dialog at desktop1536×730 and390×844: measured bright fill/base, no mobile overflow, cancel returns to practice. No login submission, quiz submission, AI request or academic write. Evidence `control-audit/login-cyan-restored.jpg`, `continue-cyan-restored.jpg`, `login-cyan-mobile.jpg`, `continue-cyan-mobile.jpg`.

Current healthy QA image `sha256:55e8c27c9fddc0dfa869aa9351b8646951b1124a5292ada899f3be037e497254`; frontend `index-yNAw1cLy.js`/`index-Dhr3yy8d.css`. Changes local only; no push/deploy. Broader autonomous backlog remains paused; this was a separately requested visual adjustment.
