# Không gian năm học và thiết lập lớp — 21/10/2026

## Quyết định người dùng

Cài đặt trường chứa thông tin trường, phạm vi khối và mẫu lớp dùng xuyên năm. Có tạo dãy mẫu A1–A9 theo các khối đã cấu hình; không tự đổi các lớp đã sinh. Mẫu không lưu mapping lớp nguồn mới: mapping chọn khi chuẩn bị từng năm.

Năm học là danh sách card → workspace theo năm → số liệu vận hành, so sánh năm trước, báo cáo tổng kết. Vòng đời PLANNING → ACTIVE → CLOSED; mở năm mới sau khi năm đang hoạt động đã tổng kết. Chuẩn bị có thể song song; lớp được sinh từ lựa chọn/mapping đã xem trước. Mở năm không tự lên lớp hoặc cấp lại tài khoản.

Lớp học chỉ vận hành các năm đã mở/lịch sử, thêm lớp phát sinh trực tiếp bằng tên và khối, không bắt tạo/sửa mẫu và không điều hướng sang năm học để thêm lớp. Bỏ nút cấu hình mẫu khỏi toolbar lớp.

Sơ đồ lớp giữ nguyên khi chọn người: Side Sheet trái cho học sinh có checkbox, phải cho giáo viên có hồ sơ theo môn. Không mở một modal chọn người khác; Escape/đóng chỉ đóng sheet, giữ bản nháp chưa lưu. Hủy/đóng lớp khi có thay đổi vẫn cần xác nhận. Hai heading giáo viên và card căn cùng mốc; môn chưa có người có card dấu +.

Màn có breadcrumb không lặp heading tên feature. Giữ H1 sr-only, nút ở toolbar; giữ lời chào và tên đối tượng cần để phân biệt năm/lớp.

## Ranh giới FE/BE và AI

Đợt này FE-first. Báo cáo demo được soạn từ số liệu adapter, không gọi mô hình ngoài, không giả có kết quả học tập thiếu scope năm. Các con số đến từ lớp/enrollment/phân công/kết quả đã công bố đúng năm; thiếu dữ liệu hiển thị chưa có, không suy diễn thành tích. Người dùng sửa và duyệt bản nháp trước tổng kết. So sánh là hiệu tuyệt đối với năm nguồn, không chia phần trăm khi mẫu số bằng0. Không gửi danh sách học sinh hoặc dữ liệu gia đình ra AI.

BE sau: snapshot tổng kết, quyền Admin/trường, revision/idempotency và audit; chặn mở song song năm hoạt động, chặn đóng khi phiên thi đang chạy, đóng năm khóa mọi mutation theo năm. Mapping lớp nguồn cần transaction/validation theo năm và khối. AI Context Engine lấy structured metrics theo năm + năm trước, provider abstraction, schema/provenance, người dùng duyệt; không dùng RAG cho phép đếm số liệu. Kiểm tra độ bao phủ dữ liệu trước kết luận, không suy diễn từ dữ liệu còn thiếu. Cần lưu báo cáo, lịch sử chỉnh sửa và phiên bản nguồn khi nối BE; không coi lệnh /setup/* là API Go đã có.
## Kiểm tra FE hoàn tất — 21/10/2026

- `npm test`: 92/92 kiểm tra,18 file; `npm run build`: đạt. Build còn cảnh báo bundle lớn, không phải lỗi biên dịch. Không cài dependency mới.
- Browser tại port5177: desktop1366×768, màn thấp1280×720 và mobile390×844 cho các form/khung chính đã thay đổi. Nhân sự: tạo với liên hệ rồi mở lại hồ sơ; bộ lọc kết hợp, sort tăng/giảm, chọn cột trên mobile. Học sinh40 hồ sơ: sort giảm trước phân trang cho kết quả40,39,38 ở đầu trang.
- Tạo dãy A1–A9 cho các khối: không nhân đôi mẫu đã có; không đổi lớp hiện tại. Foundation đã gom theo hàng khối, không còn kéo dài bốn panel.
- Luồng năm học: soạn/lưu/duyệt báo cáo → xác nhận đóng → tạo năm mới với mapping7A1←6A1 → mở năm → danh sách lớp. Năm đã đóng chỉ xem; không có nút cấu hình mẫu trong lớp.
- Sơ đồ lớp: thẻ GVCN/GVBM đo tại1280×720 cùng502×120px, heading cùng mốc; chọn hai học sinh trong sheet trái, chọn chủ nhiệm/Tin học trong sheet phải, xác nhận được khi thiếu các môn khác. Nút X/Escape trong sheet giữ cửa sổ lớp và bản nháp. Sheet cuộn nội dung và giữ footer ở cuối; mobile kiểm tra khung giáo viên. Card lớp một/nhiều lớp cũng đã đo cùng kích cỡ trong cùng viewport.
- AI tự học: xem và gửi tin ở desktop/màn thấp/mobile; feed cuộn riêng, composer không bị cắt, giữ tên bài/context; exam vẫn không có chat tương tác.
- Chưa kiểm tra mọi màn/table của toàn hệ thống bằng tay, chưa kiểm tra200% zoom hoặc trình đọc màn hình thật. Các bảng có header đặc biệt/HTML table riêng không được ngầm coi là đã có sắp xếp.
- Đây là phạm vi FE với adapter cục bộ. Chưa triển khai BE thật, lưu bền, quyền server/audit mới hoặc gọi DeepSeek. Báo cáo là bản nháp theo số liệu, cần người dùng duyệt; không chứng minh chất lượng AI.

Ảnh đại diện trong `docs/screenshots/`: `school-foundation-compact.jpg`, `school-year-workspace.jpg`, `class-diagram-aligned.jpg`, `class-students-sheet.jpg`, `class-teacher-sheet.jpg`, `class-teacher-sheet-mobile.jpg`, `staff-contact-desktop.jpg`, `staff-contact-saved.jpg`, `staff-contact-mobile.jpg`, `staff-filters-sort-desktop.jpg`, `staff-filters-sort-mobile.jpg`, `lesson-ai-chat-desktop.jpg`, `lesson-ai-chat-mobile.jpg`.

## Sửa highlight sidebar — 21/10/2026

Các nút điều hướng dùng width100% thống nhất, gồm nhóm Vận hành trong details; vùng hover/active không co theo chữ. Build FE đạt. Đợt sửa này chưa kiểm tra lại bằng trình duyệt: công cụ không có browser khả dụng, tab cũ mất kết nối; yêu cầu mở preview qua Codex đang queued. Cần kiểm tra mở rộng/thu gọn sidebar và menu mobile khi trình duyệt kết nối lại.
