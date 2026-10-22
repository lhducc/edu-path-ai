# Bảng dữ liệu và trợ lí trong bài học — 21/10/2026

## Sắp xếp bảng

ResponsiveTable dùng tiêu đề cột để chọn tăng/giảm, có aria-sort và nút bàn phím. Mobile có chọn cột/chiều vì header chuyển thành nhãn card. Cột thao tác, checkbox và tiêu đề ghép không tự biến thành nút. Mặc định giữ thứ tự dữ liệu ban đầu đến khi người dùng chọn sắp xếp. So sánh tiếng Việt, số tự nhiên, thập phân, tỷ lệ điểm và ngày tháng; không sửa array gốc.

Bảng phân trang phải truyền sortState/onSort từ useTableSort trên toàn bộ kết quả đã lọc trước khi slice. Đã áp dụng cho học sinh, phụ huynh, cấp tài khoản, hồ sơ trong khóa, nhân sự, ngân hàng câu hỏi và bảng quản trị SchoolAdmin. Các bảng đầy đủ khác dùng sort nội bộ ResponsiveTable. Bản xem trước import giữ thứ tự dòng gốc (sortable=false). Bảng dùng HTML table trực tiếp hoặc header ghép tùy biến không được tự nhận là đã có sort; không thêm sort vào thứ tự làm bài/chấm câu. Chưa chuyển sort sang truy vấn server; khi BE phân trang cần sort/filter ở server và whitelist cột.

## Trợ lí trong bài tự học

AssistantChat là phần trình bày dùng chung cho PracticeAssistant và LessonAssistant: mascot, context, lịch sử có contextId/label tại lúc gửi, feed cuộn, composer có Enter/Shift+Enter, khóa gửi lặp/đang chờ, lỗi inline giữ câu hỏi để gửi lại, hiển thị nguồn từ phản hồi. Lesson key theo id để không trộn hội thoại giữa bài; gửi đúng lessonId và message vào /assistant hiện có. Không thay đổi luật hoàn thành bài.

Bài kiểm tra chính thức vẫn không mount AssistantChat; QuizTakingTemplate exam chỉ có động viên tĩnh/trạng thái khóa. Test bảo đảm điều này tiếp tục đạt sau refactor.

Giới hạn: preview trả lời bằng adapter cục bộ; PracticeAssistant hiện cũng dùng phản hồi hướng dẫn cục bộ. Chưa gọi DeepSeek hay chứng minh grounding/RAG. Live LessonAssistant giữ hợp đồng API /assistant, không đổi provider hoặc schema BE. Không đưa ghi chú triển khai lên UI. Khi nối AI thật cần kiểm tra nguồn đã xuất bản, scope bài/môn/khối, phiên thi, quota, timeout và provenance ở server; không dùng lịch sử FE làm căn cứ thành tích.

## Kiểm tra

92/92 test và build đạt ngày21/10/2026. Đã xem trực tiếp bộ lọc/sort nhân sự desktop/mobile; xác minh sort40 hồ sơ trên toàn danh sách trước phân trang; gửi tin AI đúng tên bài ở1366×768,1280×720,390×844. Phạm vi, ảnh và giới hạn kiểm tra chi tiết tại cuối [35_YEAR_WORKSPACE_AND_CLASS_FLOW.md](35_YEAR_WORKSPACE_AND_CLASS_FLOW.md).
