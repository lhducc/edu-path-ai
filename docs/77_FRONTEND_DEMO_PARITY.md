# 77 — Khám phá giao diện minh họa sau phát hành

## Quyết định owner — 29/10/2026

Owner cho phép triển khai phần đã thống nhất: đồng bộ bản khám phá với giao diện production, chuẩn bị dữ liệu xuyên luồng khi chuyển role; hoãn danh sách demo theo từng feature.

- Xóa ba nút Đặt lại dữ liệu mẫu, Bắt đầu trường trống, Demo chuyển năm: 38 lên lớp, 2 lưu ban.
- `?preview=1` chỉ dùng bộ nhớ FE: thao tác tạo/sửa/chuyển màn bình thường, không gọi API hoặc ghi server; F5 khôi phục bộ dữ liệu ban đầu. Không lưu thay đổi demo vào localStorage/sessionStorage.
- Chỉ lấy họ tên người dùng; không lấy tài khoản, mật khẩu, mã học sinh, thông tin liên hệ, hồ sơ, lớp thực tế của từng em, liên kết phụ huynh, điểm hoặc lịch sử học tập. Mọi ID, quan hệ và dữ liệu học tập trong demo được dựng mới.
- Có khung Tin học 6 và SGK xem ngay. Theo yêu cầu này, các nguồn **đã xuất bản** được đóng gói tĩnh cho khách; ngoại lệ này không đưa backup/uploads, PDF nháp hay thông tin cá nhân khác vào source.

## Dữ liệu và hành vi

`demoSeed.json` được lọc từ bản sao production local đã có, không truy xuất VPS trong đợt này: 68 họ tên học sinh, một họ tên giáo viên; 17 bài, 77 phần, 79 đơn vị kiến thức và 71 nguồn đang xuất bản. Một tài liệu nháp trong bộ 72 PDF bị loại. Đã đối chiếu tên, thứ tự và trang của các phần với gói nhập production được duyệt. ID gốc được thay toàn bộ. PDF/WebP nằm trong `public/demo/textbook`: 142 file, khoảng 27 MB; ảnh tải theo nhu cầu.

`seedDemo` tạo hai lớp 6A4/6A7 với phân bố mẫu 34/34, mã/tài khoản demo, phân công, bộ đề, bài/lịch sử ôn, hai phiên đã chấm, một phòng chờ, điểm, nhận xét và lộ trình. Phân lớp, quan hệ và kết quả đều giả lập. Giáo viên kiêm tổ trưởng dùng chung workspace giáo viên. Owner nhắc lại31/10: bỏ lựa chọn tổ trưởng riêng khỏi công cụ chuyển role; giữ quyền tổ trưởng trong tài khoản giáo viên mẫu. Không biến dữ liệu demo thành thành tích thật.

`demoSessions` nối hợp đồng phòng giáo viên với hợp đồng làm bài học sinh trên cùng state: vào phòng/vào trễ, chọn và nộp đáp án, sự kiện/thu bài theo ngưỡng, chấm, công bố và ghi điểm nháp. Có nhập điểm theo đợt không lặp, nhận xét, lộ trình và liên kết đánh giá lại. Phụ huynh chỉ thấy điểm đã công bố. Sổ liên lạc chỉ liệt kê môn được cấu hình cho lớp; TBM vẫn để —.

Dùng component production cho điều hướng, học liệu, soạn đề, ôn/thi và báo cáo. Ẩn lựa chọn sinh/gán mã, danh sách 40 học sinh và công cụ chạy kịch bản chỉ có ở prototype cũ. Fixture/simulator cũ giữ cho kiểm thử, không còn điểm vào từ ba nút đã xóa. Thanh Chuyển vai trò vẫn hiện trong màn tập trung **chỉ ở demo**, để khách tiếp nối phòng giữa giáo viên và học sinh. Bản đăng nhập không có thanh này.

SGK demo dùng URL tĩnh; bản đăng nhập tiếp tục dùng URL API được kiểm quyền. PDF tải mới trong demo chỉ có URL blob, không upload server; scan mới không có OCR tự động trong FE. Hội thoại dùng kịch bản/nội dung chuẩn bị sẵn, không gọi provider hoặc chứng minh chất lượng RAG/model thật. Thi chính thức vẫn dùng QuizTakingTemplate, chỉ có lời động viên tĩnh và AI khóa.

## Kiểm chứng và môi trường

- 236 tests/54 files và TypeScript/Vite build đạt. Bảy test mới: hợp đồng soạn câu hỏi/nhận xét AI cục bộ; học liệu/dữ liệu tối thiểu; FE transport không fetch xuyên role đến công bố điểm; nhập điểm không lặp; reset/quyền; vào trễ/thu theo ngưỡng; lộ trình/đánh giá lại. Test sổ liên lạc kiểm tra đúng môn thực học.
- Đủ 142 tài nguyên tĩnh không rỗng. Browser Chrome desktop1366×768/1280×720, mobile390×844: SGK/đổi phần/chat theo nguồn, mở/đóng sách giữ nội dung đang nhập, không tràn ngang. Đã đi qua vào phòng → giáo viên bắt đầu → học sinh chọn/nộp → kết quả2,5/10, AI khóa; xem phụ huynh; quản trị lưu tên trường rồi F5 trở về bộ mẫu. Không có console error trong luồng đã kiểm.
- Bản đăng nhập QA: đăng nhập giáo viên, xem17 bài/phần/trang qua API thật, không có công cụ demo; học liệu desktop/mobile không tràn ngang. Chỉ đọc học liệu, không sửa học vụ thật. So sánh chỉ đọc: mọi hàng gốc trong15 bảng được bảo vệ của QA giữ nguyên.
- Xem build tại `http://localhost:5183/?preview=1`, Docker local project `edupath-release-rehearsal`, UI image `edupath-app:preview-demo-qa`. Backend giữ từ image QA trước; không migration. Compose theo thứ tự `qa.env` + base + `production-copy.compose.yml` + `session-refinement/compose.yml` + `preview-demo/compose.yml`; không bỏ override production-copy.
- Recipe/bằng chứng private: `data/review/preview-demo`. Không commit/push/deploy production hay gọi AI trả phí. Giữ các thay đổi docs42/docs76 có sẵn khi bắt đầu.

Không tuyên bố đã kiểm thủ công mọi thao tác/mọi màn. Demo chia sẻ state giữa role trong cùng trang/tab; tab khác độc lập. Build vẫn có cảnh báo bundle lớn, không chặn build. Cần nghiệm thu owner và quyền phát hành riêng trước khi đưa lên production.
