# Task-first UI — 17/10/2026

Người dùng duyệt cả tám nhận xét UX: giảm banner/slogan, điều hướng nhóm không giãn đều, gom điểm vào trùng, scope theo actor, trang chủ ưu tiên việc thật, bảng/modal đúng mục đích, chữ dễ hiểu và artwork hỗ trợ nội dung. Đợt này thay cách trình bày frontend, không thay nghiệp vụ, API, schema hoặc quyền backend.

- Học sinh thấy lộ trình đã giao chưa hoàn tất hoặc bài học có nội dung làm hành động tiếp theo; không coi đề xuất AI chưa duyệt là việc được giao. Mobile có lối vào Lộ trình trực tiếp.
- Giáo viên xem phòng thi/đề nháp/công việc hỗ trợ từ dữ liệu hiện có. Tổ trưởng xem trạng thái nguồn từ API knowledge có quyền; không suy đoán số nguồn chờ duyệt từ published_count.
- Admin có khu vực Học sinh với nhập học/khóa và phụ huynh; quản lý tài khoản vẫn giữ nguyên scope, không xóa luồng cấp nhân sự hoặc liên kết.
- Parent lấy con liên kết làm trung tâm. Môn lựa chọn lấy từ kết quả sổ điểm đã công bố và context đang xem; không biến danh mục toàn trường thành môn của con. Lớp/năm hiện tại lấy từ enrollment thật. Bộ lọc năm học chỉ ở sổ liên lạc có API hỗ trợ, không giả rằng profile hiện tại đã lọc theo năm.
- Soạn đề/review nguồn dài chuyển sang vùng làm việc trong trang; form ngắn dùng dialog. Duyệt/xuất bản và các kiểm tra server giữ nguyên. Lưu trữ là thao tác phụ cần xác nhận.
- Bảng quản lý có cách đọc dạng từng bản ghi trên mobile; học tập và bài thi giữ bố cục chuyên biệt. Không ép mọi nội dung vừa một viewport hoặc che bớt chức năng.
- Giữ artwork gốc tại login, giảm lặp tại màn học tập; không thêm nhân vật/dữ liệu mới để lấp khoảng trắng. Nội dung giải thích công thức vẫn truy cập được trong phần mở rộng.

Các chính sách học vụ trong docs/14 và 19 vẫn mở. Không tự quyết định điểm tổng kết, promotion, mastery threshold hoặc quyền lịch sử mới.

## Kiểm chứng local — 17/10/2026

- 26 FE tests passed; TypeScript/Vite và Docker build passed. API/DB/worker healthy, image cuối đã áp dụng local. HTTP smoke passed health, Admin login/overview, HttpOnly JWT, billing validation, bảo vệ file riêng và logout.
- Browser preview: Student desktop và 390×844, hành động lộ trình và bottom nav; Admin bảng lớp mobile đủ nhãn/cách nút, registry giữ cả cấp mới và liên kết phụ huynh, modal cấp mới; nhóm Vận hành mở được khi sidebar thu gọn. Teacher tạo đề là trang soạn riêng, đóng trở lại danh sách. Head chương trình tách nguồn, upload dialog, review trang và archive confirm có thể hủy. Parent hiển thị con liên kết/kết quả/lời nhắn, công thức có thể mở xem.
- QA phát hiện và sửa nhãn bảng thiếu do JSX Fragment, khoảng cách hai nút mobile, tiêu đề modal bị lặp và mô tả chương trình còn nhầm quy trình upload. Không gửi form cấp tài khoản, tải sách, lưu trữ nguồn hoặc gọi AI live trong browser QA.
- Ảnh dữ liệu minh họa: `screenshots/task-first-student.jpg`, `task-first-mobile.jpg`, `task-first-class-mobile.jpg`, `task-first-parent.jpg`. Viewport override đã reset, tab Student preview giữ để xem.

Chưa kiểm tra trên điện thoại thật hoặc luồng API phụ huynh nhiều con với dữ liệu thực. Môn của FamilyContext hiện lấy từ kết quả đã công bố/context, không phải danh mục đầy đủ môn theo enrollment. Chưa có autosave draft chung hoặc artwork biến thể mới. Đây là nghiệm thu đợt trình bày FE, không phải nghiệm thu toàn bộ sản phẩm.
