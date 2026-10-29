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

## Phát hành production hoàn tất — 25/10/2026

Owner duyệt riêng merge, phát hành và nhập học liệu sau khi PR/CI và phục hồi backup đạt. PR #5: https://github.com/lhducc/edu-path-ai/pull/5. Release: https://github.com/lhducc/edu-path-ai/releases/tag/v0.3.0.

- Merge/source SHA: `5246213a0486324fb30e17a1707241f0f9882c32`.
- Image đã quét: `ghcr.io/lhducc/edu-path-ai@sha256:180819a3b6d0033564ca9f33e709515bff38adcda0d57551c8ae69810d19b507`.
- Image cũ giữ lại: `ghcr.io/lhducc/edu-path-ai@sha256:81c31487a11e09001c44bf77964e9a86e117debfc07e2ca8110b01594a355a37`.
- PR CI40178190966, main CI40178762406 và production dispatch40178805786 đều success. Deployment: https://github.com/lhducc/edu-path-ai/actions/runs/40178805786.
- Backup ngay trước deploy: `/home/deploy/edupath/backups/edupath-20261025T091042Z-pK1Arg`. DB đã phục hồi thử riêng, uploads kiểm tra checksum đủ8 PDF cũ; giữ backup và biên nhận private. Không cần migration mới.
- Chapter3 rỗng được owner duyệt cập nhật tên đầy đủ qua API admin có audit, giữ ID. Không nới lỏng importer cho xung đột khác.
- Nhập riêng38 trang/62 chunks bằng danh tính có quyền: production hiện17 bài,6 chủ đề,46 nguồn xuất bản/75 chunks;11 bài có học liệu,6 bài chờ PDF (1–2,5–8). Không promote QA DB.
- API admin/head-teacher/student đạt; học sinh bị chặn các API đặc quyền. Browser HTTPS Bài9 và Bài1 chờ được kiểm tra desktop/mobile390: PDF hiển thị, điều hướng đúng, completion/AI thiếu nguồn disabled. Không có báo cáo đã công bố cho tài khoản smoke nên không tuyên bố nghiệm thu báo cáo thật production; regression local/CI đã đạt.
- Đối soát trước/sau: users/classes/enrollments, Bài3–4 và nội dung nguồn cũ không đổi; dữ liệu học tập/lịch sử không bị giảm/reset. Hash khóa runtime và trần USD2 giữ nguyên. Không gọi AI tính phí.

Gói, receipts, snapshots và restore evidence nằm private tại `data/review/curriculum-release`; không tạo thêm file mật khẩu production. Rollback image không hoàn tác học liệu: khi cần dùng receipt để xác định đúng phạm vi và backup DB/uploads, không phục hồi đè dữ liệu khách hàng phát sinh sau release.

Rà toàn bộ UI, native beforeunload, nghiệm thu owner, đánh giá provider thật và phiên bản QR riêng vẫn backlog. Báo cáo hậu phát hành này được cập nhật local sau commit phát hành; không tự chạy lại pipeline chỉ để đẩy ghi chú.
