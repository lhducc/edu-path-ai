<p align="center">
  <a href="https://edupath-ai.id.vn/?preview=1">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/readme/cover.png" />
      <img src="docs/assets/readme/cover.gif" width="100%" alt="EduPath AI — Dạy học hiệu quả. Theo sát từng bước tiến. Robot đồng hành cùng hai học sinh đọc sách và học trên máy tính bảng." />
    </picture>
  </a>
</p>

<h1 align="center">EduPath AI</h1>

<p align="center"><strong>Nền tảng quản lý dạy học và kiểm tra trực tuyến dành cho trường THCS</strong></p>

<p align="center">
  <a href="https://edupath-ai.id.vn/?preview=1"><strong>Trải nghiệm bản demo</strong></a> &nbsp; · &nbsp;
  <a href="https://edupath-ai.id.vn/">Đăng nhập</a> &nbsp; · &nbsp;
  <a href="#dành-cho-lập-trình-viên">Dành cho lập trình viên</a>
</p>

EduPath AI giúp nhà trường quản lý chương trình, tổ chức kiểm tra và theo dõi tiến bộ của từng học sinh. Giáo viên có thể xem kết quả theo từng phần kiến thức, giao lộ trình ôn tập riêng và đánh giá lại sau khi học sinh hoàn thành.

<p align="center">
  <a href="https://edupath-ai.id.vn/?preview=1">
    <img src="docs/assets/readme/learning.png" width="100%" alt="Trang học tập môn Tin học 6 với lộ trình giáo viên giao, danh sách bài học và tiến độ đọc bài." />
  </a>
  <br />
  <sub>Trang học tập của học sinh · Tin học 6</sub>
</p>

## Công cụ giảng dạy và quản lý lớp học

**Học liệu và chương trình**<br />
Nhà trường phân công giảng dạy theo lớp và môn học. Tổ chuyên môn quản lý tài liệu theo chương, bài học và phiên bản, duyệt nội dung trước khi công bố cho học sinh.

**Ngân hàng câu hỏi và kiểm tra trực tuyến**<br />
Giáo viên có thể tự soạn câu hỏi hoặc dùng AI tạo bản nháp từ học liệu đã duyệt. Thầy cô chọn câu hỏi, mở phòng thi và theo dõi tình trạng làm bài của lớp. Hệ thống tự lưu câu trả lời và chấm điểm theo đáp án.

**Lộ trình ôn tập cá nhân**<br />
Mỗi câu hỏi có thể gắn với một phần kiến thức trong chương trình. Dựa trên kết quả từng học sinh, giáo viên có thể giao bài đọc, bài luyện tập và bài đánh giá lại. Thầy cô duyệt và điều chỉnh các đề xuất của AI trước khi giao.

## Học tập và kết nối gia đình

- **Học sinh** xem bài được giao, theo dõi tiến độ và hỏi trợ lý AI ngay trong bài học. Trợ lý sử dụng học liệu đã công bố và được tắt trong giờ kiểm tra chính thức.
- **Phụ huynh** theo dõi kết quả học tập và nhận xét của giáo viên qua sổ liên lạc điện tử. Mỗi tài khoản chỉ xem được thông tin đã công bố của học sinh được liên kết.

## Trải nghiệm EduPath AI

[Bản demo Tin học 6](https://edupath-ai.id.vn/?preview=1) cho phép chuyển giữa các vai trò trong cùng một tab mà không cần tài khoản. Bạn có thể xem lớp học từ phía giáo viên, mở lộ trình của học sinh và xem sổ liên lạc của phụ huynh.

Bản demo không ghi dữ liệu vào hệ thống của trường và không gọi dịch vụ AI bên ngoài. Tải lại trang để khôi phục dữ liệu mẫu.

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
