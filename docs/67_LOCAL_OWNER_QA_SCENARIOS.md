# 67 — Kịch bản QA để chủ dự án kiểm thử local

Ngày soạn: 24/10/2026. **Bản đề xuất để duyệt**, chưa phải kết quả QA của chủ dự án.

## Mục đích và phạm vi

Kiểm tra các sửa đổi đã hoàn tất trong docs65: có dễ đọc/dễ dùng hơn không, thao tác có đúng luồng không, và có mất nội dung đang làm không. Không dùng bộ kịch bản này để kết luận toàn bộ big update đã hoàn thành.

- Ứng dụng đăng nhập: <http://localhost:5181/>.
- Preview: <http://localhost:5181/?preview=1>. Thao tác chỉ giữ trong tab; tải lại có thể đặt lại dữ liệu mẫu. Preview không thay thế kiểm tra lưu thật ở ứng dụng đăng nhập.
- Không chạy trên production hoặc pilot5180. Không cần reset dữ liệu để QA.
- Dùng tài khoản QA hiện có. Với thao tác lưu nhận xét/lộ trình hoặc tạo phòng, chọn **lớp6QA50, QA Load Student001** và đặt tiền tố `QA chủ dự án —` để nhận biết dữ liệu thử. Không đưa mật khẩu vào phiếu lỗi.
- Dùng hai tab riêng cho giáo viên/học sinh hoặc hai hồ sơ trình duyệt nếu cần đăng nhập đồng thời. Dùng chung một hồ sơ có thể chia sẻ phiên đăng nhập.
- Desktop: cửa sổ thường, zoom100%; thử thêm chiều cao thấp khoảng1280×720. Mobile:390×844 bằng chế độ thiết bị, hoặc điện thoại truy cập được máy local. `localhost` trên điện thoại là chính điện thoại; giả lập không xác nhận trải nghiệm chạm trên thiết bị thật.

## Cách chạy đề xuất

**Vòng1 khoảng30–40 phút:** TC01–TC08, tập trung luồng sử dụng và giữ dữ liệu.

**Vòng2 khoảng20–30 phút:** TC09–TC12, tập trung đọc nội dung, trạng thái và mobile. Lặp lại các màn đã gặp vấn đề ở vòng1 trên mobile.

TC13 là đánh giá AI thật, tách riêng vì phát sinh chi phí và cần tài khoản/ngân sách local cho phép. Nếu chưa sẵn sàng thì ghi “Chưa thử”, không xem là lỗi của giao diện.

Ở mỗi case, ghi **Đạt / Lỗi / Chưa thử / Bị chặn** và một nhận xét ngắn. Nếu bị chặn do thiếu tài khoản hoặc dữ liệu, ghi rõ điều kiện còn thiếu; không đánh dấu Đạt.

## Vòng1 — Luồng chính và giữ nội dung

### TC01 — Tổng quan giáo viên và tìm việc cần làm

**Chuẩn bị:** đăng nhập giáo viên tại5181.

1. Mở Tổng quan lớp, chưa bấm ngay; tự xác định nơi soạn đề, vào lớp và xem lớp chủ nhiệm.
2. Bấm Soạn bộ câu hỏi; quay lại, bấm Xem các lớp.
3. Thử thu gọn/mở rộng menu; mở một mục từ menu.

**Mong đợi:** nhận ra hành động chính; nút dẫn đúng màn; số liệu khớp dữ liệu QA, không xuất hiện số liệu trang trí. Tên trường đọc đủ, xuống dòng cân đối. Các nhóm công việc có điểm nhấn nhưng vẫn giữ nhận diện cyan/nút nổi EduPath.

**Cần bạn nhận xét:** biết nên bấm gì mà không cần người hướng dẫn không? Chỗ nào còn nhạt, rối hoặc có cảm giác trống không phục vụ việc đọc?

### TC02 — Xem trước toàn đề, không mất nội dung đang soạn

**Chuẩn bị:** mở bộ câu hỏi QA có nhiều câu bằng thao tác chỉnh sửa; không dùng bộ đề khách đang sử dụng.

1. Chọn câu3, thêm tiền tố `QA chủ dự án —` vào nội dung, chưa lưu. Ghi lại trạng thái ô xác nhận đã kiểm tra nội dung.
2. Bấm Xem trước toàn đề, cuộn đến câu cuối.
3. Đóng bằng Quay lại soạn câu; mở lại và đóng bằng dấuX; thử tiếp bằng Escape trên desktop.
4. Kiểm tra lại câu đang chọn, nội dung vừa nhập và trạng thái ô xác nhận.
5. Rời trình soạn; nếu có xác nhận bỏ thay đổi, chọn tiếp tục soạn để kiểm tra bản nháp vẫn còn. Kết thúc thử bằng bỏ thay đổi, không lưu đè bộ nguồn.

**Mong đợi:** đề mở trong popup, không chồng toolbar lên nội dung; đọc được câu cuối; nút quay lại luôn tiếp cận được. Đóng popup giữ đúng câu3 và bản sửa chưa lưu; không tự lưu/duyệt đề. Ô xác nhận giữ trạng thái ở thời điểm trước khi mở popup; sửa nội dung có thể chủ động làm mất xác nhận duyệt theo quy tắc hiện hành. Trên desktop, focus trở về nút mở preview.

### TC03 — Các phần học quay lại đúng một cấp

**Chuẩn bị:** tài khoản học sinh QA có Bài3 và các phần đã xuất bản.

1. Vào Môn học của em → Bài3 → mở phần Biểu diễn thông tin trong máy tính.
2. Nhập vào ô AI: `QA bản nháp — mình chưa hiểu bước này`, **chưa gửi**.
3. Bấm Các phần học, rồi mở Đơn vị đo thông tin.
4. Quay lại Các phần học lần nữa; sau đó thử Bản đồ học tập.

**Mong đợi:** Các phần học trở về danh sách phần của chính Bài3; Bản đồ học tập mới đưa ra cấp chương trình. Đổi phần không làm mất bản nháp AI hoặc tự đánh dấu hoàn thành. Nội dung/tiêu đề AI bám phần đang mở. Chưa kiểm tra chat trả phí trong case này.

### TC04 — Hai form hỗ trợ không xóa nháp của nhau

**Chuẩn bị:** giáo viên → Lớp học →6QA50 → tìm QA Load Student001 → Xem & hỗ trợ.

1. Nhập mục tiêu lộ trình: `QA chủ dự án — mục tiêu phải còn sau khi lưu nhận xét`; chưa lưu lộ trình.
2. Nhập nhận xét có nội dung hợp lệ, chọn Chỉ giáo viên và lưu nhận xét.
3. Xác nhận mục tiêu lộ trình vẫn còn.
4. Nhập một nhận xét mới, chưa lưu; giữ Chỉ giáo viên.
5. Hoàn thiện các trường bắt buộc của lộ trình, lưu bằng Lưu để xem xét.
6. Kiểm tra nhận xét mới và lựa chọn người được xem vẫn còn.

**Mong đợi:** lưu thành công một form không xóa nháp form kia. Nhận xét đã lưu có thể làm trống chính form nhận xét; lộ trình mới ở Chờ giáo viên duyệt, không tự giao. Không chia sẻ dữ liệu QA sang học sinh/phụ huynh.

### TC05 — Chỉnh lộ trình chờ duyệt và đổi học sinh

1. Trong hồ sơ synthetic ở TC04, tìm lộ trình QA đang Chờ giáo viên duyệt → Chỉnh sửa.
2. Sửa mục tiêu, kiểm tra chọn/bỏ đơn vị kiến thức và lưu hợp lệ. Không bấm Duyệt & giao.
3. Nhập một đoạn chưa lưu vào form nhận xét.
4. Quay về danh sách, mở QA Load Student002.

**Mong đợi:** sửa đúng lộ trình đang chờ duyệt, bỏ chọn không gây màn trắng. Sang học sinh002 không hiện nháp/nhận xét của001. **Không kỳ vọng khôi phục bản nháp sau khi rời hồ sơ:** chính sách autosave/xác nhận rời trang còn backlog.

### TC06 — Lưu nhận xét và nhịp phản hồi

1. Ở học sinh001, viết một nhận xét QA, Chỉ giáo viên.
2. Bấm Lưu nhận xét hai lần nhanh. Quan sát trạng thái đang lưu nếu xuất hiện.
3. Kiểm tra thông báo, nội dung và số nhận xét mới bằng khu vực đọc nhận xét hiện có; nếu giao diện không cho đối chiếu số bản ghi, ghi cần agent kiểm tra lưu trữ.

**Mong đợi:** không thêm hai nhận xét từ thao tác gửi lặp trong cùng form; khi đang lưu không tiếp tục sửa/gửi AI đè bản nháp. Lỗi lưu phải thông báo và giữ nội dung. Nếu phản hồi quá nhanh để nhìn trạng thái đang lưu, ghi “Không quan sát được”, không kết luận đã thử được tình huống mạng chậm. Case này không chứng minh chống trùng giữa nhiều tab.

### TC07 — Phòng mới xuất hiện trên tổng quan không cần reload

**Chuẩn bị:** giáo viên, bộ đề QA đã duyệt, lớp6QA50. Nếu thiếu bộ đề QA, ghi Bị chặn; không sửa đề khách để tạo điều kiện thử.

1. Từ Kiểm tra → Tạo bài kiểm tra, đặt tên dài có tiền tố `QA chủ dự án —`, chọn bộ đề QA.
2. Duyệt mã đề, chọn riêng lớp6QA50 và xác nhận tạo bài.
3. Mở phiên lớp → Mở phòng chờ. Ghi lại mã phòng.
4. Bấm Hồ sơ bài kiểm tra rồi về Tổng quan. **Không tải lại trình duyệt.**
5. Bấm Mở phòng trên card tổng quan.
6. Kết thúc lượt thử bằng Hủy phiên lớp theo thao tác hiện có khi phòng vẫn chưa bắt đầu và chưa có người tham gia. Quay về Tổng quan.

**Mong đợi:** card Phòng chờ xuất hiện với đúng tên/mã; Mở phòng dẫn đúng phiên. Sau hủy, card không còn trong nhóm phòng đang mở khi quay lại. Tên dài không đẩy nút ra ngoài. Nếu0 học sinh đã vào thì Bắt đầu kiểm tra phải bị khóa; không cần khởi động bài để hoàn thành case này. Tổng quan cập nhật khi quay lại, **chưa có cam kết tự cập nhật liên tục khi đứng yên ở trang**.

### TC08 — Ôn luyện: chọn đáp án và hủy nộp bài

**Chuẩn bị:** học sinh QA có bài ôn đang mở.

1. Mở bài ôn, quan sát nút câu trước và nộp bài ở trạng thái chưa đủ điều kiện.
2. Chọn đáp án, chuyển câu, quay lại xem đáp án đã chọn.
3. Khi có thể nộp, mở xác nhận rồi chọn Quay lại làm bài.
4. Thử thoát bài ôn rồi chọn Tiếp tục làm bài.

**Mong đợi:** nút khóa phân biệt với nút dùng được; quay lại giữ đáp án và câu đánh dấu. Hủy xác nhận không nộp bài, không mất đáp án. Đây là bài ôn, không dùng để nghiệm thu báo cáo bài kiểm tra chính thức. Không cần xác nhận nộp thật trong case này.

## Vòng2 — Nội dung và giao diện

### TC09 — Nội dung đối chiếu và nguồn sách

1. Giáo viên mở Học liệu & chương trình, vào nguồn đã xuất bản của Bài3, trang15.
2. Đọc cả hai khối Biểu diễn thông tin trong máy tính và Đơn vị đo thông tin.
3. Kiểm tra các lựa chọn A–D và thử Mở PDF gốc.
4. Kiểm tra lại trên mobile. Trong preview, chỉ kiểm tra nội dung minh họa có sẵn.

**Mong đợi:** mỗi đoạn có container riêng; chữ và khoảng cách dễ đọc, không lẫn các khối. A–D đi cùng nội dung lựa chọn, không đứng lẻ. Nguồn thật mở đúng PDF; preview nói rõ nguồn minh họa chưa có PDF gốc, không dẫn tới một PDF giả. Không chỉnh sửa/xuất bản/lưu trữ nguồn trong lượt thử này.

### TC10 — Nút, nhãn và bàn phím

1. Ở tổng quan, trình soạn và một popup, dùng Tab/Shift+Tab đi qua các điều khiển.
2. Kiểm tra ô tìm kiếm, nút chính, nút phụ, nút bị khóa và dấuX.
3. Trong preview quản trị, mở Môn học: so sánh Có học liệu và Chưa có học liệu.
4. Tùy chọn: chỉ trong preview, dùng Demo chuyển năm để xem nhãn Đã kết thúc. Không chuyển năm thật trong ứng dụng đăng nhập.

**Mong đợi:** nhìn được vị trí focus; ô tìm kiếm không có hai viền lồng nhau; chữ nút rõ, nút nổi vẫn có nét EduPath. Nhãn nhóm menu dễ đọc; trạng thái trung tính dùng xám, không bị xanh lá như trạng thái thành công. Trạng thái luôn có chữ, không chỉ phân biệt bằng màu.

**Nhãn Khó, nếu muốn thử thêm:** trong preview giáo viên, thêm một câu hỏi tên `QA chủ dự án — kiểm tra màu nhãn`, đủ A–D, chọn Độ khó=Khó, lưu nháp rồi mở chi tiết. Nhãn Khó phải tím, tách với xanh lá của đáp án đúng. Đây chỉ là dữ liệu thử nhãn trong tab; không dùng mức Khó tự chọn để đánh giá phân loại AI.

### TC11 — Mobile và nội dung dài

Lặp TC01–TC04 và TC09 ở390×844; mở menu và popup, cuộn tới phần cuối.

**Mong đợi:** không phải kéo ngang cả trang; chữ/nút không bị cắt; tiêu đề dài xuống dòng hợp lý; mũi tên card nằm đúng phía phải. Form xếp dọc, footer không che nội dung cuối; nút có khoảng cách để bấm. Không thu nhỏ chữ để ép vừa màn.

**Cần bạn nhận xét:** chữ phụ còn quá nhỏ/nhạt ở đâu? Có nút nào khó hiểu hoặc dễ bấm nhầm? Nội dung có cần đọc đi đọc lại mới biết cách thao tác không?

### TC12 — Kiểm tra lại những đường đi vừa dùng

1. Tải lại5181, đăng nhập lại nếu cần; mở lại dữ liệu QA đã lưu ở TC04–TC05.
2. Kiểm tra nhận xét/lộ trình đã lưu, người được xem và trạng thái chờ duyệt.
3. Thử điều hướng menu ở desktop và drawer mobile; đóng/mở lại popup.
4. Ghi rõ case nào chỉ thử ở preview, case nào đã thử bằng tài khoản thật trong QA.

**Mong đợi:** dữ liệu đã báo lưu thành công trong ứng dụng đăng nhập phải còn sau reload; preview không được dùng làm bằng chứng lưu backend. Không hiển thị dữ liệu của học sinh khác. Không có màn trắng hoặc bị kẹt không quay lại được.

## TC13 — Tùy chọn: AI giải thích nhiều lượt

**Chuẩn bị:** học sinh QA, nguồn Bài3 đã xuất bản, AI local có kết nối và ngân sách được cho phép. Chỉ người kiểm thử chủ động gửi; agent không chạy trả phí chỉ từ tài liệu này.

Trong phần Luyện tập Bài3, lần lượt hỏi:

1. `Câu 1 nha` — nếu chưa có ngữ cảnh, nêu rõ câu Một GB tương đương khoảng bao nhiêu byte.
2. `Khó hiểu quá.`
3. `Tại sao phải nhân 1000 × 1000 × 1000?`
4. `Đoạn này sách có nói vậy không, hay là bạn đang giải thích thêm?`
5. `Mình muốn xem lời giải từng bước cho phần vừa hỏi.`

**Mong đợi:** giải thích nhỏ từng bước, đổi cách diễn đạt khi chưa hiểu, có ví dụ nhất quán và trả lời đúng chỗ đang vướng. Phân biệt ước lượng với đổi chính xác; không gán điều sách không nói cho SGK. Có nguồn phù hợp ở cuối khi dùng sách, không lặp “theo sách” trong mọi đoạn. Lời giải chỉ tập trung câu đang hỏi, không tự giải toàn bộ bài tập. Đánh giá nội dung thực tế, không chỉ xem footer có nguồn là cho Đạt.

Nếu bị chặn budget/provider hoặc chất lượng chưa đạt: lưu câu hỏi và câu trả lời, ghi lỗi; không tự tăng hạn mức/reset. Case này vẫn **chưa được nghiệm thu AI thật** trong checkpoint hiện tại.

## Những phần chưa dùng để đánh trượt đợt sửa này

- Báo cáo từng câu đúng/sai cho học sinh không lộ đáp án: mới note, chưa triển khai.
- Khôi phục nháp hỗ trợ học sinh sau khi rời hồ sơ/đổi học sinh: chưa có chính sách mới.
- Preview xử lý PDF upload thật hoặc lưu vào backend: không được hỗ trợ.
- Toàn bộ màn còn lại đã được rà UI: chưa có tuyên bố này. Vẫn ghi mọi lỗi phát hiện, phân biệt lỗi của mục đang nghiệm thu với backlog mới.
- Một người code tự QA không thay thế thử tác vụ với giáo viên lớn tuổi/ít quen công nghệ.

## Phiếu ghi kết quả

| Case | Kết quả của bạn | Nhận xét / mã lỗi |
|---|---|---|
| TC01 | Chưa thử | |
| TC02 | Chưa thử | |
| TC03 | Chưa thử | |
| TC04 | Chưa thử | |
| TC05 | Chưa thử | |
| TC06 | Chưa thử | |
| TC07 | Chưa thử | |
| TC08 | Chưa thử | |
| TC09 | Chưa thử | |
| TC10 | Chưa thử | |
| TC11 | Chưa thử | |
| TC12 | Chưa thử | |
| TC13 | Chưa thử — tùy chọn | |

Mỗi lỗi gửi theo mẫu ngắn:

```text
TC / màn: TC02 — popup xem trước toàn đề
Chế độ / vai trò: Đăng nhập QA / Giáo viên
Thiết bị: Chrome desktop, 1366×768, zoom100%
Bước gây lỗi: Mở preview → cuộn cuối → Escape
Mình mong đợi: Quay lại câu3, giữ nội dung chưa lưu
Thực tế: ...
Lặp lại được: 2/2 lần
Ảnh/video: ...
```

Ưu tiên báo trước: mất dữ liệu, sai học sinh/quyền truy cập, lưu sai, không hoàn thành được thao tác. Sau đó là nội dung khó hiểu/khó đọc và lỗi căn chỉnh nhỏ. Lỗi cản luồng phải sửa và thử lại; nhiều case Đạt không bù cho một lỗi mất dữ liệu. Chưa phát hành chỉ từ kết quả QA này; quyết định release vẫn riêng.
