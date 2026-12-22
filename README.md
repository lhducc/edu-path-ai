<p align="center">
  <a href="https://edupath-ai.id.vn/?preview=1">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/readme/cover.png" />
      <img src="docs/assets/readme/cover.gif" width="100%" alt="EduPath AI — Trợ lí AI đồng hành trong từng bài học. Dành cho học sinh trung học cơ sở." />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://edupath-ai.id.vn/?preview=1"><strong>Trải nghiệm bản demo</strong></a> &nbsp; · &nbsp;
  <a href="https://edupath-ai.id.vn/">Đăng nhập</a> &nbsp; · &nbsp;
  <a href="#dành-cho-lập-trình-viên">Dành cho lập trình viên</a>
</p>

**EduPath AI** giúp học sinh THCS tự học với trợ lí AI ngay bên cạnh bài học. Các em có thể hỏi về phần đang đọc, yêu cầu một ví dụ dễ hiểu hoặc nhờ AI đặt câu hỏi để tự kiểm tra. Trợ lí dựa trên học liệu nhà trường đã duyệt và chỉ dẫn đến trang sách liên quan để học sinh đọc lại.

## Học cùng AI

Trong bài **Xử lí thông tin** của môn Tin học 6, học sinh có thể chọn *“Giải thích phần này bằng một ví dụ gần gũi nhé.”* Trợ lí dùng tình huống đá phạt đền trong sách để giải thích cách một cầu thủ quan sát thủ môn, chọn góc sút và thực hiện cú đá.

<p align="center">
  <img src="docs/assets/readme/ask.png" width="46%" alt="Trợ lí gợi ý ba cách học với AI gồm xem ví dụ, ôn ý chính và tự kiểm tra." />
  <img src="docs/assets/readme/reply.png" width="46%" alt="Phản hồi mẫu giải thích quá trình xử lí thông tin và dẫn đến trang 9 của sách Tin học 6." />
  <br />
  <sub>Trợ lí AI trong Bài 2 · Tin học 6 · Phản hồi mẫu từ bản demo</sub>
</p>

[**Thử trên EduPath AI**](https://edupath-ai.id.vn/?preview=1) → Tại trang chủ học sinh, chọn **Hỏi AI trong bài học**, sau đó chọn một câu gợi ý hoặc nhập câu hỏi riêng.

Bản demo dùng phản hồi có sẵn và không gọi dịch vụ AI bên ngoài. Bạn có thể chuyển vai trong cùng một tab. Tải lại trang để khôi phục dữ liệu mẫu.

## Lộ trình ôn tập cho từng học sinh

Sau mỗi bài kiểm tra, EduPath tổng hợp kết quả theo từng phần kiến thức. AI có thể đề xuất nội dung cần ôn dựa trên những câu học sinh làm sai. Giáo viên xem lại, điều chỉnh và duyệt lộ trình trước khi giao.

Trên trang học tập, học sinh có thể mở lại bài liên quan, luyện tập theo từng bước và làm bài đánh giá lại. Tiến độ đọc bài và kết quả kiểm tra được hiển thị riêng để các em theo dõi quá trình học của mình.

![Lộ trình ôn tập, bài học và tiến độ của học sinh lớp 6](docs/assets/readme/learning.png)

## Công cụ dành cho giáo viên và nhà trường

- **Học liệu** · Tổ chuyên môn quản lý tài liệu theo chương và bài học, duyệt nội dung trước khi công bố cho học sinh và trợ lí AI.
- **Soạn đề** · Giáo viên có thể tự viết câu hỏi hoặc dùng AI tạo bản nháp từ học liệu đã duyệt. Giáo viên chọn và chỉnh sửa câu hỏi trước khi đưa vào đề.
- **Kiểm tra** · Trong giờ kiểm tra chính thức, trợ lí AI được tắt. Hệ thống tự lưu bài làm và chấm điểm theo đáp án.
- **Sổ liên lạc** · Phụ huynh theo dõi kết quả đã công bố và nhận xét của giáo viên qua tài khoản liên kết với con mình.

## Dành cho lập trình viên

Giao diện sử dụng **React, TypeScript và Vite**. Máy chủ **Go** quản lý phân quyền, phiên thi và chấm điểm. **PostgreSQL** lưu dữ liệu học tập, còn **pgvector** hỗ trợ tìm kiếm học liệu.

<details>
<summary><strong>Chạy bản demo trên máy với Node.js 22.12 trở lên</strong></summary>

```sh
cd src/fe
npm ci
npm run dev
```

Mở [127.0.0.1:5173/?preview=1](http://127.0.0.1:5173/?preview=1). Nếu Vite chọn cổng khác, thêm `/?preview=1` vào địa chỉ Vite in ra. Bản demo không cần máy chủ Go, cơ sở dữ liệu hay khóa API.

</details>

[Giao diện](src/fe/) · [Máy chủ](src/be/) · [Cài đặt và kiểm thử](docs/LOCAL_DEVELOPMENT.md) · [Tài liệu dự án](docs/README.md) · [Bảo mật](docs/41_SECURITY_REMEDIATION.md) · [Triển khai](docs/39_VPS_INFRASTRUCTURE.md)
