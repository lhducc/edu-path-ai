# 59 — Góp ý AI và giao diện cần xử lý sau

Owner confirmed 23/10/2026: record these items in the plan; do not implement them as part of the current class-setup patch. Production deployment remains on hold until the owner approves a combined release.

## AI ôn bài: giải thích dễ hiểu và dẫn nguồn trung thực

- Giữ nguồn SGK ở cuối câu trả lời. Không lặp “theo sách”, “đúng theo sách” trong từng đoạn; không để yêu cầu bám nguồn làm mất khả năng giải thích sư phạm.
- Phân biệt nội dung thật sự có trong nguồn, suy luận từ nội dung đó và ví dụ do AI đặt thêm. Không gán cách giải, quy ước hay yêu cầu cho SGK nếu trang được truy xuất không nói như vậy. Câu “sách dặn dùng bội 1000 hay bảng 1024” trong hội thoại là một khẳng định cần kiểm chứng, không phải dữ kiện đã xác nhận.
- Khi học sinh nói chưa hiểu, tìm đúng bước bị vướng và đổi cách diễn đạt; không chỉ lặp lại phép tính. Giải thích vì sao cần từng phép nhân, dùng ví dụ cụ thể, Markdown và một bước kiểm tra ngắn.
- Với câu 1 về GB → B: minh họa từng tầng GB → MB → KB → B, giải thích mỗi tầng chứa bao nhiêu đơn vị nhỏ hơn và vì sao cần ba lần nhân. Dùng dấu ≈ cho ước lượng; phân biệt với quy ước 1024 khi thực sự cần, không đưa hai hệ đổi cùng lúc làm rối người mới.
- Chế độ lời giải từng bước được owner đánh giá tốt: giữ dữ liệu → thao tác → lý do → kết quả → lưu ý. Chỉ giải câu đang hỏi, không tự bung cả bốn câu khi yêu cầu là “phần vừa hỏi”.
- Mỗi ví dụ phải đầy đủ và tự kiểm tra tính nhất quán. Hồi quy trường hợp 6 → 110 (không phải 100), 3 → 011 và 2 → 010; giải thích vì sao hoạt động dùng dãy 0–7.
- Sau khi sửa, kiểm tra hội thoại nhiều lượt: chưa hiểu → hỏi “tại sao” → chất vấn nguồn → lời giải. Không gọi API trả phí chỉ để ghi nhận kế hoạch này.

## Rà soát spacing toàn hệ thống

- Nút sát card cuối bài (ví dụ “Em đã đọc xong”), nhóm nút, khoảng cách nhãn/control, select và thanh điều hướng câu hỏi cần được rà soát cùng một đợt khi đủ quota.
- Dùng quy tắc khoảng cách dùng chung, tránh chồng nội dung do thanh sticky và tránh sửa lẻ bằng margin tùy ý. Kiểm tra desktop/mobile và các trạng thái nội dung dài, rỗng, lỗi.
- Áp dụng đồng nhất preview và ứng dụng đăng nhập. Đây là kế hoạch kiểm tra toàn hệ thống, chưa phải tuyên bố mọi chỗ spacing đã được sửa.

## Xem trước toàn đề

- Chuyển thao tác “Xem trước toàn đề” sang popup/modal đủ rộng để đọc toàn đề và quay lại soạn câu thuận tiện.
- Giữ nguyên câu đang chọn, dữ liệu chưa lưu, đáp án, thanh xác nhận và luồng lưu bộ câu hỏi. Kiểm tra focus, Escape, cuộn nội dung và màn hình nhỏ; không để toolbar che câu hỏi.

## Tổ chức thông tin và phân cấp thị giác toàn hệ thống

- Ngoài màu/độ tương phản đã ghi ở docs54, rà soát cách nhóm dữ liệu, tiêu đề, thông tin phụ, empty state và vị trí hành động.
- Mẫu cần cải thiện: hồ sơ học sinh, tạo lộ trình củng cố và nhận xét giáo viên hiện trải dài, trống, chưa giúp người dùng hiểu thứ tự thao tác. Tổ chức theo công việc, phân biệt dữ kiện học tập, đề xuất AI và nội dung giáo viên xác nhận.
- Không thêm dữ liệu giả hoặc card trang trí để lấp khoảng trắng. Giữ quyền truy cập, phạm vi chia sẻ nhận xét và quyền duyệt của giáo viên.

## Điều kiện nghiệm thu đợt sau

Có danh sách màn đã rà soát, ảnh desktop/mobile ở cả hai chế độ, kiểm tra tương phản/spacing/focus và hồi quy các luồng chính. Chỉ triển khai production sau phê duyệt phát hành riêng.
