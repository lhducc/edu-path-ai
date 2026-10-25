# Bàn giao repo và context cho agent — 22/10/2026

**Release preparation25/10:** [70_CURRICULUM_AND_V030_RELEASE.md](70_CURRICULUM_AND_V030_RELEASE.md). Owner authorized Tin6 PDFs + current changes as v0.3.0, **Cập nhật học tập và đánh giá**. QA5181 has17 lessons/6 chapters,46 published page sources (38 new),11 ready/6 pending. Import rerun/protected-data comparisons pass; FE166/build and full BE suite pass. PR/CI, production import/deploy still pending; never promote QA DB or infer release completion from local results.

**Latest25/10:** [69_SESSION_SUPPORT_DRAFTS_AND_UI_FOLLOWUP.md](69_SESSION_SUPPORT_DRAFTS_AND_UI_FOLLOWUP.md). Owner authorized continued UI work and session-only support-form drafts.163 FE tests/build pass; actual/preview navigation restores drafts; old preview-desktop teacher-report gap closed. Mobile progress layout now checked authenticated/preview, parent preview covered; native unload-dialog QA remains pending. After Windows update/restart, Docker and final QA image were restored and verified. Broader UI audit remains unfinished. Local only; no push/deploy.

**Latest local feature24/10:** [68_STUDENT_EXAM_RESULT_REPORT.md](68_STUDENT_EXAM_RESULT_REPORT.md). Published own-student exam report now shows weighted score plus correct/incorrect/unanswered counts and delivered question order, never answer keys/explanations in student GET/SSE. All backend tests (no skips),150 FE tests/build and authenticated/preview desktop/mobile QA passed. Local5181 only; no push/deploy. Owner resumed autonomous big-update work; wider UI audit remains open, full Tin6 home study awaits PDFs, QR demo remains a later separate release.

**Follow-up checkpoint:** docs65 now also records recoverable progress/report load errors, readable teacher result tables and functional uncontrolled ResponsiveTable sorting.158 FE tests/36 files/build pass; latest image/assets, exact browser coverage and remaining preview-desktop gap are in65. No production changes; use that checkpoint before starting more work.

**Urgent production AI budget adjustment24/10:** [66_PRODUCTION_AI_BUDGET_HOTFIX.md](66_PRODUCTION_AI_BUDGET_HOTFIX.md). Owner approved total USD2 ceiling. DB and private VPS runtime env raised from50000 to2000000 microUSD, spent/history preserved, audit recorded, API restarted on the identical v0.2.0 image after fresh backup. Admin API/health verified and four real student explanation calls settled. No local code deployed or paid agent probe. Older USD0.05 production cap below is superseded; local pilot configuration is unchanged.

**Local notes implementation in progress (24/10):** [65_LOCAL_NOTED_REFINEMENTS.md](65_LOCAL_NOTED_REFINEMENTS.md), branch `fix/local-noted-refinements`. Owner authorized autonomous local fixes/testing only, no push/deploy/reset or paid AI probes. Preview modal, lesson chat continuity, title/spacing/source cards and teacher support grouping are implemented; final QA/backend verification is tracked in65. Production v0.2.0 remains unchanged.

**Safe storage cleanup24/10:** [64_SAFE_PROJECT_AND_STORAGE_CLEANUP.md](64_SAFE_PROJECT_AND_STORAGE_CLEANUP.md). Obsolete local snapshots/cache/image exports and four unused images removed; Docker VHD compacted26.41→8.23GiB after verified cold backups of all nine volumes. C free~43.31GiB, five local containers restored and local/production health200. @playwright/test removed as unused;131 FE tests/build passed. Preserve configs, pilot/QA/financial data, current backups and the latest UI backlog in docs59. No cleanup deployment or VPS data deletion.

**Production v0.2.0 + demo reset complete (24/10):** [63_V020_PRODUCTION_RESET_EXECUTION.md](63_V020_PRODUCTION_RESET_EXECUTION.md). PR4 merged after all CI/security gates; deployed source `d5307adaa9f3fa0283471bc58f17a3501510ddd9`, image digest `81c31487a11e09001c44bf77964e9a86e117debfc07e2ca8110b01594a355a37`. Fresh DB/uploads backup restored/rehearsed before approved reset. Bank/academic demo data and empty6A1 cleared;70 accounts/password state,68 enrollments,6A4/6A7 and Bài3–4/eight published sources retained. Three-role HTTPS/API and production browser checks passed. No paid AI probes or QA data promoted. Older no-release/reset notes below are historical; see63 for backups, retained previous image and actual limits.

**Demo preparation implementation (24/10):** see [62_WORD_IMPORT_AND_DEMO_RESET.md](62_WORD_IMPORT_AND_DEMO_RESET.md). Owner approved clearing the entire bank and deleting only the empty draft 6A1, preserving accounts/passwords, 6A4/6A7 structure and Bài3–4 knowledge. Word importer and quota removal are implemented locally; manual reset SQL defaults to ROLLBACK and is tested in isolated schemas. Production has not been reset or updated. Older docs60 plan-only notes below are historical; release approval, fresh restorable backup and remaining browser verification are still required.

**Local Docker cleanup (23/10):** [61_LOCAL_DOCKER_CLEANUP.md](61_LOCAL_DOCKER_CLEANUP.md). Current QA uses stable image `edupath-app:acceptance` with pilot + acceptance Compose, no temporary image override. Unused images/cache and five stopped containers removed; all nine volumes and active5180/5181 image digests/data preserved. No production reset/deploy. Use docs61 startup command rather than the removed private overrides.

**Latest planning update (23/10):** [60_CUSTOMER_DEMO_PREPARATION_PLAN.md](60_CUSTOMER_DEMO_PREPARATION_PLAN.md). Owner requests planning for a scoped production reset, Word question import with underlined answers/AI difficulty and explanations, grades6–9 with only existing demo classes6A4/6A7, and removal of the 10-turn student AI demo quota. No reset/code change/deployment authorized by this plan-only turn; bank-reset scope remains to be confirmed.

**Latest local work / no deploy (23/10):** [58_CLASS_SETUP_AND_HANDOVER.md](58_CLASS_SETUP_AND_HANDOVER.md), branch `fix/class-setup-and-handover`. Class subjects, left teacher picker, profile-card student picker, class print report and issued-account re-export. New AI/UI feedback is plan-only in [59](59_DEFERRED_AI_AND_UI_REFINEMENTS.md). Owner explicitly requests gathering fixes before a later combined release; do not merge/tag/deploy now. Production v0.1.1 is the last released checkpoint; earlier preparation/live notes below are historical.

**Teacher UI parity patch prepared (23/10):** [57_TEACHER_UI_PARITY.md](57_TEACHER_UI_PARITY.md). Shared teacher classes/overview/bank, account layout, legacy preview-login recovery and customer-facing UAT cleanup. This checkpoint describes a local/PR patch, not a production deployment.

**Production live (23/10):** https://edupath-ai.id.vn/ — source `d1bfcf8d211b881c416e12284dab037976b07591`, migration021, original5180 data restored (68 students/two classes/Bài3–4/eight published sources). HTTPS, three-role API checks and teacher browser checks passed. No paid AI probes. See [56_PRODUCTION_RELEASE_EXECUTION.md](56_PRODUCTION_RELEASE_EXECUTION.md) for immutable digest, successful workflow, backups and operational limits. Deployment is manual; merge alone does not update production. Earlier pending/preparation notes below are historical.

**Production execution authorized (23/10):** [56_PRODUCTION_RELEASE_EXECUTION.md](56_PRODUCTION_RELEASE_EXECUTION.md). Work on chore/production-release; SSH access verified, CI key encrypted and environment main-only configured. Do not infer a live deployment from this preparation checkpoint; consult56 and actual workflow/runtime results. Original5180 is the data source;5181 remains disposable QA data.

**Latest checkpoint / owner paused feature work for deployment planning (23/10):** [54_RELEASE_COMPLETION.md](54_RELEASE_COMPLETION.md). New code is tested on isolated5181; original5180 data/runtime remain separate. Acceptance copy now includes50 synthetic students and must never become production data. Migrations020–021 and final image promotion are pending on original data.119 FE tests/build and full BE tests passed; no real AI eval or public deploy performed. Read54 before interpreting older completion statements below.

**Latest owner-authorized assessment demo setup (23/10):** [53_DEMO_ASSESSMENT_SETUP.md](53_DEMO_ASSESSMENT_SETUP.md). Local5180 now has two real classes, scoped teacher/head/homeroom, two lessons/eight section cards/eight published PDFs and ten READY bank questions with underlined Word answers. DeepSeek explicitly enabled with $0.05 app cap; no generation call sent.68 student logins verified;113 FE tests/builds passed. Owner tests creation/exam; no decks/sessions/answers/scores or public deployment created. Earlier empty/AI-off statements describe initialization, not current data. Preserve both environments and the ledger; do not seed/reset.

**Navigation correction (23/10):** shared approved Admin sidebar for preview/authenticated app, real cohorts separated and staff assignments nested. New KnowledgeWorkspace preserved. 5180 rebuilt, no data/AI changes, 110 FE tests and desktop/mobile verification passed. Full school setup UI/backend parity remains incomplete; see docs52.

**Owner-led fresh setup (23/10):** [52_CLEAN_PILOT_SETUP_AND_RELEASE_DATA.md](52_CLEAN_PILOT_SETUP_AND_RELEASE_DATA.md). New isolated `edupath-pilot-setup` at **http://localhost:5180/** with one bootstrap admin and no sample subjects/classes/users/content; paid AI off. Owner will guide data entry. Preserve old 5177 data. Never run classroom seed on the new source database; use a disposable clone for load tests and later move the approved DB/uploads/image snapshot to production. Snapshot/production promotion not yet performed.

**Pilot data checkpoint (23/10/2026):** [51_PILOT_SCHOOL_SETUP.md](51_PILOT_SCHOOL_SETUP.md), migration 019 adds admin-controlled homeroom assignment, class-year uniqueness, audit and class UI. Owner confirmed 2026–2027, separate admin/teaching accounts, two real classes, teacher homeroom 6A4. Private roster/credentials and setup receipts stay under ignored `data/review/pilot-setup`; do not run classroom seeds over this database. [50](50_PILOT_CURRICULUM_LESSONS_3_4.md) is the manual curriculum guide; no framework was automatically added or source published. Owner-authorized first-login/password exception applies only to these pilot accounts, including the planned public demo; see 51. No public deployment completed.

**Current checkpoint:** [49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md](49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md), migration 018. Cards for sections, lesson source pool with private PDF page previews, multi-file upload UI and reusable page references, scoped lesson author delegation. Owner explicitly restored Subject Head publication authority. Dual teacher/head users share teacher navigation and workspace. Study now uses focused viewport and three explicit AI starter questions. Document 49 records verification; earlier policy in 48 is superseded.

**Latest knowledge checkpoint (23/10/2026):** [48_SUBJECT_KNOWLEDGE_WORKSPACE.md](48_SUBJECT_KNOWLEDGE_WORKSPACE.md), migration 017. Individual scoped author/reviewer permissions, Admin curriculum structure, document-level draft/publication lifecycle and shared glossary are implemented. Local review rebuilt on 5177 with paid AI disabled. No real textbook content was published or extra rights automatically granted. See document 48 for verification and remaining limits; older implicit Subject Head publication rules are superseded.

**Current integration checkpoint:** [47_AI_FEATURE_INTEGRATION.md](47_AI_FEATURE_INTEGRATION.md) supersedes the playground-only status below. Local app 5177 is wired for AI with a separate $0.05 cap, migrations 015–016 applied. No published school knowledge yet, no paid end-to-end acceptance. Do not claim the whole textbook/pilot is ready.

**Latest AI checkpoint:** [46_AI_PILOT_AND_STRUCTURED_SELF_STUDY_PLAN.md](46_AI_PILOT_AND_STRUCTURED_SELF_STUDY_PLAN.md). Three owner-approved DeepSeek vision trials completed on one page; corrected trial 3 excerpt supports an owner-operated local tutor playground at port 5188 (`scripts/ai-playground/README.md`). This is not production RAG or full-book ingestion. Key and source stay in ignored local data. User manually sends paid questions; agent must not send paid test questions without authorization. Two real classes, Lesson 3 assessment/revision and Lesson 4 advance study remain the pilot scope; total AI budget 200,000 VND. No cloud deployment, customer rosters still pending.

**Latest exam change:** [45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md](45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md), migration 014 and teacher-approved late entry supersede the old no-late-entry rule. Student completion/join/progress UI updated. User confirmed right-column order: question map → save feedback → monitoring policy → locked AI, with plain Vietnamese labels. Save feedback distinguishes pending/sending/acknowledged/offline. 59 BE tests at the late-entry checkpoint; 104 FE tests and Docker build passed after feedback changes. Browser review includes actual API interruption/retry and answer restoration after reload, desktop/mobile. Location is not collected. These follow-up changes remain uncommitted/unpushed.

**Hiện trạng mới nhất:** commit đầu `fed039b` đã push lên `origin/main`. Review backend và giao diện đóng gói tại [44_LOCAL_RELEASE_REVIEW.md](44_LOCAL_RELEASE_REVIEW.md), có môi trường riêng cổng 5177 và kiểm chứng browser thật. Các trạng thái chưa push phía dưới là lịch sử trước lần push đó.

**Cập nhật tiếp theo:** người dùng đã cho phép commit và push lần đầu lên repo private `lhducc/edu-path-ai`. Các dòng “chưa stage/commit/push” bên dưới ghi lại thời điểm kết nối và rà soát trước đó. Kiểm tra trạng thái Git/remote hiện tại để xác định kết quả push; quyền này không bao gồm triển khai VPS công khai.

**Cập nhật tiếp theo:** người dùng hoãn push để dọn FE. Xem [43_FRONTEND_UNUSED_CLEANUP.md](43_FRONTEND_UNUSED_CLEANUP.md). Số file dự kiến và mô tả asset bên dưới là snapshot trước cleanup; chưa commit/push.

## Trạng thái Git đã xác minh

- Repo: `https://github.com/lhducc/edu-path-ai`, PRIVATE, chưa có commit/nhánh trên remote tại thời điểm kiểm tra.
- Workspace đã khởi tạo Git, nhánh local `main`, remote `origin` trỏ repo trên. Chưa stage, commit, fetch/merge hoặc push source. Không thay cài đặt GitHub, không tạo credential trong repo.
- Đây là trạng thái tại checkpoint, không phải thuộc tính cố định. Kiểm tra lại trước lần push đầu tiên; không force-push nếu remote đã có thay đổi từ máy khác.

## Những gì nên đưa vào Git

| Nhóm | Chính sách |
|---|---|
| `src/`, migrations, tests, lockfiles | Đưa vào Git. Tests/fixtures phải dùng dữ liệu giả, không lấy hồ sơ học sinh thật. |
| `.github/`, `deploy/`, `scripts/`, Compose, Dockerfile | Đưa vào Git. Chỉ tên biến, placeholder và logic; secret đi qua môi trường vận hành. |
| `.env.example`, `deploy/production.env.example` | Đưa vào Git sau kiểm tra: giá trị mẫu, key AI trống, không credential thật. Không đổi tên env thật thành example để vượt ignore. |
| `AGENTS.md`, `README.md`, `docs/*.md` | Đưa vào Git: quy tắc, nghiệp vụ, kiến trúc, quyết định, hạn chế và hướng dẫn tái tạo. Đây là context dùng chung của dự án. |
| `docs/artwork/`, assets giao diện, license font | Đưa vào Git nếu có quyền sử dụng và không chứa dữ liệu thật. Prompt tạo hình nằm trong docs, không phục vụ từ thư mục `public`. |
| Báo cáo bảo mật 40–41 | Giữ trong repo PRIVATE cùng bản vá và regression tests; bản hiện tại không chứa giá trị secret. Đây là tài liệu nội bộ có mô tả lỗi lịch sử. Đánh giá lại trước khi đổi repo sang public hoặc chia sẻ ngoài nhóm. |

## Chỉ giữ local hoặc trong hệ thống lưu trữ riêng

- `.env`, `.env.classroom-demo`, `*.env` thực tế, token, private key, credential registry/SSH và file cấu hình công cụ có token.
- `data/`: PostgreSQL dump/backup, textbook PDF có bản quyền, uploads, hồ sơ học sinh, điểm, phiếu tài khoản, audit probes, scanner output, log, file test chứa secret. Backup cần cơ chế riêng; Git không thay thế backup database.
- `docs/screenshots/`: tạm loại toàn bộ ảnh QA chưa rà từng ảnh. Một số ảnh có thể là dữ liệu giả nhưng chưa có nghiệm thu quyền riêng tư cho cả bộ. Tham chiếu ảnh trong docs lịch sử vì thế có thể không có file sau clone. Chỉ mở lại từng ảnh đã kiểm tra/ẩn thông tin, bằng thay đổi ignore rõ ràng và duyệt diff.
- `.codex/`, `.agents/`, `AGENTS.local.md`, `docs/local/`: bộ nhớ phiên, ghi chú cá nhân, cấu hình máy, đường dẫn riêng. Nếu cần chia sẻ một skill/quy tắc dự án, rà nội dung rồi chuyển thành tài liệu repo được quản lý rõ ràng; không tự đưa toàn bộ session vào Git.
- `node_modules/`, `dist/`, cache, log và kết quả chạy test: tạo lại từ source/lockfile. Không copy workspace cả thư mục sang repo bằng ZIP.

Ignore chỉ bảo vệ file chưa được track; không xóa file đã commit hoặc secret trong lịch sử. Nếu lỡ commit secret: dừng chia sẻ, thu hồi/rotate ở nơi cấp, kiểm tra lịch sử và phối hợp xử lý; không chỉ xóa file ở commit sau. Private repo vẫn cần kiểm quyền collaborator, 2FA và bảo vệ nhánh/Environment trước vận hành thật.

## Hiện trạng triển khai để agent mới tiếp tục

- React + TypeScript web; Go backend; PostgreSQL/pgvector; Gemini embeddings và DeepSeek generation qua lớp tích hợp backend. Scope demo: một lớp, Tin học 6; kiến trúc có catalog khối/môn rộng hơn.
- Backend authentication và luồng lớp demo thủ công đã triển khai: tạo đề ôn/kiểm tra, tổ chức phiên thi, học sinh làm bài, chấm và công bố. Đọc [37](37_MANUAL_CLASSROOM_BACKEND.md), [38](38_AUTHENTICATION_INTEGRATION.md), source và tests để xác định endpoint/hành vi chính xác.
- `?preview=1` là prototype FE dùng dữ liệu giả, không phải bằng chứng một UI đã tích hợp BE thật. Không mặc định các luồng quản trị FE đều có API tương ứng.
- Các bản sửa bảo mật 12 mục đã triển khai và nghiệm thu local tại [41](41_SECURITY_REMEDIATION.md); [40](40_SECURITY_AUDIT_2026-10-21.md) là snapshot trước sửa. Migration hiện tại đến `013`; runtime DB role tách khỏi migrate/bootstrap. Mốc kiểm chứng: 56 BE, 98 FE, 9 infra tests; không phải kết quả tự động có hiệu lực cho mọi commit sau.
- CI/CD và VPS assets đã chuẩn bị tại [39](39_VPS_INFRASTRUCTURE.md), chưa chạy trên GitHub/VPS thật. Không có push, publish image hay public deployment được thực hiện trong đợt kết nối repo này.
- AI trả phí chưa được nghiệm thu với sách/provider thật. Chưa bật worker hoặc gọi provider để chứng minh chất lượng. Còn cần nội dung có quyền sử dụng, review nguồn, giá/model, hạn mức provider, kiểm tải lớp thật và backup mã hóa ngoài VPS.
- Máy hiện tại dùng FE port 5177, API 8080. Đây là cấu hình máy, không phải port bắt buộc ở mọi clone. Kiểm tra tiến trình đang chạy và `PUBLIC_URL`/proxy trước khi mở server khác; không tự tăng port khi port đang bận.

## Cách đọc tài liệu và giữ context

1. Đọc `AGENTS.md`, checkpoint này, `00_PROJECT_CONTEXT.md`, `01_PRODUCT_REQUIREMENTS.md`, rồi docs liên quan tính năng.
2. Xem `14_OPEN_DECISIONS.md` và các quyết định mới 37–41. Các ghi chú FE-first/BE-pending, test count, PID và trạng thái “chưa code” trong tài liệu cũ là lịch sử của giai đoạn đó. Không dùng để phủ định bản triển khai mới.
3. Đối chiếu source, migrations, tests. Nếu yêu cầu và code xung đột, ghi rõ xung đột, không tự xem phương án brainstorm là quyết định đã chốt.
4. Sau thay đổi, cập nhật tài liệu đúng tính năng và checkpoint nếu trạng thái bàn giao đổi. Chỉ ghi quyết định, việc đã làm, cách kiểm chứng, giới hạn, việc còn lại; không ghi secret, transcript đầy đủ, dữ liệu cá nhân hoặc PID phiên tạm.

Agent mới có thể đọc các file trong clone nhưng không tự kế thừa trí nhớ chat/local của máy cũ. `AGENTS.md` và docs được version cùng code là cách bàn giao có thể kiểm tra được; không đảm bảo mọi công cụ sẽ tự đọc hết, nên vẫn yêu cầu đọc entry point khi bắt đầu.

## Clone trên máy mới

1. Clone repo qua tài khoản GitHub có quyền; mở repo root cho agent và yêu cầu đọc entry point trên.
2. Cài các phiên bản công cụ trong README/CI. Cài dependency từ lockfile, chạy setup để sinh `.env` và secret riêng trên máy mới; không lấy secret từ docs hoặc sao chép env demo lên production.
3. Tạo DB mới, chạy migration/bootstrap theo README. Không bootstrap trên DB đã có users. Dữ liệu lớp demo có thể tạo bằng helper trong `scripts/`; sách/dữ liệu thật chuyển bằng kênh riêng được phép.
4. Chạy các kiểm tra phù hợp trước khi tiếp tục. Nếu cần dữ liệu cũ thì dùng backup được bảo vệ và quy trình restore riêng, không trông chờ Git chứa dữ liệu đó.

## Trước lần push đầu tiên

- Kiểm tra `git status --short --ignored`, `git check-ignore` với env/data/keys; rà danh sách file dự kiến track. Không dùng `git add -f` để vượt bảo vệ.
- Quét secret snapshot và diff được stage; rà thủ công fixtures, tài liệu, asset mới. Scanner không thay thế kiểm ảnh, PII và bản quyền.
- Xác minh remote vẫn đúng, repo còn private và có hay chưa có lịch sử. Chỉ stage/commit/push khi có yêu cầu tiếp theo; kết nối remote không phải đồng ý gửi source.
- Secrets triển khai nằm trong secret store/Environment/VPS, không nằm trong workflow YAML. CI trên nhánh main có thể publish image theo chính sách workflow hiện tại; đọc triggers và giới hạn quyền trước push đầu tiên.

## Kết quả rà soát lần kết nối repo

- 233 file nằm trong danh sách dự kiến quản lý bằng Git sau ignore; chưa file nào được stage/track. 99 ảnh QA hiện hữu được giữ local, không xóa.
- Gitleaks local không phát hiện secret trong snapshot text dự kiến chia sẻ. Đối chiếu riêng giá trị credential đang có trong env local với toàn bộ file dự kiến chia sẻ không tìm thấy trùng giá trị. Không in giá trị/hashes hoặc gửi source lên dịch vụ scan.
- Hai regression tests của snapshot qua: bỏ file local/giữ example và docs; chặn file private đã bị track trước đó. CI đã thêm hai tests này.
- FE build qua sau khi chuyển ba prompt tạo ảnh từ public sang docs; bản build không còn file `.prompt.md`. Chưa kiểm ảnh QA từng tấm, quyền sử dụng từng tài liệu tải lên, cài đặt bảo vệ GitHub hoặc triển khai VPS.
- Không có thay đổi nghiệp vụ, schema, tài khoản, mật khẩu hay lời gọi AI trả phí trong đợt này. Không push hoặc commit.


## Latest AI feature integration — 22/10/2026
See [47_AI_FEATURE_INTEGRATION.md](47_AI_FEATURE_INTEGRATION.md): assistant conversation/context and mode, QuizWorkspace generation, factual feedback/teacher drafts, lexical retrieval without Gemini; migrations 015–016. Local opt-in startup: scripts/start-ai-review.ps1, loopback 5177, cap $0.05 separate from playground. No source has been published in review yet; no paid end-to-end test or public deploy. Preserve existing uncommitted work.
