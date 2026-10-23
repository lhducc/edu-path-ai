# Không gian tri thức bộ môn — quyết định 22/10/2026

**Cập nhật 23/10:** [49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md](49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md) thay quy tắc quyền tổ trưởng, cách tổ chức phần học và cập nhật nghiệm thu browser. Trạng thái bị chặn browser bên dưới là checkpoint cũ, đã xử lý bằng tab HTTP mới theo yêu cầu người dùng.

Người dùng đã duyệt triển khai trên màn Học liệu & chương trình hiện có. Quyết định này thay quy tắc cũ “Subject Head tự quản lý và xuất bản” ở AGENTS mục 2.6 và docs 03/20.

- Mỗi người một tài khoản. Giáo viên đúng môn/khối xem bản xuất bản và thông tin biên soạn. Admin cấp thêm quyền biên soạn/duyệt theo môn/khối; người phụ trách môn hiện có được giữ quyền soạn, không mặc nhiên duyệt. Admin có quyền thiết kế khung và duyệt trong trường.
- Admin quản lý chủ đề → bài → phần học. Đơn vị kiến thức để đánh giá vẫn tách khỏi phần học; không xóa ID đã được câu hỏi tham chiếu khi đổi cấu trúc.
- Mỗi bài có nhiều tài liệu. Có tài liệu dùng chung môn/khối (thuật ngữ), đưa vào tìm kiếm có giới hạn cùng phạm vi. Trang PDF/trang in được lưu tách biệt cho nội dung biên soạn mới.
- Mỗi tài liệu có các phiên bản độc lập. Nháp/đã xử lý → gửi duyệt → xuất bản hoặc trả về. Phiên bản mới không thay bản đang học cho đến khi được duyệt; chỉ thay phiên bản cũ của cùng tài liệu, không lưu trữ toàn bộ các tài liệu khác cùng môn như luồng cũ.
- Giáo viên chỉ xem không được thấy nháp; người soạn/người duyệt trong phạm vi được xem bản nháp. Ghi tác giả, người sửa, người gửi duyệt, người duyệt và audit.
- Tải PDF không tự gọi model hoặc xử lý trả phí. Có thể nhập bản đối chiếu văn bản theo trang/phần để kiểm tra và duyệt; OCR/vision trả phí vẫn cần thao tác/phê duyệt riêng. Không tự nhập/xuất bản toàn sách hoặc giả hoàn thành đọc sách scan.
- Học sinh chỉ đọc phần đã xuất bản, không khóa học theo thứ tự. Trạng thái chuẩn bị học liệu của giáo viên tách khỏi tiến độ học sinh.

## Bản triển khai local — 23/10/2026

- Migration 017 đã áp dụng trên database review riêng; bản React build + Go API chạy tại `http://127.0.0.1:5177/`. Giữ nguyên volume, không push/deploy công khai. AI trả phí tắt, ngân sách review bằng 0.
- Admin mở **Học liệu & chương trình**, chọn môn/khối, tạo/sửa chủ đề, bài và các phần. **Phân quyền biên soạn & duyệt** dùng tài khoản cá nhân thuộc phạm vi được phân công. Không tự cấp thêm quyền cho giáo viên hiện có.
- Người biên soạn mở bài hoặc tài liệu dùng chung → thêm PDF → nhập thông tin nguồn → trích chữ từ PDF có lớp chữ hoặc nhập nội dung đã đối chiếu → gắn trang PDF/trang in/phần → lưu → gửi duyệt. Có sửa thông tin tài liệu và lịch sử thao tác.
- Người duyệt xem bản gửi duyệt, mở PDF gốc để đối chiếu, xuất bản hoặc trả về kèm ghi chú. Giáo viên chỉ xem không thấy nháp. Học sinh chỉ nhận các đoạn đang xuất bản, nhóm theo phần học và nguồn thuật ngữ chung.
- Tạo phiên bản mới sao chép nguồn và nội dung sang nháp độc lập. Bản đang học vẫn dùng được; lúc xuất bản chỉ thay bản trước của cùng tài liệu. Có kiểm tra revision để tránh ghi đè nội dung hoặc thông tin từ màn đang mở cũ.

## Kiểm chứng

- `go test ./... -count=1`: toàn bộ backend/domain/HTTP tests qua với PostgreSQL local. Hai integration tests mới kiểm tra quyền biên soạn/duyệt rõ ràng, nháp không lộ, ràng buộc trạng thái, xung đột bản sửa, bản đang xuất bản giữ nguyên, nhiều nguồn độc lập, thu hồi quyền và thuật ngữ đúng môn/khối/trang.
- FE: 104/104 tests qua; TypeScript/Vite build và Docker build qua. Vite còn cảnh báo bundle JS lớn hơn 500 kB, chưa tách bundle trong thay đổi này.
- HTTP smoke trên review thật: admin có view/review/structure nhưng không tự có edit; `demo.gv` chỉ view. Endpoint workspace hoạt động với runtime DB role hạn chế sau migration.
- **Chưa nghiệm thu thị giác desktop/mobile:** tab IAB đang là trang lỗi `data:` và công cụ từ chối quan sát do URL policy. Người dùng báo đã mở lại nhưng inventory vẫn ghi tab lỗi. Không dùng browser khác hoặc kỹ thuật khác để vượt chặn; cần mở lại được tab HTTP trước khi chụp ảnh/nghiệm thu bố cục. Build thành công không thay cho visual acceptance.

## Giới hạn còn lại

- Chưa nhập/xuất bản sách thật, chưa tạo toàn bộ 6 chủ đề/17 bài và chưa nạp danh sách hai lớp khách hàng. Dữ liệu review là dữ liệu tổng hợp.
- Chỉ trích được chữ có sẵn trong PDF bằng Poppler; ảnh/bảng cần bản mô tả đã đối chiếu. PDF scan báo cần đọc ảnh, không âm thầm gọi OCR/vision tính phí. Chưa nghiệm thu chất lượng trích PDF thật qua UI.
- Khi chưa cấu hình Gemini embeddings, nội dung được duyệt dùng đường tìm kiếm văn bản có lọc phạm vi hiện có. Không tuyên bố đã embedding toàn sách. Biên soạn tay không gọi embedding; nếu bật cấu hình yêu cầu vector thì phải bổ sung bước embedding có kiểm soát chi phí trước khi xuất bản nguồn đó.
- Không xóa ID phần/đơn vị kiến thức đã dùng; form hiện hỗ trợ thêm/sửa, chưa có thao tác xóa khung. Các câu hỏi và đánh giá cũ giữ tham chiếu.
