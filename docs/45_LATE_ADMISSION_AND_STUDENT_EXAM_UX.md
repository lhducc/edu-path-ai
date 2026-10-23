# Duyệt vào trễ và giao diện học sinh — 22/10/2026

Người dùng xác nhận thay quy tắc cũ “bắt đầu thì không nhận học sinh mới”: học sinh đúng danh sách lớp vẫn nhập mã và gửi yêu cầu khi phiên đang thi, giáo viên phụ trách phải duyệt trước khi học sinh được nhận đề. Không thay giờ kết thúc; học sinh vào trễ dùng thời gian còn lại của cả lớp. Người đã tham gia được kết nối lại, không phải xin duyệt lần nữa.

Yêu cầu có trạng thái PENDING/APPROVED/REJECTED, một yêu cầu mỗi học sinh/phiên. Gửi lại không nhân bản hoặc tự lật quyết định từ chối. Giáo viên quyết định từng học sinh, có audit; tài khoản/lớp/môn/trường và danh sách lớp vẫn phải hợp lệ tại lúc duyệt. Không duyệt khi đã hết giờ/đóng/hủy. Học sinh đang chờ/bị từ chối không được đọc câu hỏi, gửi đáp án, nộp bài hoặc đọc yêu cầu người khác. Yêu cầu hết hiệu lực khi phòng kết thúc. Không tăng thời gian từ client.

Nút quay lại chỉ dành cho phiên còn chờ/đang thi mà học sinh chưa nộp và còn thời gian; không hiển thị như lối tắt đến bài đã nộp. Màn nhập mã luôn có form riêng; thẻ phòng đang tham gia đặt sau form, có tên bài và trạng thái. Phần tiến bộ dùng ngôn ngữ học sinh hiểu, không hiện tên phiên bản thuật toán. Trạng thái chờ/nộp/đề nghị vào trễ được căn giữa vùng nội dung, vẫn cuộn được trên màn thấp/mobile.

Tọa độ **chưa được chốt để triển khai/thu thập**. Đề xuất: chỉ xin quyền một lần khi gửi yêu cầu nếu nhà trường chọn dùng; lấy tọa độ kèm độ chính xác và thời điểm, so khoảng cách đến điểm trường cùng bán kính có dung sai, không so tọa độ bằng nhau. Thiết bị có thể dùng GPS/Wi-Fi/IP nên kết quả khác nhau; có thể từ chối quyền, sai số lớn, không có GPS hoặc bị giả mạo. Chỉ là tín hiệu tham khảo cho giáo viên, không tự kết luận gian lận hoặc tự chặn học sinh. Không theo dõi liên tục; cần chốt mục đích, thời hạn lưu, ai xem và phương án khi không lấy được vị trí trước khi làm.

Tài liệu 04/09/15/37 và thông báo cũ cấm vào trễ là lịch sử trước xác nhận này. Phạm vi hiện tại: API thật cho duyệt vào trễ; prototype không được giả báo đã lưu quyết định vào backend. Kết quả nghiệm thu bổ sung sau kiểm thử.

## Triển khai và kiểm chứng

- Migration `014_late_admissions.sql`: lưu yêu cầu/quyết định/người duyệt/thời điểm; ghi bị chặn khi năm học đã khóa. Pending không tạo participant. Không thêm trường tọa độ hoặc permission trình duyệt.
- `POST /sessions/join` nhận yêu cầu hợp lệ trong giờ thi; endpoint cũ giữ response `{id}`. `GET /sessions/:id` và SSE chỉ trả trạng thái tối thiểu của chính học sinh đang chờ/từ chối, không trả đề/đáp án/roster. Yêu cầu quá giờ có trạng thái hiển thị EXPIRED dù row lịch sử vẫn giữ nguyên quyết định gốc.
- `POST /sessions/:id/admissions/:student/approve|reject` và action tương ứng trong `/test-plans/:id/rooms/:room`: chỉ chủ phiên có phân công giáo viên hợp lệ. Lock cùng row phiên để serialize với đóng/hết giờ/quyết định khác; lúc duyệt kiểm lại tài khoản và phạm vi lớp hiện tại. Không reset `started_at/end_at`. Có audit yêu cầu và quyết định.
- `GET /sessions/current`: chỉ trả phiên đang chờ/đang thi còn giờ mà chưa nộp, hoặc yêu cầu vào trễ PENDING còn hiệu lực. Màn nhập mã làm mới mỗi 5 giây và khi lấy lại focus; nút tiếp tục không đại diện quyền vào đề. Server vẫn kiểm quyền khi mở phòng.
- **59 top-level BE tests, 0 skip; 100 FE tests; TS/Vite và Docker build qua.** Race detector Linux qua các test vào trễ, gồm quyết định đồng thời. Negative cases: tự duyệt, giáo viên không phải chủ phiên, học sinh khác lớp, đọc yêu cầu người khác, đang chờ gửi đáp án/nộp bài, tài khoản đã khóa, hết giờ/đóng phòng, duyệt lặp và ghi đè quyết định từ chối. Deadline giữ nguyên; nộp xong không còn current session.
- Browser API thật trên DB review riêng: hs02 vào đúng giờ bằng HTTP, giáo viên bắt đầu, hs01 nhập mã qua Chrome và thấy màn chờ; giáo viên nhận yêu cầu rồi duyệt trên in-app browser; hs01 nhận đề qua SSE với đồng hồ còn khoảng 14 phút thay vì khởi động lại 15 phút. Nộp 1/15 → màn hoàn tất căn giữa → về nhập mã không còn nút tiếp tục dù phiên lớp vẫn đang chạy. Bộ kiểm tra trước đó giữ nguyên kết quả/điểm.
- Đã xem desktop 1366×768 và mobile 390×844 ở trạng thái chờ duyệt/đã nộp, form nhập mã không còn nút thừa, và giải thích tỷ lệ tiến bộ trên desktop. Bằng chứng trong `data/review/`, không push ảnh hoặc mật khẩu. Chưa nghiệm thu thiết bị di động thật, zoom 200%, tải 50 người hoặc định vị.

Tham khảo đề xuất vị trí: [W3C Geolocation](https://www.w3.org/TR/geolocation/) — API cần quyền người dùng, có `accuracy` theo mét và không bảo đảm trả đúng vị trí thật. Dùng vùng trường kèm mức sai số/độ cũ, không dùng tọa độ giống tuyệt đối hoặc dùng vị trí làm bằng chứng danh tính. Bán kính cụ thể phải đo tại trường trước, chưa tự chốt một con số.

Nếu triển khai sau này, hiển thị ba mức ước tính: trong vùng, ngoài vùng, chưa đủ chính xác. Sai số lớn hoặc vùng sai số cắt ranh giới trường phải là chưa xác định, không cộng sai số lớn để tự cho qua. Không có quyền/vị trí thì dùng xác minh thủ công của giáo viên; địa điểm không xác thực được ai đang làm bài.

## Phản hồi lưu đáp án và thông tin giám sát — 22/10/2026

Theo xác nhận tiếp theo của người dùng, cột thông tin có thứ tự: lưới câu hỏi → trạng thái lưu bài → thông tin giám sát → trợ lí AI. Trạng thái lưu nằm ngoài vùng cuộn câu hỏi trên desktop. `ExamSaveStatus` phân biệt chưa chọn, đang lưu, đã lưu, còn đáp án chưa lưu và kết nối gián đoạn bằng chữ/icon/màu; không dùng từ “server” cho học sinh. Chỉ báo đã lưu khi không còn yêu cầu đang gửi hoặc đáp án chờ xác nhận; dữ liệu xem thử không báo lưu backend. Nút thử lưu lại dùng cùng hàng đợi với tự lưu; một yêu cầu cũ hoàn tất không được tắt trạng thái đang lưu của yêu cầu mới hơn. Mobile để trạng thái trong luồng đọc tự nhiên, không ghim thêm hộp lên header đang sticky. Lời động viên gọn và không có footer khóa AI lặp lại; khi thông tin vượt chiều cao, cột thông tin cuộn tự nhiên thay vì ô động viên nhỏ có cuộn lồng.

Lời nhắc cố định chuyển thành mục xanh nhẹ có thể mở rộng “Giám sát phòng kiểm tra”, tách khỏi trợ lí AI và trạng thái lưu. Đây là quy tắc ghi nhận chuyển tab/kết nối để giáo viên xem xét, không phải sự kiện vừa xảy ra hoặc kết luận gian lận. Không bổ sung thu thập dữ liệu hay thay đổi quyền server; exam vẫn không mount chat tương tác.

Kiểm chứng: 104 FE tests/21 files và Docker build (gồm TS/Vite) qua. Browser API thật với học sinh tổng hợp trên review DB: chưa chọn → chọn/lưu 1/15 → tạm dừng riêng API review → chọn thêm câu, báo kết nối gián đoạn và 1 đáp án chưa lưu → khởi động API → còn cảnh báo chưa lưu → thử lưu lại → đang lưu → đã lưu 2/15. Tải lại trang và mở lại phòng khôi phục đủ 2 đáp án. API review đã được khởi động lại khỏe mạnh.

Đã xem desktop 1366×768, màn thấp 1280×720 (mở thông tin giám sát), mobile 390×844; sửa lỗi hộp lưu sticky che nội dung mobile được phát hiện khi xem ảnh. Ảnh bằng chứng trong `data/review/save-status-*.png`, gitignored. Chưa kiểm tra trên điện thoại thật, trình đọc màn hình hoặc zoom 200%; chưa kiểm tải nhiều người. Không gọi AI trả phí hoặc deploy public.

## Card giám sát và chi tiết học sinh — 22/10/2026

Modal chi tiết giới hạn 640px, chia summary và lịch sử bằng khoảng cách 24px/đường phân cách; tên/mã ở gần avatar và trạng thái nộp/lưu thành hai badge. Timeline dùng đường dọc liên tục/dot, các hàng ngắn gọn. Chỉ TAB_BLUR, FULLSCREEN_EXIT, DISCONNECTED dùng dot/nền/icon hổ phách để nhắc giáo viên xem xét; sự kiện quay lại vẫn giữ màu trung tính. Không đổi định nghĩa sự kiện hoặc kết luận vi phạm.

Card có bóng nhẹ, viền khi hover/focus; số sự kiện cần xem xét là badge có icon và vẫn hiển thị sau khi nộp. Chỉ sự kiện cần xem xét mới kích hoạt hiệu ứng viền ngắn (reduced-motion giữ outline tĩnh), không dùng hiệu ứng cảnh báo cho sự kiện quay lại bình thường. Không hiển thị “0 sự kiện đã ghi nhận” khi chỉ có sự kiện quay lại. Chế độ trình chiếu tiếp tục ẩn chi tiết giám sát.

104 FE tests và Docker build qua. Browser review với dữ liệu tổng hợp: xem card có sự kiện, modal khi đang làm/đã nộp và timeline có cả rời/quay lại; nộp bài thật cập nhật card và badge lịch sử vẫn giữ. Đã xem 1366×768, 1280×720 và 390×844; ảnh `data/review/student-detail-*.png`, `student-card-highlight.png` chỉ local. Chưa kiểm trên thiết bị di động thật hoặc danh sách hàng trăm sự kiện.

## Blackbox bổ sung và độ tách lớp card — 22/10/2026

Tinh chỉnh đồng hồ theo mẫu cũ: icon và số nằm trong hai cột vừa nội dung, cả cụm căn giữa (không để grid auto kéo icon dạt trái); số 30px desktop/26px mobile, line-height 1.2. Giữ mã giữa và nút thu bài dưới đồng hồ. Build và browser desktop/mobile qua; ảnh `data/review/clock-alignment-desktop.png`.

Bố cục đồng hồ/thu bài (xác nhận mới thay cách xếp ngang trước đó): header desktop chia ba vùng với hai cột ngoài bằng nhau để mã tham gia luôn ở giữa thật; thông tin bài bên trái, đồng hồ và thu bài xếp dọc bên phải, cùng chiều rộng 180px. Mã tham gia dùng nền xanh nhẹ để tạo điểm nhấn trong card trắng; giữ khoảng cách gọn và không thêm nội dung lấp chỗ trống. Mobile đưa thông tin bài lên hàng đầu, mã và cụm đồng hồ/thu bài ở hai cột phía dưới. Trình chiếu chỉ hiện đồng hồ, không hiện nút thu bài. Build qua, đã xem 1366×768/1280×720/390×844; trước đó đã kiểm mở/hủy xác nhận thu bài, logic không đổi ở lần sửa CSS này. Dùng phiên review mới 30 phút vì phiên kiểm thử trước đã hết giờ; không kéo dài deadline phiên cũ. Ảnh mới `data/review/centered-room-header-*.png`.

Theo phản hồi mới, khung đầu giám sát và card chưa vào phòng dùng nền trắng/viền rõ, bóng nhẹ để tách khỏi nền xanh trang. Card đã nộp/cần chú ý vẫn có màu trạng thái. Icon hoàn tất nộp bài nằm trong container xanh lá nhạt bo góc 80px, đã xem desktop/mobile và build qua.

Blackbox phát hiện lỗi “Mở phòng” và “Quản lý kiểm tra” ở Tổng quan lớp điều hướng sang màn soạn bộ câu hỏi. Đã sửa lối tắt `test-room` với session ID riêng (không nhầm ID bộ câu hỏi); TestWorkspace tìm đúng plan/room trong danh sách được API cho phép. Không tìm thấy thì báo lỗi dễ hiểu, không tự tạo bài mới. “Quản lý kiểm tra” mở danh sách bài kiểm tra. Quay về hồ sơ/danh sách giữ menu Kiểm tra và breadcrumb tương ứng; focus layout chỉ bật khi đang ở phòng.

Đã thử trên review local: Tổng quan → Mở phòng đúng phiên → bộ lọc đã nộp → tìm không có kết quả → xóa filter → bật/tắt trình chiếu (ẩn sự kiện/mã học sinh/tiến độ cá nhân) → mở xác nhận thu bài → Quay lại (không đổi phiên) → hồ sơ bài kiểm tra; xác nhận menu Kiểm tra aria-current=page, breadcrumb đúng và nút Quản lý kiểm tra mở đúng danh sách. Đã xem nền card tại desktop 1366×768/1280×720 và mobile 390×844; ảnh `data/review/monitoring-white-cards-*.png`. 104 FE tests và Docker build qua. Chưa kiểm toàn bộ module ngoài luồng kiểm tra, điện thoại thật hoặc tải đồng thời; đây là kiểm thử chức năng/hiển thị, không thay kiểm thử tải và bảo mật.
