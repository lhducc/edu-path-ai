# Frontend tương tác — 19/10/2026

Người dùng đã yêu cầu bắt đầu code. Đợt này thực hiện FE-first theo doc23: prototype tương tác độc lập BE, chỉnh login/shell/viewport/căn chỉnh/theme, quiz theo lớp và giao diện giáo viên lấy lớp làm trung tâm. Dùng cùng shell/component hiện có. API thật, database/migration/quyền server không thay đổi. Chế độ prototype được kích hoạt rõ bằng URL, dữ liệu tổng hợp trong bộ nhớ, reset/reload được; không mô phỏng đăng nhập thật hoặc gọi provider. Không coi prototype là mainflow AI/RAG thật đã hoàn thành.

Các thao tác chưa có parser hoặc mô hình thật phải ghi nhãn mô phỏng. Chưa triển khai luồng chuyển năm hoặc tái sử dụng bộ đề nhiều năm để không chặn setup/mainflow. Chủ nhiệm chỉ dựng góc nhìn mẫu, không cấp quyền học vụ mới. Sổ điểm nhiều môn là bản phác thảo, không tự tính điểm học kỳ/xếp hạng. Môn giáo viên chỉ đọc; giao lớp cùng môn/khối/phân công. Điểm ôn luyện không cập nhật mastery hoặc sổ điểm chính thức.

## Đã triển khai

- `/?preview=1` dùng transport trong bộ nhớ tại `prototype.ts`, không fall-through sang fetch khi route chưa hỗ trợ. Cùng shell với ứng dụng thật; đổi vai trò trong cùng tab giữ dữ liệu, reload hoặc Đặt lại dữ liệu mẫu khởi tạo lại. Không dùng localStorage/cookie để lưu mô phỏng hoặc mật khẩu. Login mẫu tại `/?preview=1&screen=login` không gọi API đăng nhập thật.
- Setup mẫu: sửa trường, tạo/sửa năm/lớp/môn, chương trình lớp bằng checkbox, cấp nhân sự mẫu, phân công/gỡ phân công, khóa/nhập học có preview và chặn mã trùng, liên kết phụ huynh. Các trường chọn tài khoản/học sinh có tìm kiếm tên/mã. Đây là trạng thái UI local, chưa phải tính năng backend mới.
- Bộ câu hỏi riêng → chọn ngân hàng hoặc cấu hình theo bài/mức độ → review → lưu → giao đúng lớp. Có tạo thủ công; Word chỉ nạp ví dụ nhận diện cố định và ghi rõ chưa có parser. AI là kịch bản hữu hạn sáu câu, kiểm tra không trùng và đúng bài/mức độ; thiếu mẫu thì báo lỗi thay vì gắn nhãn sai hoặc tự gọi AI.
- Ôn tập theo các bộ giáo viên giao, làm bài, gợi ý thu/mở, xác nhận nộp, kết quả/giải thích, lượt làm được giáo viên thấy. Không ghi sổ điểm hoặc mastery chính thức.
- Dùng bộ câu hỏi mở phòng kiểm tra ngay → nhập mã → chờ → bắt đầu → lưu/nộp đáp án. Có ngừng nhận người mới, kết thúc/thu bài với xác nhận và công bố riêng. Điều khiển là mẫu single-tab; polling local không thay thế SSE/concurrency thật. Có lối quay lại phòng đã tham gia khi chuyển vai trò.
- Giáo viên vào lớp bộ môn rồi xem/hỗ trợ học sinh. Chủ nhiệm là vùng phác thảo có nhãn, không tạo quyền mới. Ngân hàng không lộ JSON trong prototype. Học liệu dùng ngôn ngữ giáo viên.
- Sổ liên lạc nhiều môn theo năm/học kỳ là bố cục mẫu, chỉ Tin học có điểm minh họa, điểm trống khác 0; năm trước chưa có dữ liệu mẫu và không hiện nhận xét năm hiện tại. Slider budget chỉ điều chỉnh giá trị minh họa, trần backend thật giữ nguyên.
- Login bỏ badge/dòng riêng tư lặp, copy trực tiếp, ảnh robot nền alpha mới. Theme cyan, căn heading/card, radio quiz mobile không tràn ngang; trang ngắn thích ứng chiều cao, nội dung dài cuộn tự nhiên. Không thêm hiệu ứng trang trí tùy chọn theo môn trong đợt này.

## Kiểm chứng — 19/10/2026

- **35 FE tests passed**, TypeScript/Vite build passed. Tests gồm adapter không gọi fetch/không fall-through, tạo/sửa lớp mẫu, intake kiểm tra lại/chặn mã trùng, snapshot quiz, không cộng điểm luyện tập vào hồ sơ chính thức, phạm vi giao lớp và mất phân công, câu theo bài/mức độ không trùng, kiểm tra chờ/start/thu/release, lộ trình chưa duyệt không lộ với gia đình hoặc gán nhầm học sinh. Đây là test prototype, không thay kiểm thử quyền backend.
- Browser: login 1280×720 và 1366×768 không cuộn toàn trang thừa; mobile390×844. StudentHome hai tiêu đề có cùng tọa độ Y; ở1280×720 main clientHeight=scrollHeight=611 và bodyHeight=720. Trang nhập mã cũng vừa khung; mobile390 không tràn body. Quiz mobile từng có tràn do radio width100%, đã sửa và đo main scrollWidth<=viewport.
- Đã thao tác browser: chọn câu ngân hàng → review/lưu bộ đề mới; mở phòng ngay → học sinh nhập mã → giáo viên bắt đầu → học sinh quay lại, chọn và nộp → chưa tự công bố. Làm quiz2/2, số lượt tăng bên giáo viên; helper mô phỏng thu/mở; tạo6A11, gán chương trình Tin học; tìm tài khoản theo tên; lớp bộ môn→danh sách học sinh; nguồn Head và nhãn mô phỏng; sổ liên lạc Parent và đúng tên lớp hiện tại.
- Ảnh mới trong `docs/screenshots`: `update-login.png`, `update-login-mobile.png`, `update-student.png`, `update-teacher.png`, `update-practice-mobile.png`. Chỉ là dữ liệu tổng hợp. Các ảnh task-first/education trước là lịch sử.
- Bổ sung `update-report.png`; đã xác nhận đổi năm cũ không hiện nhận xét năm hiện tại. Lỗi HTML details/summary lồng trong p ở Profile đã sửa; mở lại Parent không có console error mới. Viewport đã reset, tab Student preview giữ làm deliverable.
- Docker engine hiện chưa chạy, thử build báo thiếu pipe engine; không restart Docker hoặc public deploy. Dev server Vite loopback chạy ở **http://localhost:5173/?preview=1** (khởi động bằng `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort` từ src/fe). Không cần BE cho prototype; cổng8080 chưa được cập nhật image mới. Không chạy lại Go/HTTP smoke vì BE không đổi và không có engine.

## Giới hạn và bước tiếp theo

### Kiểm tra ảnh đăng nhập — 19/10/2026

Người dùng báo ảnh vỡ trong ảnh chụp bản cũ ở cổng8080. Kiểm tra hiện tại: Docker engine truy cập được nhưng compose không có container chạy; cổng8080 không kết nối được, nên chưa xác định được nguyên nhân ảnh vỡ của phiên cũ. Vite5173 vẫn chạy; ảnh `/assets/edupath-robot-cutout.png` trả200 `image/png` (1.847.940byte), DOM xác nhận naturalWidth1536 và hiển thị đúng ở1366×768. Ảnh cũ vẫn được giữ trong public/assets và dist/assets, không cần tạo lại ảnh hoặc đổi source. Mở bản hiện tại tại `http://localhost:5173/?preview=1&screen=login`. Bằng chứng: `screenshots/login-image-check.png`. Chưa rebuild/restart dịch vụ8080; tiếp tục dùng FE độc lập theo phạm vi hiện tại.

Chưa coi toàn bộ dự án hoặc mainflow AI thật đã hoàn thành. Chưa nối các workflow mới với BE, chưa parser Word/OCR/embedding/RAG/generation thật, chưa hoàn thiện đánh giá lại và cập nhật mastery từ các phiên prototype mới. Mastery ban đầu là fixture để review cách trình bày; thống kê từng câu của phòng được tính từ bài làm mẫu. Tóm tắt AI phụ huynh và một số thao tác mở rộng chưa mô phỏng sẽ báo rõ chưa hỗ trợ, không giả thành công.

Chuyển/đóng năm, dùng lại nhiều năm, quyền chủ nhiệm, chuẩn nhóm điểm và gửi câu hỏi vào kho chung tiếp tục theo backlog/điểm mở doc23; không ép vào setup trước mainflow. Chưa nghiệm thu điện thoại thật/bàn phím ảo/phóng to chữ ở mọi breakpoint, mọi tổ hợp role/trạng thái hoặc import nhiều định dạng. Không dùng dữ liệu học sinh thật trong bản thử.

Tiếp theo: review UI và flow với người dùng, rà thêm các màn/state còn thiếu, rồi nối lát cắt setup cần thiết và mainflow thật theo thứ tự đã chốt. Không tự mở rộng tất cả CRUD vòng đời trước mainflow.
