# Lớp học và phạm vi chuyên môn — hiệu chỉnh 16/10/2026

**Hiệu chỉnh chương trình19/10, chưa triển khai:** người dùng yêu cầu đủ môn, không chọn từng môn cho lớp. Thiết kế tiếp theo hướng chương trình trường theo khối/năm và lớp kế thừa, môn chưa có nội dung vẫn hiện; không lấy mọi môn trong DB làm quyền học tập. Phần checkbox chương trình từng lớp dưới đây là hiện trạng cũ. Xem [25_SCHOOL_SETUP_DISCOVERY.md](25_SCHOOL_SETUP_DISCOVERY.md) về setup năm học, phân công và điểm cần chốt.

**Hiệu chỉnh nghiệp vụ19/10/2026 (chưa triển khai):** tài khoản tổ trưởng tách khỏi tài khoản giáo viên của cùng người; phạm vi có thể là môn toàn khối6–9 hoặc các khối được cấp. Các câu “phạm vi môn toàn trường” và “chỉ môn” bên dưới mô tả hiện trạng16/10, được thay thế trong thiết kế tiếp theo. Kho tri thức vào thẳng môn được phân công, tổ chức tiếp theo khối. Xem yêu cầu/chênh lệch và việc cần review trước migration tại [23_FRONTEND_DISCOVERY_PLAN.md](23_FRONTEND_DISCOVERY_PLAN.md). Mọi tài khoản vẫn phải gắn người phụ trách để audit.

Người dùng nhắc lại: EduPath là hệ thống trường học hoàn chỉnh. Khối 6/Tin học chỉ là cấu hình demo. Hiệu chỉnh này thay thế việc chọn môn riêng khi nhập học/chuyển lớp trong tài liệu 19.

- Học sinh nhập học vào lớp/năm học; không chọn môn. Các môn được học lấy từ cấu hình chương trình của lớp do Admin quản lý. Một lớp có thể chưa cấu hình môn và vẫn nhận học sinh; UI phải nói rõ chưa có chương trình, không tự mở Tin học.
- Chuyển lớp lấy chương trình của lớp đích, không mang các môn của lớp cũ sang. Giữ hồ sơ và điểm lịch sử; chặn chuyển khi có phòng thi chưa kết thúc.
- Giáo viên có phạm vi môn/lớp giảng dạy. Tổ trưởng có phạm vi môn toàn trường, không gắn lớp học. Admin/phụ huynh là vai trò trường, không cần lớp hoặc môn giả để tồn tại.
- Tổ trưởng vào thẳng quản trị tri thức/chương trình môn được phân công. Một môn thì hiển thị tên cố định; nhiều môn thì chỉ chuyển giữa các môn được giao. Không có trang khám phá môn học của học sinh hoặc số bài học đã hoàn thành trong UI tổ trưởng. Khối vẫn là bộ lọc chương trình/học liệu của môn.
- Student course authorization được suy ra từ enrollment hiện tại và chương trình lớp. Thay đổi chương trình lớp có audit và thu hồi phiên liên quan; không sửa lịch sử học vụ. Các assignment legacy không có enrollment được đọc tương thích, không được dùng để mở thêm môn cho học sinh mới.
- Không tự bật tất cả môn toàn trường cho lớp; không suy ra chương trình từ tài liệu đã upload hoặc từ phân công tổ trưởng. Admin cấu hình các môn thực sự được tổ chức ở lớp. Chương trình chưa có học liệu vẫn là môn hợp lệ nhưng hiển thị trạng thái chưa có nội dung.

Migration 010 chuyển các vai trò trường/tổ trưởng hiện có sang scope phù hợp, giữ mã môn lịch sử và học vụ. Chỉ suy ra chương trình legacy từ phân công học sinh/giáo viên hoặc đề kiểm tra hiện có; tài khoản Admin/Parent/Head không được coi là bằng chứng lớp đang học một môn. Không thêm môn/nội dung demo giả.

## Vận hành và kiểm soát

- Admin mở **Lớp học → Chương trình môn học** để cấu hình môn. Cần gỡ phân công giảng dạy của môn trước khi bỏ môn đó khỏi lớp; cần kết thúc phòng WAITING_ROOM/IN_PROGRESS trước khi thay đổi chương trình. Lưu có audit trước/sau và thu hồi JWT liên quan.
- API `PUT /api/admin/classes/{id}/subjects` nhận `{subjects:[...]}`. `POST /api/admin/intake` và `POST /api/admin/students/{id}/transfer` không còn trường `subject`; payload cũ được từ chối thay vì bỏ qua âm thầm.
- Phân công tổ trưởng chỉ nhận user/subject, không class. Form tạo nhân sự có lớp+môn đối với giáo viên, chỉ môn đối với tổ trưởng, không scope học vụ đối với Admin. Phụ huynh cấp qua luồng xác minh riêng.
- `effective_assignments` là projection quyền: enrollment hiện tại × chương trình lớp cho học sinh, phân công giảng dạy hợp lệ cho giáo viên, subject_heads cho tổ trưởng, school_roles cho Admin/Parent. Các truy vấn quyền dùng projection thống nhất. Student role không có môn vẫn có thể đăng nhập nhưng không được coi là đã đăng ký "môn rỗng".
- Không tự chọn mã TIN6 trong API khi thiếu context; chọn môn có phân công trước, rồi danh mục trường nếu cần metadata. Lớp chưa có chương trình hiển thị thông báo chờ nhà trường cấu hình. Các endpoint học tập vẫn kiểm tra quyền độc lập với context.
- Mã môn cũ TIN6 được giữ để bảo toàn liên kết học vụ; nhãn bootstrap gốc "Tin học 6" đổi thành "Tin học". Tiêu đề SGK Tin học 6 và metadata khối của nguồn không đổi. Các nhãn khác do trường tự quản lý.

Những chính sách chưa chốt trong tài liệu 14/19 vẫn mở. Đây là sửa mô hình tổ chức và quyền, không tự mở rộng sang tự lên lớp, học tự chọn theo từng học sinh hoặc công thức điểm tổng kết.
