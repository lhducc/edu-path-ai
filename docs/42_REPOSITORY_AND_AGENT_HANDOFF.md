# Bàn giao repo và context cho agent — 22/10/2026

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
