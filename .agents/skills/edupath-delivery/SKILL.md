---
name: edupath-delivery
description: "Triển khai, sửa lỗi hoặc refactor EduPath theo hai chế độ nhanh và kỹ do chủ dự án chọn. Dùng khi làm code trong EduPath hoặc người dùng yêu cầu chuyển chế độ; không dùng cho trao đổi thuần túy hay dự án khác."
---

# Hai chế độ triển khai EduPath

## Chọn chế độ

- Tự ước lượng từng task và chọn mức thực hiện theo bảng dưới; không hỏi người dùng chọn cho từng việc. Khi chưa rõ ảnh hưởng, xem nhanh nơi dùng trước khi phân loại.
- Lựa chọn rõ ràng gần nhất của người dùng là ưu tiên về độ sâu, có hiệu lực trong cuộc trò chuyện cho đến khi họ đổi lại. Mặc định thiên về **kỹ** khi có rủi ro; task nhỏ vẫn xử lý gọn.
- “Làm nhanh”, “triển khai nhanh” hoặc `$edupath-delivery nhanh` chọn **nhanh**; “làm kỹ” hoặc `$edupath-delivery kỹ` chọn **kỹ**.
- Với việc đáng kể, nêu ngắn mức thực hiện và lý do trong cập nhật tiến độ sẵn có; không tạo báo cáo estimate riêng cho từng sửa nhỏ.
- Skill này bổ sung Ponytail: chọn giải pháp nhỏ nhất giải quyết đầy đủ vấn đề, không thêm kiến trúc hay dependency chỉ để làm kỹ.

## Chung cho cả hai

Tuân thủ AGENTS.md và tài liệu bắt buộc. Chế độ không thay đổi quyền truy cập, phạm vi công việc, model hay hạn mức; không cấp quyền push/deploy, xóa dữ liệu hoặc gọi AI trả phí ngoài phạm vi đã được duyệt.

Giữ kiểm tra bắt buộc về phân quyền, nghiệp vụ, chuyển trạng thái và tình huống lỗi quan trọng. Với UI, thực hiện yêu cầu trong docs/28_UI_VISUAL_RULES.md, gồm kiểm tra trình duyệt và tính nhất quán preview/đăng nhập. Không báo hoàn thành nếu còn thiếu kiểm tra bắt buộc.

## Ước lượng theo ảnh hưởng thực tế

| Mức | Ví dụ trong big update | Thực hiện và kiểm tra |
| --- | --- | --- |
| Nhẹ | Đổi chữ, màu hoặc spacing cục bộ, không đổi logic | **Nhanh**: đọc diff và nhìn đúng vùng trên trình duyệt. Không viết test hay chạy cả bộ test/build chỉ vì thay đổi hiển thị nhỏ. |
| Vừa | Button/CSS dùng chung, popup xem đề, điều hướng Các phần học | Kiểm tra nơi dùng bị ảnh hưởng và luồng thao tác chính; test logic hoặc kiểm tra responsive khi có thay đổi tương ứng. Chọn **kỹ** nếu ảnh hưởng nhiều màn hình hoặc trạng thái. |
| Cao | Tính điểm, báo cáo đúng/sai không lộ đáp án, phân quyền, import Word, lưu phân công, migration | **Kỹ**: kiểm tra quy tắc server, happy path và lỗi quan trọng, quyền truy cập và hồi quy liên quan. Tập trung vào rủi ro thật của task, không tự chạy audit toàn hệ thống. |

Đây là ví dụ để quyết định, không phải phân loại cố định: đổi màu token toàn hệ thống có ảnh hưởng rộng hơn đổi màu một nút. Khi sửa phát sinh thêm logic hoặc ảnh hưởng ngoài dự kiến, tự nâng mức kiểm tra; khi bằng chứng đã đủ thì dừng. Không dùng độ dài diff hay quota còn lại làm thước đo rủi ro.

Trong chế độ **kỹ**, task nhẹ vẫn kiểm tra gọn. Trong chế độ **nhanh**, task rủi ro cao vẫn giữ kiểm tra sâu cần thiết. Khác biệt chủ yếu là phạm vi rà soát bổ sung, không phải mức đúng đắn.

## Nhanh

1. Xác định nguyên nhân, nơi gọi và ảnh hưởng trực tiếp.
2. Thực hiện thay đổi gọn, đầy đủ trong phạm vi yêu cầu.
3. Chạy kiểm tra liên quan và các kiểm tra bắt buộc; không mở rộng audit hay refactor ngoài phạm vi.
4. Ghi backlog các cải thiện tùy chọn. Báo rõ phần chưa xác minh nếu công cụ hoặc dữ liệu cản trở.

## Kỹ

1. Hoàn tất từng task trước khi chuyển sang task tiếp: chẩn đoán → triển khai → kiểm thử → kiểm tra UI nếu có → cập nhật tài liệu/checkpoint cần thiết.
2. Xem xét các trường hợp biên có liên quan: dữ liệu rỗng/dài, trạng thái tải/lỗi, quyền truy cập, điều hướng, lưu và tải lại. Kiểm tra cạnh tranh hoặc lặp thao tác khi nghiệp vụ thực sự có rủi ro.
3. Kiểm tra hồi quy các luồng dùng chung bị ảnh hưởng. Chọn màn hình, kích thước và trạng thái có thể bị tác động; tuân thủ yêu cầu desktop/mobile và preview/đăng nhập trong AGENTS.md/docs28, không nhân đôi toàn bộ QA cho mọi sửa nhỏ.
4. Không biến “kỹ” thành rà soát toàn repo hoặc xử lý mọi tình huống giả định. Mục tiêu là đủ chắc chắn để bàn giao, không tối ưu vô hạn.

## Tiết kiệm và bàn giao

Tái sử dụng bằng chứng QA còn đúng với phiên bản hiện tại, kể cả xác nhận trực tiếp của người dùng về đúng vùng họ vừa xem; không suy rộng xác nhận đó sang màn hình hay luồng khác. Gộp kiểm tra các sửa nhỏ cùng component khi hợp lý.

Đọc đúng vùng liên quan, gộp các kiểm tra độc lập và giới hạn output. Chỉ chạy lại build/test khi thay đổi mới, lỗi hoặc nghi vấn chưa giải quyết đòi hỏi. Không giảm chất lượng để cố chạy hết backlog trong quota.

Nếu cần câu trả lời mà người dùng chưa phản hồi, ghi vấn đề và tác động rồi tiếp tục việc độc lập; không coi im lặng là đồng ý. Tránh lặp lại thao tác bị chặn khi không có bằng chứng mới.

Báo riêng: đã triển khai nhưng chưa kiểm chứng đủ, đã qua QA của agent, và còn chặn/backlog. QA cuối của chủ dự án diễn ra sau phần tự kiểm tra của agent.
