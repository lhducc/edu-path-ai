# Review backend và giao diện bản đóng gói — 22/10/2026

## Phạm vi

Người dùng muốn kiểm tra backend và trải nghiệm bản triển khai trước khi thuê VPS. Chạy cùng Dockerfile dùng cho release, frontend được build và phục vụ bởi Go API; không chạy Vite và không dùng `?preview=1`. Đây là **review local qua HTTP**, không phải môi trường production được công bố/nghiệm thu.

`deploy/compose.review.yml` dùng project `edupath-review`, volumes `edupath-review_postgres` và `edupath-review_uploads` riêng. Không mount dữ liệu local cũ; API chỉ mở `127.0.0.1:5177`, DB không mở cổng host. API dùng DB role `edupath_runtime`, read-only filesystem, chạy bằng user trong image. Key AI trống và budget bằng 0; không chạy AI worker. Local HTTP dùng cấu hình development để cookie hoạt động đúng; không đổi hay nới cấu hình production HTTPS/Secure-cookie.

## Chạy và dừng

Từ repo root, Docker Desktop phải có engine đang chạy:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/review-local.ps1 start
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/review-local.ps1 status
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/review-local.ps1 stop
```

Truy cập **http://127.0.0.1:5177/**. Không chạy Vite/API khác chiếm cổng này. Nếu đang có tiến trình khác ở 5177, xác định đúng tiến trình trước khi chuyển sang review; không tự tăng cổng hoặc dừng ứng dụng không liên quan.

Helper sinh credential ngẫu nhiên trong `data/review/review.env`, áp dụng ACL trước ghi. File bị Git ignore; không copy lên VPS hoặc đưa vào docs/chat. Các tài khoản tổng hợp:

| Vai trò | Tên đăng nhập | Mật khẩu lấy từ file riêng |
|---|---|---|
| Quản trị | `review.admin` | `REVIEW_ADMIN_PASSWORD` |
| Giáo viên | `demo.gv` | `REVIEW_DEMO_PASSWORD` |
| Học sinh | `demo.hs01` đến `demo.hs10` | `REVIEW_DEMO_PASSWORD` |

Đăng nhập giáo viên và học sinh bằng hai trình duyệt/profile riêng. Hai tab cùng profile chia sẻ cookie nên không đại diện hai người dùng độc lập.

Tài khoản bootstrap `review.admin` thuộc trường `THCS EduPath`; nhóm `demo.gv`/`demo.hsXX` thuộc `THCS Thực hành` riêng của seed. Quản trị không được thấy lớp trường khác. Dùng giáo viên/học sinh demo cho vòng thi; dùng admin cho việc xem cấu hình ban đầu ở trường bootstrap, không nhầm hai phạm vi là mất dữ liệu.

Helper build image, chạy migrations, cấp role runtime, bootstrap chỉ nếu DB chưa có users, seed lớp và hai bộ 15 câu rồi mở API. Seed không reset mật khẩu hay ghi đè bộ câu hỏi hiện có, không tạo điểm/lượt thi giả. Các lượt làm do thao tác nghiệm thu sau đó được lưu thật trong **DB review tổng hợp**. Start chạy lặp và stop giữ dữ liệu; không dùng `down -v` nếu còn muốn giữ buổi review. Đây không phải script deploy và không có tác vụ push GitHub.

## Kiểm chứng đã thực hiện

- Build image bằng Dockerfile hiện tại thành công. Helper start chạy hai lần thành công; lần sau giữ users, bài ôn, phiên kiểm tra và đáp án. Có self-check cấu hình trước khởi động: project/volumes riêng, loopback 5177, không mở DB, role runtime, key AI trống và budget 0.
- 56 top-level backend tests qua với PostgreSQL/pgvector thật, **0 skip**; 98 frontend tests qua. Đây là regression, không phải benchmark tải.
- Hai phiên browser riêng: giáo viên ở in-app browser, học sinh ở Chrome. Đăng nhập từ API thật, giáo viên thấy lớp 6A1, 10 học sinh và hai bộ câu hỏi 15 câu từ DB.
- Giáo viên giao bộ ôn → học sinh trả lời/nộp đủ 15 câu → server trả 4/15 kèm giải thích. Không ghi thành điểm thi chính thức.
- Giáo viên tạo bài kiểm tra 15 câu và mở phòng chờ. Học sinh nhập mã, chưa nhận câu hỏi trước khi bắt đầu. Dashboard giáo viên cập nhật học sinh vào phòng; bắt đầu thi từ xác nhận của giáo viên, học sinh nhận câu hỏi.
- Chọn một đáp án, reload, vào lại qua **Quay lại phòng đã tham gia**: đáp án đã chọn và đồng hồ server được giữ. Dashboard nhận tiến độ 1/15 và sau đó 15/15. AI chat bị khóa khi thi.
- Học sinh nộp bài → chưa thấy điểm. Giáo viên thu bài → thấy 5/15 tương ứng 3,3/10; 9 học sinh chưa tham gia không bị tính 0. Giáo viên công bố điểm → học sinh thấy kết quả và tỷ lệ theo 3 đơn vị kiến thức. Đáp án thi không tự công bố theo điểm.
- Sửa hai nhãn sót trên luồng thật: badge mô tả prototype chỉ còn trong prototype; “câu đã review” thành “câu đã duyệt”. Image đã build lại, browser reload kiểm tra nhãn mới. Xem bố cục xác nhận tạo đề desktop 1366×768 và modal giao ôn với viewport mobile khoảng 390×844; bằng chứng local ở `data/review/`, không đưa vào Git.

## Còn chưa xác minh

- Chưa nghiệm thu hành vi chuyển tab thủ công/thoát fullscreen trên máy thật trong lượt này. Tạo tab và gửi shortcut qua automation không tạo được bằng chứng TAB_BLUR ở dashboard; không tự gửi event giả rồi gọi đó là chuyển tab thật. Cần học sinh đang thi tự chuyển tab/cửa sổ, quay lại, đối chiếu lịch sử và thời gian cập nhật phía giáo viên. Backend event/state/permission regression không thay thế nghiệm thu browser đó.
- Chưa chạy tải 50 người, mạng chập chờn thật, hai thiết bị cùng tài khoản, toàn bộ tính năng quản trị, trình duyệt điện thoại thật hoặc zoom 200%.
- HTTPS/cookie Secure cấu hình production có bằng chứng local riêng tại document 41; lượt browser này dùng HTTP loopback nên không chứng minh TLS/domain/firewall/VPS production. Không cài CA toàn máy hoặc vượt cảnh báo trình duyệt.
- Sách/học liệu chưa nhập và duyệt trong môi trường review này; không coi màn trống là lỗi API. AI, RAG và ngân sách provider thực tế còn đợt nghiệm thu riêng.
- Vẫn có cảnh báo bundle JS >500 kB; không xem đó là bằng chứng không chịu được 50 người. Chưa đo latency và tài nguyên để chọn VPS.

## Quyết định CI/CD tiếp theo

Người dùng muốn sau khi có VPS thì chuyển sang tự triển khai production theo CI/CD. **Chưa sửa trigger deploy trong lượt này**: hiện tại test/build/publish main, deploy thủ công theo document 39. Khi có VPS, cần chốt nhánh/release được tự deploy, secret store, health gate, backup, migration và phương án rollback ứng dụng trước khi bật tự động. Không suy ra quyền public deploy từ việc mở review local.
