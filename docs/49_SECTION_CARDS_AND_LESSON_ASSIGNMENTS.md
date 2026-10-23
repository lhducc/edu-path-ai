# Phần học dạng card và kho trang dùng lại — 23/10/2026

Quyết định mới thay các điểm tương ứng trong docs48/AGENTS: nhà trường tạo khung chủ đề → bài → phần. Tổ trưởng dùng chung không gian giáo viên, có quyền biên soạn, duyệt và xuất bản trong môn phụ trách, phân công giáo viên theo bài. Không tạo tài khoản chung. Khung vẫn do admin quản lý.

Mỗi phần là một card mở workspace riêng. PDF tải nhiều file trong một thao tác tại cấp bài; chọn các trang đã tải cho từng phần. Trang có thể được dùng ở nhiều phần, không cắt hay nhân bản PDF. Gắn trang không đồng nghĩa đã đọc/đối chiếu nội dung; học liệu vẫn phải qua duyệt trước khi dùng cho AI/học sinh.

Giữ nguồn và quyền biên soạn toàn môn đã được admin cấp rõ ràng trước đây; phân công mới theo bài không tự cấp quyền sửa các bài khác. Thay đổi nguồn đã xuất bản cần phiên bản nháp mới. Không chạy model trả phí trong việc này.

Học sinh mở từng card phần học, đọc trang sách bên trái và hỏi trợ lí AI bên phải. Có ba gợi ý câu hỏi cố định, chỉ gọi AI khi học sinh bấm gửi. Học bài dùng chế độ tập trung toàn viewport giống các luồng quiz/ôn/thi hiện có; bài thi chính thức vẫn không mount AI chat. Mobile xếp vùng đọc trước, trợ lí phía dưới. Chưa tạo thêm workflow mini quiz/đánh giá lại chỉ vì template đã có biến thể.

## Triển khai và kiểm chứng

- Migration 018 đã áp dụng trên review local 5177; cập nhật runtime DB grants. Build ứng dụng không chạy lại seed, giữ khung, tài khoản và PDF người dùng đã nhập. Không push/deploy công khai, không gọi AI trả phí.
- Toàn bộ Go tests qua. Test mới `TestLessonEditorsAndReusableSourcePages` kiểm tra tổ trưởng phân công, giáo viên không tự cấp quyền/không tải vào bài khác, một trang dùng ở hai phần, số trang không tồn tại, stale revision, không sửa mapping đã xuất bản, clone giữ mapping và thu hồi quyền có hiệu lực.
- FE 106/106 tests qua, TypeScript/Vite và Docker build qua. Có test ba câu gợi ý và khóa câu gợi ý/composer khi chưa có nguồn. Bundle JS vẫn có cảnh báo kích thước >500 kB.
- Browser thật: đã mở ứng dụng trong IAB theo yêu cầu người dùng; đăng nhập admin, xem card Bài 3 và ảnh PDF trang 13 đã tải. Ảnh render 770×1100 bằng Poppler, không OCR/AI. Đã kiểm tra desktop 1366×768, màn thấp 1280×720 và card mobile 390×844 không tràn ngang; focus bàn phím hiện rõ. Ảnh bằng chứng local (Git ignored): `data/review/section-cards-desktop.png`.
- Màn học sinh kiểm tra bằng dữ liệu preview: focus-shell ẩn menu, sách trái/AI phải, ba gợi ý hiện đúng; Esc thoát fullscreen trình duyệt vẫn giữ layout tập trung. Đo mobile 390×844 không tràn ngang, trợ lí xuống dưới. Chưa nghiệm thu toàn bộ luồng học sinh với sách thật đã xuất bản vì nguồn thật hiện còn nháp; không giả xuất bản để tạo ảnh QA.
- Chưa thao tác upload nhiều file hoặc thay đổi phân công trên tài khoản thật qua browser, tránh thay dữ liệu người dùng đang thử. Upload batch dùng các upload đã có: giữ tệp thành công nếu một tệp lỗi, báo tiến độ và retry bỏ qua các tệp đã được xác nhận trong lần mở form đó. Đóng form rồi tải lại là một thao tác mới; không cam kết chống trùng trên nhiều phiên.

## Giới hạn cần nói rõ

Chọn trang chỉ tổ chức tham chiếu nguồn; chưa biến PDF scan thành tri thức để AI hiểu. OCR/vision và bước đối chiếu nội dung vẫn cần triển khai/duyệt riêng trước khi xuất bản. Sửa trang/phần của nguồn đã xuất bản phải tạo bản nháp phiên bản mới rồi duyệt lại. Quyền toàn môn đã cấp trước đây được hiển thị rõ trong hộp phân công, không tự thu hồi khi bỏ phân công một bài.
