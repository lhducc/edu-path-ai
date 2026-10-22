# Xác thực dùng API thật — 21/10/2026

Người dùng yêu cầu hoàn thiện xác thực cùng luồng lớp học. Dùng lại Go/JWT/bcrypt và tài khoản do nhà trường cấp; không thêm đăng ký công khai, SSO, email/SMS hoặc AI.

## Luồng và ranh giới

- `POST /api/login`: chuẩn hóa username, xác thực mật khẩu, kiểm tra tài khoản hoạt động/mật khẩu tạm chưa hết hạn, giới hạn lượt thử. Kiểm tra lại hash và token version dưới row lock trước khi ghi audit `USER_LOGGED_IN` để tránh cấp phiên dựa trên mật khẩu đã bị thay đổi trong lúc đăng nhập. Đăng nhập thành công xóa bộ đếm tài khoản; bộ đếm IP vẫn giới hạn tổng lượt truy cập.
- Cookie JWT 8 giờ: HttpOnly, SameSite=Strict, Path=/, Secure ở production. Token và mật khẩu không lưu vào localStorage/sessionStorage. API ghi yêu cầu Origin đúng PUBLIC_URL.
- `GET /api/me`: khôi phục người dùng khi tải lại. Mọi API được bảo vệ tiếp tục đọc tài khoản và token version từ DB; cookie sao chép/cũ bị từ chối sau logout, đổi/reset mật khẩu hoặc thu hồi tài khoản.
- `POST /api/logout`: transaction tăng token version, ghi audit `USER_LOGGED_OUT`, hết hạn cookie. Theo cơ chế hiện có, logout thu hồi các token cùng phiên bản của tài khoản, không chỉ cookie ở một tab.
- `POST /api/password`: giữ luồng mật khẩu hiện tại → mới → xác nhận trên FE. API kiểm tra mật khẩu và thu hồi phiên cũ; trả cookie thay thế. Tài khoản dùng mật khẩu tạm chỉ được me/logout/đổi mật khẩu trước khi kích hoạt. Admin chỉ reset cấp mật khẩu tạm, không xem lại mật khẩu đã đổi.
- JWT kiểm tra chữ ký/HS256, typ, thời hạn, thời điểm cấp, lifetime tối đa 8 giờ và token version không âm. Lỗi truy vấn DB không bị đổi thành 401 giả.

## Frontend

`src/features/auth/` chứa Login, PasswordForm và useAuthSession. App chỉ ghép luồng và giao diện; HTTP auth routes nằm trong `internal/httpapi/auth.go`, thu hồi phiên/audit trong `internal/app/auth_session.go`.

Lớp API trả ApiError có status/code. Chỉ 401 UNAUTHENTICATED hoặc 403 PASSWORD_CHANGE_REQUIRED tác động đến boundary xác thực. Lỗi đăng nhập, quyền lớp/môn, giới hạn lượt thử và lỗi mạng/dịch vụ không tự đăng xuất. Khi khôi phục phiên gặp lỗi mạng, màn hình có Thử lại thay vì giả là người dùng đã đăng xuất.

Khi mất phiên, xóa dữ liệu người dùng và ngữ cảnh môn/khối, quay về đăng nhập. Có số thế hệ phiên để bỏ qua phản hồi cũ sau khi đăng xuất/đổi người dùng. Không gán overview cũ sang tài khoản mới. Đăng nhập chỉ mở workspace sau khi tải xong dữ liệu ban đầu; mật khẩu tạm đi thẳng vào kích hoạt. Prototype vẫn dùng adapter riêng.

Một tab đang mở nhận biết phiên bị thu hồi khi yêu cầu API tiếp theo bị server từ chối; chưa có broadcast đăng xuất tức thời giữa tab hoặc silent refresh. SSE tiếp tục kiểm tra token server theo cơ chế hiện có. Không đổi chính sách tính giờ hoặc tự lưu bài thi trong module xác thực.

## Kiểm chứng

- 98 tests FE / 19 files pass; TypeScript + Vite build pass. CSS bundle vẫn `index-DUesBMB-.css`; còn cảnh báo JS >500 kB.
- 47 top-level Go tests pass với PostgreSQL/pgvector local, không test bị skip; `go vet ./...` pass. Bao gồm activation gate, mật khẩu mới/khóa tài khoản, cookie cũ bị thu hồi, logout/audit, Origin và các integration tests lớp học ở document 37.
- Đã áp dụng migration 011 vào DB local và seed riêng trường/lớp tổng hợp bằng helper; không sinh lượt làm/điểm giả. Không gọi AI hoặc public deploy.
- Browser thật tại `http://127.0.0.1:5177/` (không preview): đăng nhập giáo viên, reload giữ phiên, mở hai bộ câu hỏi từ DB; đăng xuất ở tab thứ hai rồi gọi API trên tab cũ → màn đăng nhập kèm thông báo hết phiên; đăng nhập sai; đăng nhập học sinh → điều hướng học sinh; logout học sinh.
- Đã xem screenshot desktop 1366×768, trạng thái hết phiên tại 1280×720, đăng nhập sai mobile 390×844. scrollWidth bằng viewport ở các lần đo; viewport đã reset sau kiểm tra. Ảnh: `screenshots/auth-login-desktop.png`, `auth-session-expired-desktop.png`, `auth-login-mobile.png`.
- Đổi mật khẩu và gate được kiểm thử HTTP với database riêng; chưa thao tác đổi mật khẩu qua browser. Chưa nghiệm thu toàn bộ vòng kiểm tra bằng hai tài khoản trên browser, zoom 200%, bàn phím ảo hoặc tải đồng thời thực tế. Các test DB lớp học đã qua, nhưng không đồng nghĩa toàn bộ UI học sinh/giáo viên đã nghiệm thu.

## Chạy lại

PostgreSQL qua `docker compose up -d db`; API qua `./scripts/classroom-demo.ps1 serve`; FE tại `src/fe` dùng `node node_modules/vite/bin/vite.js --host=127.0.0.1 --port=5177 --strictPort`. Giữ cổng 5177, không tự nhảy sang cổng khác. Tài khoản tổng hợp `demo.gv`, `demo.hs01`–`demo.hs10`; mật khẩu local trong `.env.classroom-demo` (đã ignore, không đưa vào chat). Không dùng những tài khoản/mật khẩu này cho production hoặc học sinh thật.
