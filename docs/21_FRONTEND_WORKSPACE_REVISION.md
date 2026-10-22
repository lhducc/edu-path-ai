# Frontend workspace — 17/10/2026

## Hiệu chỉnh tiếp theo — font, navigation và artwork mềm 2D

Người dùng yêu cầu preview giống khung production, font/button giống Học Lực, sidebar nhóm có mô tả và artwork 2D mềm như hình tham khảo. Đã quan sát trực tiếp computed style button tham khảo: Nunito 900, cyan rgb(28,176,246), radius 13px, shadow dưới 4px rgb(7,151,214). Áp dụng hệ typography/color/button tương ứng, điều chỉnh kích thước theo màn quản lý; font Nunito 400/600/700/800/900 lưu local tại `src/fe/public/fonts/`, kèm OFL-Nunito.txt. Không phụ thuộc CDN font khi chạy.

- Dải preview vàng được bỏ. Bộ đổi role chuyển vào disclosure mặc định đóng trên topbar; mobile chỉ có icon. Cảnh báo dữ liệu minh họa nằm trong menu; đổi role đóng menu, Escape/blur đóng menu. Luồng thật không có công cụ giả lập vai trò; quyền backend giữ nguyên.
- `navigation.ts` nhóm mục theo từng actor, có tiêu đề và mô tả ngắn. Student có Không gian của bạn / Học & luyện tập / Hành trình của em; các role khác có nhóm công việc riêng. Sidebar chia khoảng trống giữa nhóm, giữ cuộn khi màn hình thấp hoặc nhiều mục; không kéo giãn tùy tiện từng hàng.
- Artwork cuối đang dùng: `src/fe/public/assets/edupath-robot-soft-2d.png`, prompt ở `docs/artwork/edupath-robot-soft-2d.prompt.md`. Robot riêng, học sinh đầu lớn/nét mềm/đổ bóng nhẹ, vòng tròn/chấm quỹ đạo/bút/thước/sao. Bản campus nét cứng thử nghiệm đã gỡ. Login/home/map dùng cùng artwork; không sao chép cú hoặc gương mặt nhân vật của trang tham khảo.
- Palette navy/cyan/sky đồng bộ thương hiệu, CTA và trạng thái chọn. Màu điểm mạnh/cảnh báo vẫn có ý nghĩa riêng. Sửa tiêu đề dashboard Admin trắng trên nền sáng; modal chương trình lớp dùng lưới lựa chọn, mobile một cột. Topbar mobile ẩn breadcrumb dài để không chèn vào tên EduPath.
- 20 FE tests passed (thêm kiểm tra nhóm điều hướng không trùng/không thêm trang role khác; preview không có banner và login thật không có fake role tools). TypeScript/Vite build và Docker build passed. Backend/schema không đổi; không chạy lại Go suite.
- Browser đã hoạt động lại trên **localhost:8080** sau reload. Đã xem Student desktop, menu đổi role → Admin, bảng lớp → modal chương trình lớp, Student 390px/drawer, login desktop. Student 390px không tràn ngang trang/vùng main; font computed là Nunito. Các kiểm tra dùng preview, không tạo dữ liệu hoặc cấp quyền thật. Ảnh `education-workspace-student.jpg`, `education-workspace-mobile.jpg`; ảnh cũ chỉ là lịch sử.
- Chưa nghiệm thu trên điện thoại thật/mạng chậm; không tuyên bố mọi trang đã QA. Các ghi chú browser bị chặn phía dưới là lịch sử của đợt trước, không phải trạng thái hiện tại.

Kiểm tra cuối bổ sung: login 360px không overflow và Nunito 900 tải được; topbar Student390px không còn breadcrumb chen vào logo; Escape đóng disclosure và trả focus về summary; modal chương trình desktop hiển thị đủ tám lựa chọn và nút lưu trong viewport. Đã reset viewport sau QA. HTTP smoke sau image cuối passed. Ảnh login mới: `screenshots/education-login-2d.jpg`. Kích thước ảnh PNG và font tải vẫn chưa được đo trên mạng di động thật.

## Hướng thiết kế đã xác nhận

Ưu tiên frontend trước khi mở rộng backend. EduPath vẫn là nền tảng trường học; khối 6/Tin học chỉ là nội dung demo. Không thêm quy tắc học vụ, API, migration hoặc dữ liệu lớp thật trong đợt này.

Tham khảo bố cục sáng, CTA rõ và artwork giáo dục tại https://hocluc.com/ (đã xem bằng trình duyệt). Không sao chép nội dung hoặc linh vật. Người dùng yêu cầu rõ linh vật EduPath là **robot/AI**, không dùng cú. Artwork cuối là robot với hai học sinh, sách và máy tính bảng; các bản cú thử nghiệm đã gỡ khỏi assets dự án.

## Giao diện đã triển khai

- Shell desktop cao theo viewport; topbar/context cố định trong bố cục, vùng nội dung chính cuộn khi cần. Điều hướng không biến mất khi đọc danh sách. Không cố ép bài học, bài thi hoặc form dài vừa một màn hình bằng cách cắt nội dung.
- Sidebar thu gọn phần thương hiệu/trường, bỏ thẻ động viên lớn, giảm chiều cao hàng, hỗ trợ thu gọn thành icon có tên truy cập/title. Mobile giữ drawer, nút đóng, Escape và điều hướng đáy; vẫn cuộn khi màn hình thấp.
- Danh sách bài kiểm tra, phòng thi, nguồn học liệu, ngân hàng câu hỏi và cấu trúc bài học dùng bảng. Bảng có header sticky và vùng cuộn riêng; bảng rộng có cuộn ngang trên mobile. Các bảng quản trị trường hiện có dùng cùng bộ style.
- Modal native dùng chung: quản trị trường, tạo khóa, nhập học, lịch sử/chuyển lớp, soạn đề, sửa câu hỏi, nhập câu JSON, tải nguồn, kiểm tra nguồn, tạo bài học, ghi/sửa/nhập điểm. Focus và phần nền inert theo native dialog; nút đóng/Escape bị chặn khi modal nhận busy. Thông báo request xuất hiện trong modal qua FeedbackContext, không chỉ ở nền bên dưới.
- Nhập câu JSON đóng dialog chọn file trước khi mở editor; ghi điểm ngoài đóng dialog ghi kết quả trước khi mở editor. Không chồng hai dialog cho các luồng này.
- Form vẫn dùng validation, state, API và quyền hiện có. Preview không ghi dữ liệu. Một số màn học tập, ôn luyện, bài thi và phân tích giữ cách trình bày chuyên biệt thay vì ép thành bảng.

## Assets

Asset cuối: `src/fe/public/assets/edupath-robot-team.png`, tạo bằng built-in imagegen; xem prompt đầy đủ tại `docs/artwork/edupath-robot-team.prompt.md`. Thay garden.svg trong login, student hero và bản đồ học tập; banner chương trình không còn gắn tên bộ sách cố định. PNG khoảng 1,53 MB; chưa có biến thể ảnh nhỏ cho mobile hoặc đo tải trên mạng di động thật. Không gọi provider AI học tập hoặc trừ ngân sách DeepSeek/Gemini trong ứng dụng.

## Kiểm chứng và phần chưa xác nhận

- 17 FE tests passed; TypeScript/Vite build và Docker build cuối passed. Hai checks mới về bảng/launcher ngân hàng và feedback/busy trong markup modal; cập nhật check nhập học vì form chỉ mở khi bấm nút. Đây là render tests, không phải browser interaction tests.
- Không đổi backend/schema/permission; không chạy lại toàn bộ Go tests. Kết quả 37 Go tests của bản backend trước vẫn là mốc 16/10, không phải kiểm thử mới của đợt UI này.
- HTTP smoke sau cập nhật image passed: health, Admin login/overview/admin/intake, HttpOnly JWT, billing validation, private-file protection và logout. API/DB/worker báo healthy; smoke không nghiệm thu bố cục hoặc các mutation học vụ mới.
- Trình duyệt xem được trang tham khảo và preview cũ trên 8080 trước build. Khi mở Vite 127.0.0.1:5173 thì timeout; reload bị policy chặn trang lỗi dạng data URL. Đã dừng browser, không vượt chặn. Dev server tạm đã tắt; bàn giao bằng image local trên 8080.
- **Chưa nghiệm thu trực quan giao diện mới** ở desktop/360/390px, chưa kiểm tra focus/Escape, keyboard mobile và overflow bằng browser sau build. Không dùng screenshot cũ làm bằng chứng cho giao diện mới. Bước tiếp theo khi tab hoạt động: kiểm tra Student home/login; Admin nhập học và nhân sự; Teacher soạn đề/JSON/điểm; Head tải và review nguồn; Parent sổ liên lạc; xác nhận không có lỗi cuộn hoặc modal chồng.
- Modal đóng sẽ bỏ nội dung form chưa lưu; chưa có autosave draft chung cho form quản trị. Không thay đổi giới hạn practice/exam đã ghi ở checkpoint.
