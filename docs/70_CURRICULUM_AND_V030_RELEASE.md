# 70 — Học liệu Tin học 6 và phát hành v0.3.0

## Phạm vi được duyệt — 25/10/2026

Owner yêu cầu thực hiện kế hoạch học liệu rồi phát hành, gồm PR/CI, backup, triển khai và kiểm tra production. Phạm vi này supersedes các hạn chế local-only của docs65/69 cho đợt hiện tại. Không reset, đổi mật khẩu/quyền, đổi khoá/ngân sách AI hoặc promote dữ liệu QA. Tên phát hành: **Cập nhật học tập và đánh giá**. Tag remote gần nhất v0.2.0; chọn v0.3.0 cho tính năng bổ sung. Rà UI còn lại và demo QR để đợt sau.

## Học liệu

Đã đọc trực tiếp mục lục và toàn bộ38 trang mới; khung có6 chủ đề/17 bài. Giữ ID, đơn vị kiến thức, nguồn và liên kết Bài3–4. Bài1–2,5–8 chỉ dựng khung theo mục lục, chưa tạo nguồn hoặc phần chi tiết thiếu căn cứ. Không cắt phần thiếu từ PDF toàn sách.

| Bài | Trang in | Các phần học |
|---|---|---|
|9 · An toàn thông tin trên Internet|42–46|Tác hại/nguy cơ; quy tắc an toàn; an toàn thông tin; luyện tập; vận dụng|
|10 · Sơ đồ tư duy|48–53|Khái niệm; cách tạo; thực hành phần mềm; luyện tập; vận dụng|
|11 · Định dạng văn bản|54–58|Phần mềm; định dạng/in; thực hành; luyện tập; vận dụng|
|12 · Trình bày thông tin ở dạng bảng|59–63|Trình bày; tạo; chỉnh sửa; thực hành; luyện tập; vận dụng|
|13 · Tìm kiếm và thay thế|64–66|Mục đích; công cụ; luyện tập; vận dụng|
|14 · Thực hành tổng hợp: Hoàn thiện sổ lưu niệm|67–68|Tập hợp; bổ sung; tạo bìa; xem lại|
|15 · Thuật toán|70–73|Thuật toán; mô tả; luyện tập; vận dụng|
|16 · Các cấu trúc điều khiển|74–77|Tuần tự/rẽ nhánh; lặp; luyện tập; vận dụng|
|17 · Chương trình máy tính|78–81|Chương trình; thực hành; luyện tập; vận dụng|

Mỗi PDF riêng có page=1, printedPage là số in thật. Trang47/69 là đầu chủ đề theo mục lục. Có62 đoạn diễn giải thủ công theo đúng phần/trang, không giả lập OCR hoặc gọi AI trả phí. Giữ số liệu/điều kiện quan trọng: ĐTB>8, hai nhánh lãi/lỗ và khác biệt rẽ nhánh/lặp ở Hình6.12. Hình/bảng gốc xem bằng PDF, không bịa hình học chưa đọc được.

Gói private `data/review/curriculum-release/package.json` chứa catalog, checksum và nội dung. Không Git/image PDF, chữ sách, credential hoặc receipt thật. `scripts/import-curriculum.py` mặc định validate/read, `--apply` mới ghi qua API có audit. Admin tạo khung; cá nhân có sẵn quyền edit/review biên soạn/duyệt. Không tự cấp quyền. Đối soát tiêu đề, thứ tự, checksum, nội dung và dừng khi xung đột; không ghi đè nguồn/khung đã sửa. Bài3–4 được bảo vệ cứng; mỗi target có receipt riêng. Không cần migration mới.

## Hành vi và kiểm chứng local

API vốn trả bài chưa có nguồn; server vốn chặn hoàn thành/truy xuất AI nếu chưa xuất bản. Thêm regression cho ranh giới đó. Empty state học bài thống nhất “Đang chuẩn bị nội dung”; có đường về chương trình, hoàn thành/AI disabled. Preview có17 nhãn/6 chủ đề, dùng chung component và chặn completion/AI thiếu nguồn. Giữ dữ liệu minh hoạ hiện hữu; không đưa học liệu thật vào adapter. Demo data toàn diện thuộc đợt QR riêng.

-166 FE tests/37 files và build đạt; warning bundle size có sẵn. Test mới kiểm tra17 bài và các thao tác bị chặn.
- Full backend suite local đạt, gồm runtime-role và pending-lesson regression; không skip. Không gọi provider thật.
-4 importer tests: checksum, nguồn/phần thiếu/trùng, bảo vệ Bài3–4, path vượt thư mục, xung đột và remote HTTP.
- QA5181 nhập38 PDF/62 chunks mới: tổng46 nguồn/75 chunks,17 bài,11 ready/6 pending. Chạy lại không tạo trùng. Toàn bộ users, Bài3–4, nguồn cũ, số progress và ai_calls giữ nguyên qua đối soát.
- Student đọc đủ17 bài;6 bài chờ có0 nguồn và complete409; ảnh nguồn mới trả PNG thật. Browser authenticated Bài9/PDF desktop/mobile390 đạt; bài1 chờ desktop và mobile AX/DOM disabled. Preview17 bài/6 chủ đề và bài17 chờ desktop/mobile390 đạt. Dùng screenshot fullPage cho mobile vì screenshot viewport IAB thu nhỏ sai tỉ lệ.

Receipt/backup/ảnh thật giữ private; ảnh preview không có dữ liệu thật ở ignored `docs/screenshots/release-20261025`. QA agent không thay nghiệm thu owner. Native beforeunload dialog và rà toàn bộ màn UI vẫn backlog.

## Cổng phát hành còn lại

Rà source snapshot/secrets, PR và toàn bộ CI; scan đúng image trước private GHCR, ghi SHA/digest thật. Backup production DB/uploads mới, xác minh restore, giữ image cũ. Deploy rồi nhập riêng gói qua account đúng quyền, đối soát dữ liệu bảo vệ và kiểm tra HTTPS/admin/teacher/student/bài có nguồn/bài chờ. Giữ trần USD2 và khoá AI hiện tại.

Checkpoint: **chưa push/deploy/nhập production**. Auto-review từ chối tạo thêm file mật khẩu production; không tạo file đó. Chỉ dùng phương án không lưu thêm credential trong quyền owner đã cho phép; nếu còn bị chặn phải báo blocker, không vượt qua bằng cách gián tiếp.
