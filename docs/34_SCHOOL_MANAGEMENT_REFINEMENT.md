# Điều chỉnh quản lý nhà trường — 21/10/2026

## Yêu cầu đã chốt

- Gộp Học sinh và Tài khoản gia đình thành Quản lý học sinh: mặc định quản lý hồ sơ; Phụ huynh dạng bảng; Cấp tài khoản là tab riêng chỉ các em chưa cấp. Bộ lọc theo khóa, tìm kiếm và lớp hiện tại; bỏ năm học khỏi bộ lọc tài khoản xuyên năm. Giữ quyền, mật khẩu một lần và điều kiện xếp lớp trước cấp.
- Tạo khóa mới rồi nhập hồ sơ trong khóa đó. Khóa trước chỉ đọc phần tiếp nhận khi kết thúc năm tiếp nhận, đóng tiếp nhận hoặc có khóa mới. Niên khóa và tài khoản vẫn đi cùng học sinh: khóa tiếp nhận không được làm mất quyền học, không chặn xếp lớp năm sau hay khóa tài khoản đang dùng. Đây là cách phân biệt khóa tiếp nhận với vòng đời THCS để thực hiện yêu cầu mới; không coi kết thúc lớp6 là tốt nghiệp THCS.
- Nhân sự: mặc định giáo viên một môn, tùy chọn môn thứ hai riêng; tối đa hai môn trong FE hiện tại. Tổ trưởng có chọn tất cả khối. Môn chuyên môn không cấp quyền lớp. Form có kích thước theo nội dung, desktop không cuộn khi nội dung vừa màn, mobile cuộn trong dialog khi cần.
- Chương trình theo khối dùng chọn khối + danh sách môn của đúng khối, không xếp bốn khối dọc. Trạng thái nguồn tính đúng scope khối/môn.
- Card lớp cùng kích cỡ theo breakpoint; một card không tự giãn toàn hàng. Quy tắc áp dụng riêng nhóm card lớp, không ép mọi card khác cùng chiều cao.

## BE ghi nhận, chưa triển khai

Cần lưu trạng thái tiếp nhận khóa, transaction tạo khóa/đóng khóa cũ, chặn import vào khóa đóng, kiểm tra đồng thời import/đóng; hồ sơ/account/enrollment là các vòng đời riêng. Cấp tài khoản theo identity, không cấp lại khi chuyển năm. API phải kiểm tra scope nhân sự, giới hạn môn theo chính sách đã duyệt, và audit thay đổi. Kiểm tra lại chính sách đóng/mở khóa khi chuyển từ demo sang dữ liệu thật; FE không chứng nhận các ràng buộc server.


## Thông tin và tra cứu nhân sự — cập nhật cùng ngày

Form thêm nhân sự có ngày sinh, SĐT, email, địa chỉ (không bắt buộc với dữ liệu cũ). Adapter kiểm tra ngày hợp lệ/không tương lai, định dạng liên hệ và độ dài trước tạo tài khoản; lỗi không tạo bản ghi một phần. Nhấn tên trong danh sách để xem lại hồ sơ, bảng hiển thị liên hệ. Các thông tin này là dữ liệu hồ sơ toàn trường, không phụ thuộc năm học.

Bộ lọc kết hợp tìm tên/tài khoản/SĐT/email, vai trò, môn và trạng thái; đổi bộ lọc về trang đầu. Nhân sự phân trang khi quá10 bản ghi, sắp xếp toàn bộ kết quả đã lọc trước phân trang. BE sau cần schema/migration, validate server, quyền xem/cập nhật thông tin liên hệ và audit; chưa nối API quản lý nhân sự thật trong đợt FE này.
