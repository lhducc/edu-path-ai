# Dọn FE không còn sử dụng — 22/10/2026

Người dùng hoãn push để dọn FE cũ, yêu cầu không làm hỏng luồng hiện hành. Chưa commit/push; yêu cầu push trước đó đã được rút lại.

## Đã xóa

- `public/garden.svg`.
- Năm ảnh không có tham chiếu runtime: `login-bg.png`, `edupath-robot-team.png`, `edupath-robot-soft-2d.png`, hai file `Ảnh ChatGPT … .png`. Tổng asset đã bỏ: 6.292.674 byte, khoảng 6,3 MB. Đây là file public được Vite copy vào build dù không dùng.
- `Practice` cũ trong `LMS.tsx`: không còn caller; ôn luyện hiện dùng `QuizWorkspace`. Giữ API backend và các luồng practice/deck hiện hành, không xóa theo tên endpoint.
- `Ring`, `ActionCard`, `AssistantMark` trong shared UI: không còn caller, cùng 32 rule CSS chỉ thuộc các component này.
- Import thừa do compiler xác nhận. Bật `noUnusedLocals` và `noUnusedParameters` trong TypeScript để phát hiện sớm code/import thừa sau này. Các export không được dùng vẫn cần rà caller riêng; compiler không tự phát hiện hết loại này.

## Đã giữ

- Ảnh login hiện dùng `edupath-robot-cutout.png`, favicon, toàn bộ font Nunito đang tham chiếu và license.
- Các module FE còn lại đều có đường import từ `main.tsx` (53 file TS/TSX/CSS trong đồ thị import trước cleanup). Không có module bỏ rơi được xóa theo suy đoán.
- Preview, tests, `Intake`, `QuizTakingTemplate`, API và lớp CSS ôn luyện dùng chung vẫn còn dùng. Không xóa một feature chỉ vì không có trong menu của một vai trò.
- CSS có tên class động hoặc selector dùng chung chưa đủ bằng chứng được giữ nguyên. Không coi cleanup này là xác nhận mọi selector trong dự án đều cần thiết.
- Prompt artwork trong `docs/artwork/` giữ lịch sử tạo hình. Những dòng nói ảnh team/soft-2d là “asset hiện tại” hoặc “original retained” trong tài liệu cũ là lịch sử; file nguồn đó đã bị loại khỏi source sau cleanup này.

## Kiểm chứng

- 98 test FE / 19 file qua sau thay đổi cuối; TypeScript và Vite build qua với hai cờ kiểm tra unused mới.
- Public build chỉ còn một PNG đang dùng; không còn garden hoặc các ảnh cũ. CSS bundle từ 150,08 kB xuống 148,12 kB; JS gần như giữ nguyên vì phần code chết đã được tree-shake trước đó.
- So sánh CSS cũ/mới trên Edge headless tại 1366×768 và 390×844 cho login, trang chủ học sinh, danh sách ôn luyện: sáu cặp screenshot trùng pixel, không tràn ngang, không ảnh lỗi, không page error. Đã xem trực tiếp ảnh login desktop và ôn luyện mobile. Phép so sánh thực hiện trước bước xóa bổ sung `AssistantMark` và một selector riêng; sau bước đó tests/build đã chạy lại, chưa chụp lại sáu cặp ảnh.
- Bằng chứng và bản sao những file đã xóa giữ tại `data/fe-cleanup-20261022/`, thuộc local/private, không đưa vào Git. Không thay bố cục hoặc nghiệp vụ đang dùng; chưa kiểm mọi màn với dữ liệu backend thật trên điện thoại thực tế.

Frontend local đang mở ở port 5177; không tự mở port khác. Không chạy lại kiểm thử BE vì không thay code BE/schema/API.
