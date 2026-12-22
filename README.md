<p align="center">
  <a href="https://edupath-ai.id.vn/?preview=1">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/readme/cover.png" />
      <img src="docs/assets/readme/cover.gif" width="100%" alt="EduPath AI — Dạy học hiệu quả. Theo sát từng bước tiến. Robot đồng hành cùng hai học sinh đọc sách và học trên máy tính bảng." />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://edupath-ai.id.vn/?preview=1"><strong>Khám phá bản minh họa</strong></a> &nbsp; · &nbsp;
  <a href="https://edupath-ai.id.vn/">Đăng nhập</a> &nbsp; · &nbsp;
  <a href="#chạy-thử-trên-máy">Chạy thử trên máy</a> &nbsp; · &nbsp;
  <a href="docs/README.md">Tài liệu dự án</a>
</p>

**EduPath AI** giúp giáo viên THCS tìm ra phần kiến thức học sinh còn vướng sau mỗi bài kiểm tra, giao bài ôn phù hợp và theo dõi tiến bộ qua lần làm bài tiếp theo. Bản minh họa sử dụng chương trình **Tin học lớp 6**.

## Sau điểm số, học sinh cần ôn gì?

Hai học sinh cùng được 7 điểm. Một em còn nhầm giữa thông tin và dữ liệu. Em kia hiểu khái niệm nhưng thường sai khi đổi đơn vị lưu trữ. Nếu chỉ nhìn vào tổng điểm, giáo viên khó biết nên giao bài nào cho từng em.

Trong EduPath, giáo viên có thể gắn câu hỏi với từng đơn vị kiến thức. Nhờ vậy, từ một câu trả lời sai, thầy cô có thể lần về đúng nội dung cần ôn và kiểm tra lại sau khi học sinh luyện tập.

| Bước | Giáo viên | Học sinh |
| --- | --- | --- |
| **Học bài** | Chọn nội dung đã được tổ chuyên môn duyệt và công bố. | Đọc bài, đặt câu hỏi cho trợ lý AI ngay trong bài học. |
| **Kiểm tra** | Soạn đề, duyệt câu hỏi và mở phòng thi cho lớp. | Vào phòng chờ, làm bài và nộp bài trong thời gian quy định. |
| **Ôn tập** | Xem kết quả theo từng phần kiến thức, chỉnh sửa và duyệt lộ trình ôn. | Làm từng bước trong lộ trình và luyện lại phần còn yếu. |
| **Đánh giá lại** | Đối chiếu kết quả mới với lần làm bài trước. | Xem kết quả và nhận xét sau khi giáo viên công bố. |

**Phụ huynh** có thể theo dõi kết quả đã công bố và nhận xét của giáo viên cho con mình qua tài khoản được liên kết.

## Thử chuyển vai trong cùng một lớp học

Mở [bản minh họa](https://edupath-ai.id.vn/?preview=1) và giữ nguyên tab trình duyệt khi chuyển vai. Hãy thử xem một bài học ở vai học sinh, chuyển sang giáo viên để xem kết quả của lớp, rồi mở góc nhìn phụ huynh để biết gia đình nhận được thông tin gì.

Bản minh họa lưu thay đổi trong bộ nhớ của tab. Tải lại trang sẽ khôi phục dữ liệu ban đầu. Các thao tác ở đây không ghi vào hồ sơ học tập thật và không gọi dịch vụ AI bên ngoài.

## AI hỗ trợ giáo viên và học sinh ra sao?

- **Trong giờ tự học**, trợ lý sử dụng tài liệu đã công bố theo phạm vi bài học. Khi học sinh làm bài kiểm tra chính thức, trợ lý bị khóa.
- **Khi soạn đề**, AI có thể đề xuất câu hỏi. Giáo viên kiểm tra nội dung, chỉnh sửa và quyết định câu nào được đưa vào sử dụng.
- **Sau bài kiểm tra**, hệ thống tính điểm từ đáp án và bài làm. AI có thể giải thích kết quả và đề xuất lộ trình ôn tập để giáo viên xem xét.

## Chạy thử trên máy

Dùng Node.js 22.12 trở lên. Từ thư mục gốc của repo, chạy

```sh
cd src/fe
npm ci
npm run dev
```

Mở [127.0.0.1:5173/?preview=1](http://127.0.0.1:5173/?preview=1). Nếu Vite chọn cổng khác, thêm `/?preview=1` vào địa chỉ Vite in ra. Bản minh họa chạy độc lập, không cần cơ sở dữ liệu hay khóa API.

Để chạy đầy đủ với tài khoản thật, xem [hướng dẫn cài đặt và kiểm thử trên Windows](docs/LOCAL_DEVELOPMENT.md).

## Bên trong EduPath

| Thành phần | Công nghệ và vai trò |
| --- | --- |
| [Giao diện](src/fe/) | React, TypeScript và Vite. Mỗi vai trò có không gian làm việc riêng. |
| [Máy chủ](src/be/) | Go xử lý phân quyền, phiên thi, lưu bài và chấm điểm. SSE cập nhật trạng thái phòng thi. |
| [Dữ liệu](src/be/db/migrations/) | PostgreSQL lưu hồ sơ học tập và kết quả. pgvector hỗ trợ tìm đoạn tài liệu liên quan. |
| [Trợ lý học tập](src/be/internal/app/) | Gemini tạo vector biểu diễn tài liệu. DeepSeek tạo nội dung dựa trên ngữ cảnh được cấp phép. |

[Hướng dẫn tiếp quản repo](docs/42_REPOSITORY_AND_AGENT_HANDOFF.md) · [Thiết kế bản minh họa](docs/77_FRONTEND_DEMO_PARITY.md) · [Bảo mật](docs/41_SECURITY_REMEDIATION.md) · [Triển khai](docs/39_VPS_INFRASTRUCTURE.md)
