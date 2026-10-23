# 58 — Chỉnh môn học lớp, chọn hồ sơ và xuất lại tài khoản

Owner confirmed 23/10/2026: implement locally, synchronize preview/authenticated behavior, **do not deploy**. Branch: `fix/class-setup-and-handover`. Later AI/UI requests are plan-only in [59](59_DEFERRED_AI_AND_UI_REFINEMENTS.md).

## Quyết định và cách dùng

- Môn mới trong danh mục trường không tự gán vào mọi lớp cũ. Admin dùng **Sửa môn học** trong chi tiết lớp, chọn môn, phân công giáo viên đủ chuyên môn và xác nhận. Bỏ môn gỡ phân công tương ứng; danh sách học sinh lớp đang hoạt động không đổi.
- Bảng chọn giáo viên/chủ nhiệm mở từ trái. Chọn học sinh khi chuẩn bị lớp dùng overlay rộng, thẻ hồ sơ, checkbox, tìm kiếm, lọc khóa và trạng thái chọn/đủ điều kiện. Giữ quy tắc điều kiện vào khối/chuyển lớp; không mở lại xếp học sinh tùy ý ở lớp đang hoạt động.
- Bản xem trước in có ba chế độ: sơ đồ lớp, danh sách, cả hai phần. Sơ đồ đặt giáo viên trái/học sinh phải; danh sách đặt giáo viên trước học sinh. PDF có các phần/trang, không có tab tương tác. Khổ A4 ngang, ngắt trang trước danh sách khi in cả hai phần. Avatar dùng fallback, chỉ nhận ảnh cùng nguồn hoặc dữ liệu PNG/JPEG; không thêm upload avatar.
- **Xem / Xuất tài khoản** trong lớp và tab Cấp tài khoản xuất lại danh sách đã cấp, không gọi API reset. Không lưu mật khẩu đọc lại được. Checkbox phiếu demo mặc định tắt; khi chọn mới xuất mật khẩu khởi tạo = tên đăng nhập, kèm ghi chú nếu đã đổi thì dùng mật khẩu cá nhân. Không khẳng định đây là mật khẩu hiện tại. Mật khẩu tạm cấp mới vẫn chỉ hiện một lần.

## API, quyền và lưu trữ

`POST /api/setup/class` thêm trường tùy chọn `subjects: string[]`; client cũ không gửi thì giữ môn hiện tại. Tối đa 40 môn, không lặp, thuộc danh mục trường. Chỉ Admin cùng trường; giữ khóa năm học, kỳ thi mở, revision, năng lực giáo viên và quyền chủ nhiệm.

Lưu nháp chỉ ghi `setup_draft`. Xác nhận cập nhật môn/phân công cùng transaction; audit `CLASS_CURRICULUM_VALUES` ghi trước/sau khi môn thay đổi. Thu hồi phiên học sinh đang thuộc lớp để tải lại phạm vi môn; giữ thu hồi phiên giáo viên khi đổi phân công. Lớp READY cần `staffOnly`; enrollment không ghi lại. Không thêm migration hoặc endpoint trả mật khẩu.

Preview dùng cùng component và quy tắc nháp/xác nhận. Không dùng adapter minh họa thay việc lưu thật.

## Kiểm chứng và giới hạn

- 126 FE tests, frontend/Docker build đạt. Backend `go test ./... -count=1` đạt trên DB kiểm thử riêng; test mới kiểm tra quyền, cross-school, draft không đổi môn đang dùng, xác nhận nguyên tử, refresh phạm vi, giữ enrollment, revision cũ, môn không hợp lệ, sai chuyên môn, năm đóng và audit.
- QA localhost:5181 với lớp tổng hợp 6QA50: thêm môn, xác nhận/mở lại có môn mới, giữ 50 học sinh. Phiếu tài khoản mặc định không có mật khẩu, opt-in demo có ghi chú. Bảng chọn giáo viên và phiếu trên mobile 390×844 đã kiểm tra.
- Bản in phát hiện inline script bị CSP kế thừa chặn. Event handler được đăng ký từ bundle ứng dụng, không nới CSP; sửa cùng nguyên nhân ở bản in phiếu/danh sách dùng chung.
- Chrome QA: chuyển chế độ sơ đồ/danh sách hoạt động sau sửa CSP; danh sách giáo viên trước học sinh. Preview Admin chuyển năm mẫu: thẻ hồ sơ, checkbox, lọc “Đã chọn” giữ đúng hồ sơ, desktop và mobile 390×844. Bảng chọn môn/giáo viên mở từ trái; empty state lớp chưa có hồ sơ đã xem. Không kiểm tra xuất file PDF cuối cùng qua hộp thoại máy in; chưa khẳng định phân trang PDF thực tế đã nghiệm thu.
- Ảnh riêng Git-ignored: `data/review/class-report-desktop.png`, `class-student-picker-desktop.png`, `class-student-picker-mobile.png`, `class-teacher-picker-mobile.png`. Các ảnh hồ sơ dùng dữ liệu tổng hợp/minh họa. Không gọi AI trả phí, reset tài khoản hoặc sửa dữ liệu production.

Không push image, merge, tag hoặc deploy production. QA có dữ liệu tổng hợp, không được chuyển thành dữ liệu production.
