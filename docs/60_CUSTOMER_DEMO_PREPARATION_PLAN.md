# 60 — Kế hoạch chuẩn bị lại demo theo phản hồi khách hàng

**Execution update 24/10/2026:** owner has authorized implementing this plan. The owner explicitly chose to clear the entire question bank, including the original ten questions, and delete the empty draft 6A1. Keep exactly the two existing demo classes 6A4/6A7. Local implementation/verification is recorded in [62](62_WORD_IMPORT_AND_DEMO_RESET.md). Production release/reset still requires the concrete release review, fresh backup and restore check below. No automatic reset on deploy.

Original planning direction (23/10): plan only; superseded for local implementation by the execution approval above.

## 1. Nền tổ chức đã chốt

- Có đủ khối 6, 7, 8, 9.
- Môn demo: Tin học. Nội dung chuẩn bị sẵn vẫn là Bài 3 và Bài 4 Tin học 6; không tự tạo nội dung cho khối 7–9.
- Chỉ dùng hai lớp demo hiện có 6A4 và 6A7; **không khởi tạo lớp mới**, không sinh hàng loạt lớp cho khối 7–9.
- Giữ tài khoản, mật khẩu hiện tại, hồ sơ/xếp lớp và phân công đã chốt. Cô Thùy dạy Tin học hai lớp và chủ nhiệm 6A4.
- Khi triển khai cần đọc danh mục hiện tại trước, bổ sung khối còn thiếu theo cách chạy lại không sinh trùng. Nếu có lớp thử khác tồn tại, liệt kê riêng để owner chốt; không suy diễn yêu cầu “không tạo lớp mới” thành quyền xóa lớp đang có.

## 2. Reset dữ liệu phát sinh trên production — cần chốt phạm vi cuối

Owner yêu cầu trao đổi trước khi xóa. Phạm vi đề xuất, **chưa phải lệnh thực thi**:

- Giữ nền tổ chức, tài khoản/mật khẩu/phân quyền, hồ sơ và enrollment, chương trình/học liệu/PDF Bài 3–4.
- Xóa dữ liệu dùng thử đã xác nhận: đề/bộ câu hỏi thử, phòng thi/mã tham gia, bài làm/đáp án/điểm/thống kê, hội thoại và tiến độ ôn thử, lộ trình/nhận xét/phân tích AI thử; xử lý các bản ghi phụ thuộc trong cùng kế hoạch.
- Không xóa sổ chi phí AI, khoản dự phòng chưa đối soát, audit quản trị hoặc cấu hình runtime. Reset dữ liệu học tập không reset ngân sách và không mở lại hạn mức đã chi.
- Đã chốt: xóa toàn bộ ngân hàng, gồm 10 câu Bài 3 gốc; xóa lớp nháp 6A1 trống. Không xóa enrollment hoặc phân công của 6A4/6A7. Kiểm tra lại trạng thái 6A1 ngay trước reset; nếu đã có học sinh/lịch sử/phân công thì dừng và trao đổi lại.
- Trước thực thi: kiểm kê chỉ đọc kèm số lượng/phạm vi, backup DB + uploads có kiểm tra khôi phục, owner xác nhận danh sách xóa, tạm dừng ghi khi reset và kiểm tra tài khoản/Bài 3–4/các liên kết sau reset. Không reseed hoặc bootstrap đè lên DB.

## 3. Nhập câu hỏi Word + AI bổ sung thông tin

- Tham khảo file thật trong `E:\EduPath\data\quiz`; kiểm tra định dạng và cấu trúc trước khi chọn cách đọc. Công cụ local đã dùng để nhập dữ liệu không đồng nghĩa giao diện production đã hỗ trợ upload Word.
- Luồng dự kiến: tải file → tách câu/phương án/đáp án gạch chân → xem trước lỗi → AI đề xuất mức độ và giải thích → giáo viên sửa/xác nhận → lưu bản nháp theo API/phân quyền hiện có.
- Dấu gạch chân của phương án trong tài liệu là căn cứ đáp án, không suy ra từ dấu gạch chân bất kỳ trong thân câu hỏi. Thiếu/nhiều đáp án, định dạng không rõ hoặc câu phụ thuộc ảnh phải báo để giáo viên xử lý; không âm thầm đoán hoặc làm mất dữ kiện.
- Phạm vi owner cho phép mới: giải thích cho câu nhập Word được dùng suy luận chuyên môn của model, không bắt buộc trích SGK. Không tự gán suy luận đó cho sách; không áp thay đổi này thành việc mở phạm vi toàn bộ AI ôn bài/RAG.
- AI đề xuất độ khó/giải thích, không tự sửa đáp án gạch chân hoặc tự duyệt/xuất bản. Giữ câu/phương án từ tài liệu; mọi sửa đáp án do giáo viên kiểm tra/xác nhận.
- Chọn môn/khối/bài/phạm vi sử dụng rõ ràng; ánh xạ đơn vị kiến thức khi có đủ dữ kiện. Không tự nhận đã có ánh xạ chỉ từ tên file.
- Giữ abstraction provider, quyền cá nhân, ngân sách hiện có; UI rõ thao tác nào gọi AI, không gọi tự động ngay lúc chọn file hoặc tự retry trả phí. Cách kích hoạt một bước đọc file + AI có thể gộp thành nút rõ nghĩa sau khi xem trước.
- Kiểm tra trên QA với file mẫu: nhận đúng dấu gạch chân, đủ câu/phương án, lỗi dễ hiểu, AI lỗi vẫn giữ nội dung đã đọc, giáo viên sửa/lưu được, preview và authenticated nhất quán. Đánh giá đầu ra thật sau khi được phép gọi model; chưa phát hành production.

## 4. Bỏ giới hạn 10 lượt AI ôn tập — đã chốt yêu cầu

- Owner báo khách gặp thông báo hết 10 lượt demo trong ôn tập và yêu cầu bỏ giới hạn này.
- Đã xác định code đang chặn ở `internal/app/ai_requests.go` và hai tầng trong `internal/app/ai.go`, trả lỗi `AI_QUOTA`. Phạm vi sửa cần bao phủ toàn bộ đường gọi trợ lý/ôn tập liên quan; không chỉ bỏ thông báo hoặc reset bộ đếm.
- Tách giới hạn số lượt demo khỏi ngân sách AI. Bỏ trần 10 lượt không thay trần chi phí, không xóa ledger, không nới phân quyền, không mở AI trong bài thi chính thức và không bỏ chặn yêu cầu đang xử lý.
- Rà test/cấu hình/thông báo tương ứng và các tác vụ dùng chung (`LEARNING_EXPLANATION`, `LEARNING_FEEDBACK`) để không còn chặn ẩn hoặc vô tình đổi phạm vi AI của giáo viên.
- Nghiệm thu: học sinh đã có hơn 10 lượt vẫn gửi được khi còn ngân sách và đủ quyền; ngân sách hết vẫn báo đúng lý do; bài thi chính thức vẫn khóa AI. Test bằng provider giả trước, không gọi hơn 10 lượt trả phí chỉ để chứng minh bỏ quota.

## 5. Trình tự đề xuất và phát hành

Chốt phạm vi reset → làm tính năng Word/bỏ quota/nền tổ chức trên QA → kiểm thử cùng các bản vá đang có ở docs58 → owner duyệt bản phát hành và lần reset cụ thể → backup → cập nhật production và kiểm tra sau triển khai. Tách reset dữ liệu khỏi deploy để không tự chạy lại xóa dữ liệu mỗi lần CI/CD.

Các góp ý AI/UI còn lại ở [59](59_DEFERRED_AI_AND_UI_REFINEMENTS.md) tiếp tục là backlog, không tự thêm vào phạm vi triển khai lần này.
