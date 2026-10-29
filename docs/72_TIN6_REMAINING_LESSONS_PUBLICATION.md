# 72 — Xuất bản học liệu Bài1,2,5,6,7,8 — 25/10/2026

Owner yêu cầu đưa sáu bài vừa bổ sung tại `data/textbooks` lên production. Đây là cập nhật học liệu được duyệt, không phải bản cải thiện giao diện hay QR và không cần deploy image. Ứng dụng vẫn v0.3.0, digest `180819a3b6d0033564ca9f33e709515bff38adcda0d57551c8ae69810d19b507`.

## Phạm vi nguồn

Đã kiểm kê checksum, số trang PDF và đọc trực tiếp toàn bộ25 ảnh trang. Không tự cắt từ sách toàn bộ, không gọi OCR/AI trả phí.

| Bài | Trang in | Số phần học |
|---|---|---|
|1 · Thông tin và dữ liệu|6–8|4|
|2 · Xử lí thông tin|9–12|4|
|5 · Internet|22–25|5|
|6 · Mạng thông tin toàn cầu|27–31|5|
|7 · Tìm kiếm thông tin trên Internet|32–35|4|
|8 · Thư điện tử|36–40|6, gồm trò chơi ô chữ|

Tổng25 PDF một trang,28 phần học,44 đoạn đối chiếu. Giữ mã bài và đơn vị kiến thức nền đã tạo; thêm phần học đúng mục trong sách vào sáu khung trống. Đề/phương án được nhập đầy đủ, gồm lựa chọn A–F/A–E nơi có; bảng lượng mưa đủ4thành phố×12tháng, bảng ghép hai cột, thao tác thực hành và dữ kiện ô chữ. Nguồn phân biệt hình/số liệu/giao diện thời điểm sách với dữ liệu hiện tại; không giả báo thời tiết, trạng thái website hay kết quả tìm kiếm live. Không tự gửi email hoặc tạo tài khoản bên ngoài.

## Triển khai và kiểm chứng

- Gói private `data/review/curriculum-completion/package.json`, scripts/receipts/snapshots cùng thư mục; không sửa package/receipt release cũ. Wrapper giới hạn đúng sáu bài, chặn xung đột checksum/phần học, tái sử dụng importer/API có audit. Không nới quy tắc bảo vệ của importer dùng chung.
- Local5181 nhập đạt và chạy lại không tạo trùng;71 nguồn active. Browser local mở Bài1/Luyện tập/PDF đạt. Không sửa fixture preview công khai hoặc đưa tài liệu thật vào preview.
- Backup mới trước nhập: `/home/deploy/edupath/backups/edupath-20261025T104455Z-UawoYo`. Copy về private, checksum DB/uploads đạt, DB phục hồi thử vào database QA riêng `edupath_curriculum_complete_20261025`, xác nhận46nguồn active trước nhập. Giữ backup và receipts để đối soát; không phục hồi đè dữ liệu khách hàng phát sinh.
- Production nhập qua admin tạo phần và tài khoản cá nhân có quyền edit/review để biên soạn/submit/publish. Không cấp thêm quyền, không cập nhật trực tiếp DB.25nguồn mới xuất bản;46nguồn trước đó giữ nguyên nội dung/trạng thái, gồm revision sửa trang43 ở docs71.
- Đọc bằng học sinh production: đủ17bài có nguồn;44đoạn đúng gói;25PNG nguồn tải thật;API admin/knowledge-workspace trả403. Tất cả28phần mới nằm trong giới hạn6chunks của truy vấn ngữ cảnh theo section. Không gọi AI tính phí, chưa nghiệm thu câu trả lời provider thật.
- Browser HTTPS Bài1/phần học/PDF đạt desktop/mobile390; điều hướng quay về phần học vẫn đúng. Bằng chứng lesson view ở ignored `docs/screenshots/release-20261025/production-lesson1-ready.png`.
- Đối soát trước/sau: tài khoản/classes/profiles/enrollments và Bài3–4 không đổi; lịch sử học tập không giảm/reset; runtime image/keys và trầnUSD2 giữ nguyên. Không chuyển DB QA lên production.

## Trạng thái hiện tại

**Production có đủ17bài với học liệu,71nguồn trang xuất bản active.** Tổng72version gồm1bản trang43 cũ đã archive. Thông tin11ready/6pending ở docs70 là checkpoint trước đợt này. Việc có đủ PDF/phần học không thay cho nghiệm thu mọi câu trả lời AI: rà độ đầy đủ bài tập của các bài9–17 còn là công việc riêng theo docs71, không tuyên bố đợt này đã rà lại toàn bộ phần đó. UI/bảng điểm và QR vẫn theo backlog riêng.
