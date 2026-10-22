# Kiểm chứng lớp học thật, chưa dùng AI — 21/10/2026

**Cập nhật sau khi Docker hoạt động lại:** [38_AUTHENTICATION_INTEGRATION.md](38_AUTHENTICATION_INTEGRATION.md). Migration 011 đã áp dụng vào local, seed tổng hợp đã chạy; cả bốn integration tests mới của lớp học đã pass trên PostgreSQL thật. Luồng đăng nhập/logout/reload/thu hồi phiên đã kiểm tra bằng browser. Chưa nghiệm thu toàn bộ vòng giao ôn/thi/nộp/công bố trên browser; trạng thái bị chặn ở cuối tài liệu là lịch sử lượt triển khai ban đầu.

Người dùng chuyển ưu tiên sang backend thật cho một lớp khối 6, môn Tin học: soạn một bộ ôn và một đề kiểm tra khoảng 10–20 câu thủ công, giao bài ôn, mở phòng kiểm tra, học sinh làm/nộp, giáo viên xem và công bố kết quả. AI, tải kho tri thức, soạn bài tự học và đề xuất lộ trình để đợt sau. Chỉ chạy local, không triển khai công khai.

## Phạm vi tích hợp đầu tiên

- Giữ giao diện soạn bộ câu hỏi, ôn luyện, workspace Kiểm tra và QuizTakingTemplate đã duyệt. Không quay lại màn soạn cũ khi sử dụng API thật.
- Bộ câu hỏi có nháp/đã duyệt, revision để chặn ghi đè từ tab cũ. Mỗi câu có bốn lựa chọn, một đáp án đúng và KnowledgeUnit thật. Không cần tài liệu đã xuất bản cho câu soạn thủ công.
- Giao ôn giữ snapshot; sửa bộ gốc không đổi bài đã giao hoặc kết quả lịch sử. Chấm ở server; không gửi đáp án đúng/giải thích trước nộp. Ôn không ghi sổ điểm hay mastery kiểm tra.
- Đợt này dùng một đề chung, một lớp, không đảo câu/phương án. Sinh nhiều mã, gán mã tay và đảo thứ tự vẫn chỉ ở prototype cho đến khi có backend tương ứng; server phải từ chối cấu hình chưa hỗ trợ.
- Hồ sơ kiểm tra liên kết Assessment/TestSession hiện có, không tạo hệ thống chấm thi thứ hai. CREATED → WAITING_ROOM → IN_PROGRESS → CLOSED → GRADING → COMPLETED; có thể hủy trước bắt đầu. Không nhận học sinh mới sau bắt đầu; reconnect của người đã tham gia giữ bài và đáp án đã lưu.
- Chấm từ snapshot server, autosave có revision, đồng hồ server, thu bài khi hết giờ, công bố do giáo viên quyết định. AI vẫn bị khóa khi đang thi. Dashboard thật không có nút giả lập học sinh/sự kiện hay đặt lại bài thật.
- Seed demo phải là lệnh local rõ ràng, trường/lớp/tài khoản riêng; không reset mật khẩu hay sửa dữ liệu đã có khi chạy lại, không tạo lượt làm hoặc điểm giả. Không nhúng mật khẩu demo vào production.

## Kiểm chứng bắt buộc

Kiểm thử database/API: quyền giáo viên/lớp/trường, học sinh chỉ thấy dữ liệu của mình, chưa bắt đầu không lộ đề, chưa nộp/chưa công bố không lộ đáp án/điểm, snapshot bất biến, nộp lặp không nhân kết quả, autosave/reconnect, thu bài hết giờ, thao tác trạng thái sai và audit. Tách rõ kiểm thử tự động, HTTP chạy thật và kiểm tra giao diện bằng browser trong báo cáo nghiệm thu.

## Chạy local sau khi Docker hoạt động

Tại thư mục dự án, giữ cấu hình `.env` hiện có:

```powershell
docker compose up -d db
./scripts/classroom-demo.ps1 seed
./scripts/classroom-demo.ps1 serve
```

Mở terminal thứ hai, chạy FE ở cổng đang dùng, không tự nhảy cổng:

```powershell
cd src/fe
node node_modules/vite/bin/vite.js --host=127.0.0.1 --port=5177 --strictPort
```

Truy cập `http://127.0.0.1:5177/` **không có `?preview=1`** để dùng API thật. API ở `127.0.0.1:8080`, Vite proxy `/api`; helper serve đặt PUBLIC_URL đúng origin FE, không tắt kiểm tra Origin. Không chạy song song hai API ở 8080 hoặc hai Vite ở 5177.

Seed tạo riêng trường `classroom-demo`, lớp 6A1, `demo.gv` và `demo.hs01`–`demo.hs10`. Hai bộ câu hỏi thủ công (ôn/kiểm tra) có 15 câu mỗi bộ, ba đơn vị kiến thức: thiết bị, thông tin/dữ liệu, an toàn tài khoản. Chưa có bài tự học hoặc nguồn sách được xuất bản; fixture không thay thế chương trình đã được nhà trường duyệt.

Mật khẩu của các tài khoản tổng hợp nằm trong `.env.classroom-demo`, được gitignore; file chỉ phục vụ demo local, không gửi vào chat hoặc dùng cho học sinh thật. Helper lưu file trước khi seed để có thể chạy lại khi lỗi giữa chừng, không thay mật khẩu tài khoản cũ. Bộ câu hỏi và tài khoản hiện có được giữ nguyên khi seed lại. Không tạo sẵn phòng thi, lượt làm, điểm hoặc liên kết phụ huynh.

Kiểm tra thủ công bằng hai phiên trình duyệt riêng (ví dụ hai profile):

1. Giáo viên: Soạn bộ câu hỏi → chỉnh/sửa nếu cần → duyệt → giao bộ PRACTICE cho 6A1.
2. Học sinh: Ôn luyện → làm 15 câu → nộp → xem giải thích. Giáo viên thấy lượt hoàn thành; ôn không ghi sổ điểm/mastery chính thức.
3. Giáo viên: dùng bộ TEST → xem mã 101 → xác nhận duyệt → chọn 6A1 → tạo bài kiểm tra → mở phòng.
4. Học sinh: đăng nhập → nhập mã → chờ. Giáo viên bắt đầu; học sinh trả lời, bỏ chọn, tải lại trang và quay lại phòng qua Kiểm tra → Quay lại phòng đã tham gia.
5. Giáo viên thấy tiến độ server; thu bài hoặc đợi hết giờ. Chưa công bố thì học sinh chưa thấy điểm/đáp án. Giáo viên công bố → học sinh xem kết quả ở Tiến bộ.

Đồng hồ thu bài chạy trong API, không cần khởi động worker AI. Dashboard giáo viên poll mỗi 2 giây; học sinh dùng SSE hiện có. `last_seen` suy ra mất liên lạc sau 12 giây, không chứng minh học sinh đóng trình duyệt hay gian lận. Chỉ gửi visibility/focus/fullscreen thật; không đếm blur và visibility thành hai sự kiện rời màn hình. Mất mạng có thể không gửi được sự kiện ngay; heartbeat giúp thể hiện trạng thái liên lạc.

## Trạng thái bàn giao ban đầu (đã cập nhật ở document 38)

- FE: 92 tests pass, TypeScript/Vite build pass; CSS bundle giữ nguyên. Còn cảnh báo bundle JS >500 kB.
- Go: compile, unit tests và `go vet ./...` pass; lần chạy cuối ghi 17 test events pass, 31 database test events skip (có một parent subtest pass dù các database subtest bị skip). Có thêm kiểm tra fixture, cấu hình không hỗ trợ, auth/Origin và giải mã contract.
- Bốn integration tests mới đã viết: practice snapshot/scope/retry; lifecycle/privacy/clear/reconnect/release; deadline/cancel; seed repeatability. Chưa chạy vì `TEST_DATABASE_URL` chưa có database hoạt động; test runner báo SKIP, không coi là pass integration.
- Docker Desktop không mở được engine do lỗi stale socket `userAnalyticsOtlpHttp.sock`; khởi động lại vẫn thất bại. Không xóa volumes, không áp dụng migration 011, không seed vào database thật trong lượt này.
- Browser tool không có browser kết nối. Chưa xác minh bằng giao diện desktop/mobile hoặc hai phiên tài khoản thật; chưa chạy HTTP smoke cho contract mới. Cần hoàn tất các bước này trước khi báo luồng chạy thật đã được nghiệm thu.
- Ôn luyện hiện lưu khi nộp; chưa có autosave đáp án nháp cho ôn. Bài thi lưu từng đáp án bằng revision; phối hợp hai thiết bị cùng làm một tài khoản chưa được nghiệm thu. Chưa hỗ trợ tạo nhiều mã, nhiều lớp trong một hồ sơ, chấm lại hoặc tự ghi sổ điểm.
