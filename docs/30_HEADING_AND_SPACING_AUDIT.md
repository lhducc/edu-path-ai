# Rà soát heading, mô tả và spacing — 20/10/2026

## Nguyên tắc đã áp dụng

Theo yêu cầu người dùng: bỏ khẩu hiệu và mô tả chung không giúp thao tác; bỏ tầng heading trùng menu/breadcrumb khi màn có toolbar, tabs hoặc nội dung tự định danh. Giữ tên đối tượng đang xem, tiêu đề nhóm có ý nghĩa và hướng dẫn ảnh hưởng quyết định. H1 cần cho ngữ nghĩa vẫn có thể dùng `sr-only`; không ẩn hàng loạt heading/mô tả bằng CSS toàn ứng dụng.

## Các khu vực đã rà soát trong source

| Vai trò / Màn | Xử lý |
|---|---|
| Học sinh — Trang chủ | Giữ lời chào có tên và lớp; bỏ dòng hỏi chung lặp môn đã chọn. Các nhóm bài học/tiến độ vẫn giữ tên. |
| Học sinh/Giáo viên — Danh mục môn | Bỏ toàn bộ “Mỗi môn học, một hành trình” và mô tả; H1 ngữ nghĩa ẩn, bắt đầu ngay từ tìm kiếm và thẻ môn. |
| Bản đồ chương trình | H1 môn ẩn vì đã có context môn/khối; giữ tên chương và bài học. |
| Bài học đang mở | Giữ chương/tên bài; bỏ “Đọc chậm một chút…” không giúp quyết định. |
| Ôn luyện — danh sách prototype | Bỏ heading/mô tả lặp menu; giữ tìm kiếm, bài giao, kết quả. Không đổi màn làm bài QuizTakingTemplate. |
| Vào kiểm tra | Bỏ heading khẩu hiệu bên ngoài; giữ tên phòng/chỉ dẫn nhập mã trong form. |
| Lộ trình | Bỏ heading khẩu hiệu/mô tả chung; giữ tên từng lộ trình, trạng thái giáo viên giao và empty state. |
| Tiến bộ học tập | Theo phản hồi tiếp theo: bỏ heading/mô tả đầu trang, giữ H1 ngữ nghĩa ẩn và giải thích cách tính cạnh bằng chứng. Đổi icon, điểm số, nền thanh tiến độ và lời nhắn sang xanh/cyan. |
| Giáo viên — Tổng quan | Giữ heading có tên/ngữ cảnh công việc; bỏ môn/năm lặp shell. Giữ tên các nhóm công việc khác nhau. |
| Lớp học | Danh mục bắt đầu bằng tabs/tìm kiếm; chi tiết giữ header gọn gồm quay lại, tên lớp, môn/năm theo đợt chỉnh trước. |
| Soạn bộ câu hỏi / Ngân hàng prototype | Giữ tên ngắn và hành động tạo/soạn trong cùng header; bỏ mô tả chung. |
| Kiểm tra — danh sách | Giữ tên ngắn/hành động tạo; bỏ role eyebrow và mô tả lặp chức năng. |
| Kiểm tra — hồ sơ / dashboard | Giữ tên bài, lớp, trạng thái, thời lượng, mã phòng và metadata thật; bỏ eyebrow hồ sơ thừa. |
| Kiểm tra — wizard | Header một hàng, bỏ mô tả chung. Bước duyệt không có H2 lặp stepper; metadata một dòng, tabs mã, lưới số câu + trước/sau. |
| Kiểm tra — gán mã | Bỏ panel dài với dropdown từng học sinh; toolbar nút Gán mã đề + số đã gán, modal chọn mã/tick nhiều em. |
| Phụ huynh — Tổng quan | Giữ danh tính con đang xem, bỏ mô tả chung. FamilyContext và lựa chọn con được giữ nguyên. |
| Sổ liên lạc prototype | Bỏ heading/mô tả lặp; giữ bộ lọc năm/học kỳ và nội dung kết quả/nhận xét. |
| Quản trị — năm học/khóa/học sinh/nhân sự | Giữ tên ngắn cạnh hành động tạo; bỏ các mô tả giới thiệu. |
| Quản trị — lớp/tài khoản gia đình/phân công | H1 ngữ nghĩa ẩn, bắt đầu từ tabs/bộ lọc/nội dung; không giấu nút hành động. |
| Quản trị — chương trình theo khối | Giữ tên vì đây là phạm vi công việc khác với tên môn đơn thuần; bỏ mô tả chung. |
| Quản trị — SchoolAdmin cũ | Giữ tên và hành động; bỏ role eyebrow, mô tả chung. Giữ hướng dẫn vị trí cấp tài khoản học sinh khi có ích. |
| Tổ trưởng — tổng quan | Giữ tên/action công việc học liệu; bỏ role eyebrow và môn lặp context. |
| Tổ trưởng — nguồn học liệu | Giữ tiêu đề và quy tắc “AI chỉ sử dụng nguồn đã xuất bản”. |
| Tổ trưởng — chương trình | Heading ngoài ẩn, giữ “Cấu trúc bài học” và bảng. |
| Các màn LMS cũ | Bỏ eyebrow giới thiệu; giữ phân biệt TEST/PRACTICE, hồ sơ xuyên suốt và quy tắc công bố điểm. |
| Ngân sách AI | Bỏ mô tả chung của prototype; giữ hạn mức, khoản dự phòng, trạng thái tạm dừng/đối soát và xác nhận. |
| Tài khoản | Giữ danh tính/vai trò/tên đăng nhập; bỏ khối giới thiệu “Không gian học tập của riêng bạn”. |
| Login/kích hoạt, Exam, dialog/editor, cảnh báo/empty state | Giữ tiêu đề tác vụ, danh tính, hậu quả và hướng dẫn cần thiết. Không thay quiz template hoặc logic học vụ. |

## Spacing và điều hướng duyệt mã

- Sửa tại lớp component, không giảm font/hit area hoặc áp `display:none` toàn bộ `.page-heading`.
- Các section Kiểm tra dùng padding20/gap16, align-content:start; reset margin H2/P có specificity đủ để không bị `.panel > h2/p` kế thừa cộng thêm khoảng cách. Header wizard44px, stepper khoảng52px desktop.
- Stepper có nền/viền/bóng nhẹ cho bước hiện tại, trạng thái đã xong riêng và hiệu ứng xuất hiện ngắn; reduced-motion tắt animation/transition.
- Review dùng nút số câu44px, trước/sau tái sử dụng `QuestionStepControls`. Mobile6cột, desktop10cột, danh sách dài cuộn thay vì cắt câu. Giữ chuyển mã về câu đầu và quy tắc mở đủ mã rồi xác nhận duyệt.
- Modal gán mã: chọn một mã bằng nút, tìm tên/mã HS, lọc chưa có mã, tick từng em hoặc tất cả kết quả lọc, xác nhận một lần. Chọn được cả học sinh chưa vào để chuẩn bị trước. Số đã chọn và mô tả nói rõ đổi mã cũ, giữ chọn qua bộ lọc. Hủy không ghi gì.
- `ASSIGN_MANY` chỉ ở adapter FE, kiểm tra toàn nhóm trước đổi; room phải WAITING_ROOM và allocation MANUAL. Một id/mã không hợp lệ chặn cả nhóm. API thật vẫn cần transaction, audit và authorization server, xem docs29.

## Favicon

`public/favicon.svg` dùng sách xanh/cyan và lá vàng từ nhận diện Logo hiện có, được khai báo trong `index.html`. Đây là SVG tĩnh, không thêm package hoặc gọi ImageGen. Đã mở URL local và kiểm tra render.

## Kiểm chứng

- 61 tests /12files và TypeScript/Vite build pass; thêm kiểm thử gán nhóm có lỗi không đổi một phần, sai state/mã, giữ học sinh không chọn và luồng adapter. Cảnh báo bundle trên500kB còn tồn tại.
- Browser: danh mục môn desktop bỏ heading thấy toolbar tại khoảng129px; H1 ngữ nghĩa còn nhưng không chiếm chiều cao. Ôn luyện/lộ trình/parent gradebook giữ nội dung và context.
- Tám màn Admin năm/lớp/môn/học sinh/khóa/tài khoản/nhân sự/phân công đều mở được ở1366px, không tràn ngang. Xem lại nguồn/chương trình của Head và quy tắc xuất bản. Parent sổ liên lạc và danh mục môn ở390px không tràn ngang.
- Review desktop: header44px, stepper51.6px, section bắt đầu khoảng248px, padding20/gap16; nhảy câu20 thì Next disabled, Previous về19; đổi mã về1. Mobile390px lưới6cột, ô khoảng44.26px, không tràn ngang.
- Modal390×844 khoảng352×811px, footer.bottom khoảng811px; chỉ roster cuộn. Desktop1366×768 modal760px, footer trong viewport. Đã thử hủy một lựa chọn → vẫn0/40; gán101 cho40 →40/40; tìm Nguyễn/chọn10/gán104 →10 em104,30 em101.
- Proof: `screenshots/heading-audit-subjects-desktop.jpg`, `heading-audit-admin-classes.jpg`, `heading-audit-parent-mobile.jpg`, `test-review-compact-desktop.jpg`, `test-batch-assign-desktop.jpg`, `test-batch-assign-mobile.jpg`.
- Audit source bao quát các màn kể trên; browser review là các trạng thái đại diện, chưa nghiệm thu mọi modal/role/state,200%zoom, bàn phím ảo hoặc mọi thiết bị. Chưa kiểm reduced-motion thực tế trên browser. Không đổi Go/DB/migration hoặc nối workflow Kiểm tra mới sang học sinh thật.

## Chỉnh tiếp theo từ phản hồi giao diện

- Bảng điểm dùng `.gradebook-table` cho hàng trắng/xám #f4f6f8 xen kẽ, áp dụng cả sổ liên lạc prototype và bảng điểm LMS. Không đổi cách tính hoặc dữ liệu điểm.
- Trang Tiến bộ bỏ heading/mô tả đầu trang; giữ H1 ẩn và phần giải thích công thức. Màu trang trí đồng bộ cyan/xanh lam, gồm icon thống kê/kết quả, điểm số, nền thanh tiến độ và lời nhắn giáo viên.
- Toolbar năm học trong màn Lớp học căn đáy, cùng chiều cao48px. Bóng nút primary chuyển vào trong để không làm lệch mép nhìn thấy. Thay đổi chỉ giới hạn toolbar này.
- Đã xem Tiến bộ và sổ liên lạc ở1366×768 và390×844; không tràn ngang. Proof: `progress-cyan-desktop.jpg`, `progress-cyan-mobile.jpg`, `gradebook-striped-desktop.jpg`, `gradebook-striped-mobile.jpg`, `class-year-toolbar-aligned.jpg` trong screenshots/. Chưa kiểm bảng LMS với backend thật; kiểm source dùng cùng class.
