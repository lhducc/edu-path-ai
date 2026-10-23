# Tích hợp AI vào hệ thống — 22/10/2026

Người dùng yêu cầu nối toàn bộ tính năng AI, gồm nhận xét, sau khi thử tutor local. Không public deploy hoặc tự chạy yêu cầu trả phí để nghiệm thu. Giữ kho nguồn đã duyệt, quyền, khóa trợ lí khi thi, giới hạn ngân sách và bước giáo viên duyệt.

## Quyết định triển khai

- DeepSeek là provider sinh nội dung. Chưa có key Gemini. Với pilot Bài 3–4, tìm kiếm văn bản có giới hạn đúng school/subject/grade/lesson và nguồn PUBLISHED/active là phương án hoạt động không cần embedding. Nếu đã cấu hình Gemini, tiếp tục nhánh vector có kiểm tra model; không trộn vector khác model. Đây là thay đổi so với thiết kế vector bắt buộc trước đây, cần đo chất lượng tìm kiếm khi mở rộng kho.
- Đọc PDF scan và tìm đoạn để trả lời là hai bước riêng. Không tự xuất bản kết quả đọc thử một trang, không giả đã nhập cả sách. Nguồn thiếu phải được chặn rõ trước khi gọi sinh nội dung.
- Tutor dùng policy chung, hội thoại giữ ở server theo người dùng/ngữ cảnh, không nhận lịch sử/đáp án do client tự khai làm sự thật. Giữ tiến trình gợi ý → lời giải có kiểm soát, không khóa phần học theo thứ tự.
- Nhận xét AI là bản nháp từ dữ kiện được quyền xem, không tự lưu thành nhận xét giáo viên hoặc tự công bố. Tạo đề vẫn cần giáo viên kiểm tra, lộ trình vẫn cần duyệt.
- Các luồng prototype vẫn tách biệt với API thật; không dùng câu trả lời giả làm bằng chứng tích hợp provider thành công.

## Nghiệm thu đang thực hiện

Đã nối trợ lí tự học/ôn luyện với API thật, lịch sử theo ngữ cảnh và bước mở lời giải server-side; tạo đề AI trong QuizWorkspace; nhận xét hồ sơ/lượt ôn và gợi ý nhận xét giáo viên. Các API đề xuất lộ trình và tóm tắt phụ huynh hiện có tiếp tục được sử dụng. Không mount chat trong exam.

- Migration 015 lưu hai lượt gần nhất vào context khi gọi model; mỗi hàng hội thoại ở DB thuộc user/school/subject/grade/lesson/conversation/delivery/question. Chính sách lưu trữ/xóa hội thoại dài hạn cần chốt trước production.
- Migration 016 liên kết nhận xét giáo viên với artifact AI nếu có; chỉ artifact của chính giáo viên, đúng học sinh/môn/khối. Giáo viên được chỉnh và chủ động chọn phạm vi hiển thị; không tự công bố.
- Nhận xét chỉ lấy điểm/bằng chứng được quyền xem, cache theo dữ liệu/người dùng/model/đối tượng, không gửi tên/tài khoản học sinh. Tạo đề giữ origin/source IDs khi lưu bộ câu hỏi và tạo bài kiểm tra; nguồn phải còn được xuất bản khi giao bài.
- `scripts/start-ai-review.ps1` dựng môi trường review bình thường rồi opt-in override `deploy/compose.review-ai.yml`; key đọc riêng từ local, không vào image/frontend/docs. Chỉ loopback 5177, app cap $0.05; sổ phí này tách phòng thử 5188. `scripts/review-local.ps1 start` thông thường tắt paid AI trở lại, giữ sổ phí DB.
- Không tự gọi AI thật, không chạy worker đọc PDF, không thêm Gemini, không public deploy hay push Git.

## Giới hạn để nghiệm thu thật

Database review hiện có **0 nguồn PUBLISHED**. Trang SGK đã kiểm tra vẫn ở file local, chưa qua module xuất bản của trường; Bài 3–4 và hai lớp thật chưa nhập đầy đủ. Chưa thể xác nhận end-to-end live AI cho trợ lí/tạo đề/lộ trình có nguồn. API phải báo thiếu nguồn, không dùng kiến thức model hoặc dữ liệu mẫu để lấp chỗ trống. PDF scan vẫn cần bước đọc/kiểm tra riêng; xử lý PDF text hiện có không tự OCR cả sách.

Browser kiểm tra màn tạo đề AI và nút nhận xét giáo viên, không bấm gọi có phí. Kiểm thử provider giả lập gồm nguồn published/archive, hội thoại/mode, ngữ cảnh lớp khác, nhận xét không có bằng chứng, cache. Không suy ra chất lượng model từ test giả lập.

Kết quả: backend suite qua, test riêng cache/quyền artifact qua; 104 FE tests qua; build TypeScript/Vite và Docker qua. Modal tạo đề đã xem ở desktop 1280×720 và mobile 390×844, không tràn ngang; các phản hồi dài/có phí và UI học sinh sau khi AI thật trả lời chưa nghiệm thu. Frontend bundle không chứa key local. Bản local healthy sau migration 015–016, không có cuộc gọi AI trong DB review tại lần kiểm tra. Chưa commit/push.
