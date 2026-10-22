# Quản trị trường: khóa, hồ sơ và setup năm học — 19/10/2026

**FE F3–F8 đã triển khai20/10:** [32_SCHOOL_SETUP_FE_HANDOFF.md](32_SCHOOL_SETUP_FE_HANDOFF.md) là checkpoint mới về giao diện, fixture và kiểm chứng. Các phần mô tả chưa triển khai dưới đây là lịch sử; chưa có BE tương ứng.

**Kế hoạch mới20/10:** xem [31_SCHOOL_SETUP_IMPLEMENTATION_PLAN.md](31_SCHOOL_SETUP_IMPLEMENTATION_PLAN.md). Người dùng xác định cấp tài khoản lần đầu sau xếp lớp, môn chuyên môn trước/phân công lớp sau, GVCN tối đa một lớp cùng năm. Plan có cả FE/BE nhưng code FE-first; format mã, phương án phụ huynh và quyền reset của GVCN vẫn cần phân biệt đề xuất với quyết định.

## Trạng thái

**Hiệu chỉnh người dùng:** nền setup cho phép nhà trường tự tạo khối/lớp, có thể phục vụ tiểu học/THCS/THPT; không hard-code khối6–9, tênA1–A10 hoặc mặc định năm học luôn lên số khối+1. Các ví dụ phía dưới là cấu hình THCS demo. Quy tắc đánh giá từng cấp không tự suy ra dùng chung.

Ghi nhận brainstorm mới của người dùng; **chỉ cập nhật kế hoạch, chưa code/đổi dữ liệu**. Phân biệt yêu cầu đã nêu với đề xuất và điểm cần chốt. Mục này thay các mô tả cũ xung đột trong docs19/20; không coi giao diện prototype hoặc migration hiện có đã đáp ứng.

## Yêu cầu được ghi nhận

### 1. Tổng quan và điều hướng

- Quản trị trường mặc định vào Tổng quan. Nhóm rõ: tổ chức năm học/lớp, khóa/hồ sơ học sinh, tài khoản học sinh/phụ huynh, cán bộ nhà trường. Cấp tài khoản học sinh/phụ huynh tách khỏi cấp nhân sự; cấu trúc menu/tab cụ thể tiếp tục review.
- Khóa có feature hoặc tab riêng: tên/mã khóa, năm nhập học, danh sách học sinh. Khi đưa hệ thống vào sử dụng bắt đầu Khóa1 theo hình dung người dùng; không tự dựng lại toàn bộ khóa lịch sử.
- Danh sách học sinh phải có tìm kiếm, bộ lọc và phân trang; chọn nhiều bằng checkbox. Giữ trạng thái chọn khi chuyển trang, cho biết số đã chọn; phân biệt chọn trang hiện tại với chọn toàn bộ kết quả. Khi nối BE phải phân trang dữ liệu phía server, không tải cả trường rồi cắt trang trên FE.

### 2. Hồ sơ và onboarding khóa mới

- Nhập hồ sơ trước: họ tên, ngày sinh và thông tin liên quan → gắn khóa → sang Lớp học chọn học sinh vào lớp/năm học. Hồ sơ tồn tại trước enrollment; không bắt có lớp để lưu hồ sơ.
- Onboarding riêng cho khóa mới, giảm nhập tay, có thể tiếp tục phần chưa hoàn tất. Lên khối7/8/9 dùng hồ sơ và tài khoản cũ, không onboarding/cấp lại mỗi năm. Học sinh mới chuyển đến là tình huống tiếp nhận bổ sung cần hỗ trợ, không ép tạo lại cả khóa.
- Hệ thống tự sinh mã học sinh ổn định, gắn khóa, dùng hết cấp THCS; không chứa lớp hiện tại để tránh đổi mã khi đổi lớp. Username tự sinh theo ý tưởng tên + chữ viết tắt họ/tên đệm + mã học sinh, tham khảo duclhse182106. Đây là ví dụ nguyên tắc, không dùng tiền tố chuyên ngành SE cho THCS.
- Hệ thống sinh tài khoản/mật khẩu tạm, bắt đổi lần đầu. Có xuất PDF/Excel phục vụ bàn giao. Không cấp lại khi xếp lớp năm mới hoặc nhập lại hồ sơ đã có.

### 3. Setup lớp theo năm học

- Cấu hình mẫu lớp ban đầu (6A1…6A10, tương tự7/8/9), cho phép thêm lớp. Khi tạo năm mới, hệ thống tạo các lớp năm đó theo mẫu; lớp năm trước giữ lịch sử, không sửa đè.
- Trang lớp group theo khối, biểu diễn bằng card. Nhấn card mở không gian setup dạng modal, có các phần Học sinh / Chủ nhiệm / Giáo viên bộ môn / Tổng kết. Đề xuất modal rộng có tab/bước; mobile dùng màn đầy đủ thay vì nhồi mọi nội dung vào modal nhỏ.
- Xếp lớp7: nguồn chính từ học sinh khối6 năm trước; lớp7A1 đề xuất chọn sẵn6A1, Admin bỏ/chọn bổ sung rồi xác nhận. Tương tự8/9. Đây là **đề xuất danh sách**, chưa tự xác nhận lên lớp hoặc chuyển học sinh. Khối6 lấy nhóm hồ sơ khóa mới chưa xếp lớp.
- Card học sinh có ảnh thẻ nếu có, tên, ngày sinh, mã học sinh và lớp năm trước; ảnh chưa có dùng avatar mặc định. Có tìm kiếm và chọn nhiều. Khi chọn cần phản hồi rõ; đề xuất giữ card có dấu chọn thay vì biến mất ngay để dễ đối chiếu/bỏ chọn. Học sinh đã nằm lớp khác cùng năm hiển thị trạng thái, không cho thêm trùng âm thầm.
- Chọn chủ nhiệm từ danh sách giáo viên. Giáo viên bộ môn hiển thị theo các ô môn của lớp: chưa có thì dấu+, nhấn mới mở danh sách đúng môn/khối/phạm vi; chọn xong điền card giáo viên, có thay đổi/gỡ khi được phép.
- Không ẩn giáo viên toàn hệ thống sau một lần chọn: giáo viên bộ môn có thể dạy nhiều lớp/khối. Việc một giáo viên được chủ nhiệm bao nhiêu lớp cần chốt riêng; UI không tự coi quy tắc đó giống học sinh chỉ có một lớp chính trong năm.
- Sau setup, chi tiết lớp có sơ đồ/tổng hợp học sinh–chủ nhiệm–giáo viên bộ môn, xuất PDF đúng lớp/năm. Danh sách đông vẫn có dạng bảng/tìm kiếm; sơ đồ không thay toàn bộ thao tác quản lý.

### 4. Phụ huynh và liên kết gia đình

- Thu số điện thoại để hỗ trợ tìm/liên hệ và liên kết; một học sinh có thể gắn nhiều người giám hộ/cha/mẹ. Một phụ huynh có thể có nhiều con. Hồ sơ học sinh có sơ đồ ảnh/thông tin và quan hệ gia đình, học sinh/phụ huynh có góc nhìn phù hợp.
- Số điện thoại là thông tin đối chiếu, **không tự chứng minh quyền xem hồ sơ**: Admin xác minh người–quan hệ–học sinh cụ thể. Không tự gộp tài khoản hoặc liên kết mọi con theo số trùng; xử lý số dùng chung, số đổi/chuyển chủ, thiếu số và phụ huynh đã có tài khoản.
- Đề xuất hồ sơ người phụ huynh, số liên hệ và liên kết quan hệ là ba thông tin riêng. Tài khoản gắn người, liên kết gắn ID học sinh; số điện thoại thay đổi không làm mất hoặc mở rộng quyền tự động. Chưa chốt OTP/SMS hay đăng nhập bằng SĐT.
- Sơ đồ cho gia đình chỉ hiện dữ liệu được phép của chính học sinh/con được liên kết, không toàn bộ liên kết anh chị em hoặc thông tin liên hệ người khác mặc định. Chi tiết trường hiển thị và ai được sửa cần review.

### 5. Chương trình học

- Người dùng xác nhận giao diện đủ danh mục môn của khối, không chọn từng môn khi setup từng lớp/học sinh. Môn chưa có nội dung vẫn hiện trạng thái chưa có; dữ liệu demo học liệu/mainflow vẫn Tin học6.
- Hướng thiết kế: chương trình chuẩn của trường **theo khối/năm học**, lớp kế thừa; không dùng “tất cả môn trong DB” vì có thể lẫn môn/khối khác. Đã có môn trong chương trình không đồng nghĩa đã có tài liệu, giáo viên hoặc điểm.
- Điều này thay mô tả doc20 về checkbox chọn môn tại từng lớp. Danh mục môn cụ thể, môn đặc thù/tự chọn và ngoại lệ còn cần chốt trước BE; không tự mở quyền truy cập mọi môn/năm/khối.

## Các đề xuất và điểm cần chốt trước triển khai

- **Mã:** đề xuất K01 + số thứ tự có đệm0; độ dài/tiền tố và phạm vi duy nhất cần chốt. Sinh ở server, không dùng số học sinh hiện có+1; không tái sử dụng mã đã cấp. Chuẩn hóa tên có dấu/tên ghép/tên một từ; username vẫn duy nhất nhờ mã. Sửa tên không tự đổi thông tin đăng nhập. Không tự đổi mã/username tài khoản hiện hữu.
- **Bàn giao — đã xác nhận:** cho xuất PDF/Excel danh sách tài khoản kèm mật khẩu tạm cả lớp để giáo viên bàn giao qua nhóm lớp; không bắt buộc phiếu riêng từng em. Người dùng chấp nhận hỗ trợ vận hành bên ngoài: em không đăng nhập được liên hệ giáo viên để được hỗ trợ reset. Vẫn bắt đổi mật khẩu lần đầu. Ví dụ hệ thống cũ dùng chung mật khẩu là bối cảnh tham khảo, chưa coi là yêu cầu đổi cơ chế sinh mật khẩu riêng hiện tại thành mật khẩu chung. Credential chỉ có tại lần cấp/reset được phép, không lưu mật khẩu rõ để xuất lại tùy ý. Chưa tự mở quyền reset cho mọi giáo viên: cần chốt giáo viên gửi yêu cầu hay được cấp quyền reset học sinh trong lớp phụ trách; hiện Admin thực hiện sau xác minh.
- **Ngoại lệ năm mới:** lưu ban, chuyển trường, nghỉ học, lớp mới không có lớp nguồn, đổi hậu tố lớp, học sinh chưa có kết quả lên lớp, học sinh vào giữa năm. Đề xuất đưa vào danh sách cần xử lý thay vì tự chuyển. Tạo năm/setup lại phải tránh tạo trùng lớp, enrollment, account. Admin đóng năm theo quyết định trước; lịch sử chỉ đọc.
- **Xếp lớp:** lưu nháp/tiếp tục setup, xem trước thay đổi và xác nhận trước chốt; quy tắc chốt/hủy/sửa sau khi hoạt động, số lượng chủ nhiệm và quyền chủ nhiệm còn cần thống nhất. Hai Admin xếp cùng học sinh phải được server kiểm tra lại.
- **Quy mô:** checkbox trên trang/tìm kiếm phải có trạng thái nhất quán, không mất chọn khi đổi tab/page; PDF có phân trang và thông tin năm/lớp. Không ép cả danh sách đông thành một sơ đồ một màn hình.

## Chênh lệch và thứ tự làm

Hiện doc19/source có mã nhập tay, username hs.khóa.mã và intake gộp cấp tài khoản+nhập lớp; doc20 có chương trình chọn môn theo lớp. Những phần này chưa phù hợp yêu cầu mới. Khi triển khai cần tách hồ sơ/enrollment/account, migration tương thích, server authorization, audit, test cấp mã đồng thời/xếp trùng/parent liên kết sai; không chỉ đổi nhãn FE.

Đề xuất đi từng lát: (1) khóa+hồ sơ+phân trang → (2) năm/mẫu lớp+xếp học sinh → (3) chủ nhiệm/bộ môn+tổng kết lớp → (4) tài khoản/bàn giao+liên kết gia đình. Review FE trước, rồi nối setup cần cho mainflow. Các quy trình chuyển năm nâng cao vẫn có thể làm sau mainflow; không biến toàn bộ kế hoạch này thành điều kiện bắt buộc trước đi thi.
