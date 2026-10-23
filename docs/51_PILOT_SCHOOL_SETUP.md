# Thiết lập trường demo — 23/10/2026

Quyết định của chủ sản phẩm: THCS Cái Dầu; năm học 2026–2027; hai lớp 6A4/6A7. Tách tài khoản quản trị và giảng dạy của cùng người. Giáo viên dạy Tin học cả hai lớp, kiêm tổ trưởng chuyên môn và chủ nhiệm 6A4. Không tạo tài khoản dùng chung cho tổ bộ môn.

## Bổ sung chủ nhiệm (migration 019)

- `classes.homeroom_teacher_id` tham chiếu người dùng cùng trường; cần năm học. Mỗi giáo viên chủ nhiệm tối đa một lớp trong cùng năm học.
- `PUT /api/admin/classes/{id}/homeroom`, body `{ "teacherId": "..." }`; chuỗi rỗng để gỡ. Chỉ admin, năm học chưa kết thúc, giáo viên đang hoạt động và được phân công dạy đúng lớp. Mỗi thay đổi thành công ghi `CLASS_HOMEROOM_ASSIGNED`.
- Chủ nhiệm là trách nhiệm trên lớp, không tự sinh quyền đọc dữ liệu liên môn hoặc role đăng nhập mới. Quyền giảng dạy/tổ trưởng vẫn dựa trên phân công riêng.
- Admin → Lớp học hiển thị chủ nhiệm; nút Chủ nhiệm mở form chọn giáo viên đang dạy lớp.
- Dữ liệu chủ nhiệm không cho phép chuyển lớp đã gán sang khối/năm khác. Giữ lịch sử trên lớp của năm cũ.

## Giới hạn dữ liệu demo

**Cập nhật23/10:** docs53 records the new5180 setup. New legacy intake now derives usernames from normalized given name + initials + provided stable code, matching the agreed naming convention; it no longer creates `hs.<cohort>.<code>` for new accounts. Existing account names are unchanged. This is not an automatic code allocator or profile-first onboarding implementation; codes are still validated/supplied by the caller. The historical limitation below describes the earlier pilot operation.

### Mã và tên đăng nhập — quyết định sau cùng 23/10

Chủ sản phẩm chốt khóa **K1**, không đệm thành K01; số thứ tự **001–999**, không dùng năm chữ số. Ví dụ mã K1001, tên Nguyễn Minh Anh → `anhnmk1001`. Database chuẩn hóa mã chữ thường (`k1001`); mã/username không chứa lớp và không đổi khi chuyển lớp. 68 tài khoản pilot đã được hiệu chỉnh trên cùng ID, không tạo lại hồ sơ/enrollment; 6A4 có dãy 001–032, 6A7 tiếp tục 033–068 trong cùng khóa. Mật khẩu demo cập nhật theo username mới. Phiếu cũ theo `hs.k2026...` hoặc K01 không còn hiệu lực.

Prototype setup dùng khóa K1 và số ba chữ số, có chặn vượt 999 thay vì cắt/trùng mã. **Ranh giới triển khai:** đợt này chuẩn hóa dữ liệu pilot hiện có bằng thao tác quản trị có audit, không chứng nhận đã nối toàn bộ onboarding FE-first với BE. API intake legacy vẫn theo workflow cũ; không dùng để cấp thêm tài khoản cho buổi demo rồi kỳ vọng cùng format. Khi hoàn thiện onboarding BE, phải dùng bộ cấp số đồng thời/không tái sử dụng và kiểm tra xung đột toàn hệ thống; không lấy số lượng học sinh hiện có cộng 1.

Phiếu PDF riêng từng lớp có STT theo danh sách nguồn, họ tên, mã, username và mật khẩu để cô đối chiếu. Mỗi phiếu một trang A4. Phiếu lớp không chứa tài khoản admin/giáo viên. Thông tin nhân sự nằm trong phiếu local riêng.

Chỉ nhập họ tên và lớp từ danh sách được chủ sản phẩm cung cấp; tự sinh mã nội bộ. Không nhập ngày sinh, định danh gốc, địa chỉ, thông tin phụ huynh, điểm hay tiến độ học tập. Không gửi danh sách sang AI. Phiếu tài khoản lưu local trong thư mục riêng bị Git ignore.

**Ngoại lệ demo do chủ sản phẩm xác nhận 23/10:** 68 tài khoản học sinh của hai lớp dùng mật khẩu trùng tên đăng nhập; hai tài khoản quản trị/giảng dạy riêng vẫn giữ mật khẩu mạnh. Bỏ yêu cầu đổi mật khẩu đầu tiên và hạn dùng mật khẩu tạm cho đúng 70 tài khoản này, kể cả khi chuyển dữ liệu sang demo công khai. Mỗi thay đổi ghi `DEMO_ACCOUNT_ACCESS_CONFIGURED`, thu hồi phiên cũ; mật khẩu vẫn lưu dưới dạng bcrypt, không ghi mật khẩu vào audit. Không tắt bộ kiểm tra đăng nhập đầu tiên trên toàn hệ thống: tài khoản mới khác vẫn theo quy tắc hiện tại. Đây là mật khẩu dễ đoán, cần cấp lại mật khẩu và bật lại chính sách trước vận hành chính thức sau demo.

Giữ nguyên khung chương trình, PDF và trạng thái duyệt người dùng đang thao tác. Không seed lại dữ liệu minh hoạ trên database đã nhập dữ liệu thật. Ngày 01/09/2026–31/05/2027 chỉ là khoảng ngày cấu hình demo, cần nhà trường xác nhận trước vận hành chính thức.

Đây là thiết lập dữ liệu local, không phải bằng chứng đã triển khai công khai hoặc tuyên bố production ready. Ngoại lệ tài khoản demo ở trên được phép giữ khi chuyển môi trường. Tài khoản thử cũ chỉ dọn sau khi chủ sản phẩm kiểm tra đăng nhập tài khoản mới; không tự khoá phiên đang dùng.

## Kiểm chứng local

Backend `go test ./...` chạy với database test riêng đã qua (gồm permission, cùng trường, một chủ nhiệm/năm, năm đóng và audit). Frontend 107/107 tests qua, bao gồm format K1/ba chữ số; build frontend và Docker qua. Đã áp dụng migration 019 vào bản local 5177, không chạy lại classroom seed. Đăng nhập thật hai tài khoản nhân sự và một học sinh mỗi lớp qua API đều thành công, truy cập overview không bị first-login gate. Đã kiểm tra lại đăng nhập theo format K1 sau hiệu chỉnh và username trước đó bị từ chối. Đã kiểm tra danh sách lớp desktop 1366×768 và form chủ nhiệm mobile 390×844; không đưa danh sách học sinh vào ảnh QA của ứng dụng. Phiếu tài khoản, biên nhận nhập liệu và ảnh kiểm chứng nằm trong thư mục riêng bị ignore. Không gọi AI trả phí.
