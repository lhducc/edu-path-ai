# Khắc phục báo cáo bảo mật — 21/10/2026

Người dùng đã yêu cầu sửa toàn bộ 12 mục tại tài liệu 40. Tài liệu 40 giữ nguyên bằng chứng snapshot trước sửa; kết quả nghiệm thu được ghi tại đây sau khi chạy.

Các quyết định thực thi:

- Profile chỉ mở quyền giáo viên khi có phân công với chính học sinh/lớp/môn/khối. ParentSummary luôn dùng projection phụ huynh và liên kết con, kể cả tài khoản có thêm vai trò giáo viên. Không gửi lại artifact tóm tắt cũ nếu input đã đổi.
- Production yêu cầu JWT secret hex sinh độc lập từ ít nhất 32 byte; secret mẫu và số cấu hình sai phải làm startup/preflight thất bại, không in giá trị.
- Login lấy IP từ proxy được định danh rõ, bỏ qua header do client trực tiếp tự gửi. Burst 1.000 lượt/phút/IP; giới hạn thất bại 300/IP/15 phút. Tài khoản có tối đa 15 lượt chưa đăng nhập thành công/15 phút, giữ lượt trước hashing để không bị vượt bằng gọi đồng thời; đăng nhập đúng xóa bộ đếm tài khoản và không tăng bộ đếm thất bại IP. Đây là cấu hình khởi điểm cho một lớp dùng NAT, cần đo vận hành; không phải cam kết chống DDoS. Tài khoản không tồn tại không sinh key riêng; key hết hạn được dọn và có giới hạn tổng số key.
- Một người chỉ có một pipeline yêu cầu AI tương tác đang chạy; giữ slot và tính quota trước mọi provider call. Dữ liệu quota cũ được chuyển tiếp, không reset đợt demo. Reservation của request chưa rõ vẫn được giữ khi recovery; API tự chạy recovery không cần bật worker/provider.
- Năm học có PREPARING, ACTIVE, CLOSED. Dữ liệu cũ backfill theo ngày Việt Nam; qua ngày kết thúc hoặc CLOSED là chỉ đọc. PREPARING cho cấu hình lớp/enrollment, chưa cho điểm/thi/giao bài. Năm hiện tại tạo mới giữ hành vi ACTIVE; năm tương lai PREPARING, Admin mở bằng API có audit. CLOSED không mở lại trong bản sửa này. Tài khoản, hồ sơ cá nhân, khóa, kho kiến thức, deck soạn thảo không phụ thuộc việc đóng năm. Kết thúc enrollment và chấm hết giờ được phép hoàn tất để giữ lịch sử và không treo bài thi; đóng năm thủ công chặn khi còn phòng thi chưa kết thúc.
- Thêm migration 012–013; không xóa hay thay đổi điểm/tài khoản hiện có. Runtime DB role tách khỏi migration/backup; không tự rotate secret của tài khoản cũ.
- Chỉ thu hẹp quyền file trong workspace, không thay chính sách toàn máy hoặc tự triển khai công khai. Không gọi AI trả phí để kiểm thử.


## Kết quả cho từng mục

| Mục báo cáo 40 | Thay đổi đã áp dụng | Nghiệm thu local |
|---|---|---|
| 1 — quyền đa vai trò | `teachesStudent`, profile phụ huynh riêng, Paths theo scope thực | Parent dạy lớp khác không nhận private note/điểm chưa công bố; kể cả dạy con cũng không gửi note riêng vào ParentSummary; không thay thế liên kết con bằng quyền giáo viên |
| 2 — secret mẫu | Config và preflight chặn placeholder/secret yếu, yêu cầu secret riêng | Kiểm thử mẫu công khai, chuỗi lặp, giá trị thiếu; secrets không xuất hiện trong lỗi |
| 3 — DB superuser | `edupath_runtime`, ops migrate/bootstrap riêng; runtime env whitelist; startup kiểm tra quyền | Runtime đọc dữ liệu được nhưng bị từ chối DDL, schema_migrations và sửa audit; stack production test khởi động bằng role hạn quyền |
| 4 — TLS Go | Toolchain/Docker/CI thống nhất Go 1.26.10 | Govulncheck trên binary Docker không còn GO-2026-6809; không thay thư viện bcrypt vì advisory openpgp không được dùng |
| 5 — giới hạn IP | Proxy IP cố định, dải cấp động riêng; header chỉ tin proxy; account slot giữ trước hashing | 110 login đúng từ NAT không bị chặn; header giả bị Caddy ghi đè; 30 lượt account đồng thời chỉ nhận tối đa 15 |
| 6 — file private | Thu hẹp ACL `.env`, `.env.classroom-demo`, data/backups; script tạo file rỗng private trước ghi secret; deploy kiểm mode .env | Đã áp dụng file hiện hữu, xác minh chỉ owner/SYSTEM/Admin; preflight 644 bị chặn trước Docker; không rotate password cũ |
| 7 — phí embedding | `ai_requests` giữ slot/quota atomic cho toàn pipeline | 8 request bị AI_BUSY không gọi embedding; quota hết không gọi provider; quota cũ được migration chuyển tiếp |
| 8 — số cấu hình tiền | Phân biệt biến thiếu và biến lỗi; kiểm miền; Cost chống overflow | Số 0 budget hợp lệ; cú pháp lỗi, âm, số quá lớn bị từ chối; usage bất thường không làm phép tính thành chi phí nhỏ/âm |
| 9 — năm cũ | Migration 013 và trigger chặn ghi theo trạng thái/ngày Việt Nam; API open/close có audit | PREPARING chưa thi, mở năm mới thi được; còn phòng chờ không đóng; CLOSED/past không ghi điểm/đổi lớp/công bố, vẫn đọc được |
| 10 — tăng state login | Không tạo key cho tên không tồn tại; cap 20.000 key; TTL có index/cleanup | 330 tên không tồn tại không sinh account rows; hết hạn được dọn; request quá giới hạn dừng trước cấp thêm key |
| 11 — recovery AI | Maintenance trên API mỗi phút, độc lập worker; giữ nguyên uncertain reserve | Request 20 phút được chuyển trạng thái; reserve 1.000 microUSD vẫn giữ, không tự hoàn hoặc reset quota |
| 12 — gate CI | Secret scan lịch sử, npm audit, Go source/binary scan, Trivy digest gate | Gitleaks source snapshot sạch và token canary giả bị chặn; actionlint/Compose/scripts qua; job deploy phụ thuộc image-security |

## Kiểm chứng tổng hợp

- **56 test backend**, không skip khi chạy helper DB local; **98 test frontend**. Race detector Linux đã qua suite và kiểm tra riêng limiter đồng thời sau bản chỉnh cuối.
- **9 test infra trên Linux**: thứ tự backup/migrate/grant/health, chặn secret/role/giá/proxy sai, env đọc công khai, backup lỗi, migrate lỗi, health lỗi và không tự rollback DB.
- Docker multi-stage build thành công, runtime UID 10001/read-only. Govulncheck 1.9.0 kiểm tra binary đúng image; Trivy 0.76.1 không báo HIGH/CRITICAL có bản vá theo policy. Kết quả không đồng nghĩa không còn mọi CVE mức thấp hoặc advisory tương lai.
- Image local cuối: `sha256:01e6e91561063602489c3e88107cb94b961c3b32d717dab556254a381b101eee`. Gitleaks quét lại snapshot source sau thay đổi cuối không phát hiện secret. Script ACL Windows chạy lặp hai lần thành công; chỉ lưu thay đổi DACL, giữ nguyên owner và audit rules, không cần cấp thêm đặc quyền toàn máy.
- **Stack production riêng** dùng project `edupath-security-smoke`, DB rỗng, secret ngẫu nhiên chỉ dùng cho test, Caddy HTTPS local với root CA test được xác minh (không tắt kiểm chứng chứng chỉ). Qua login/me/overview/logout, cookie Secure/HttpOnly/SameSite Strict, token cũ bị thu hồi, Origin lạ bị từ chối, IP header giả không được tin, API không nhận env quản trị/bootstrap.
- **Backup DB thật trước sửa** ở `data/backups/pre-security-remediation/database.dump`, quyền private, được khôi phục vào database riêng trong container smoke; chạy lại migration và đối chiếu số users/participants/grades/answers cùng ngân sách AI đều khớp DB local. Không restore đè database đang dùng. Container/network/volume của riêng project smoke đã được kiểm nhãn rồi xóa, gồm bản sao dữ liệu test; volume `edupath` giữ nguyên.
- API local đang chạy source đã sửa, dùng role hạn quyền ở `127.0.0.1:8080`; frontend vẫn `http://127.0.0.1:5177/` và proxy health qua. Không mở cổng public hoặc thay port người dùng.
- Không gọi provider AI trả phí, không bật worker AI, không thay mật khẩu tài khoản người dùng, không gửi source/DB/env lên dịch vụ scan. Scanner tải database advisory công khai; npm audit chỉ gửi dependency metadata như đã được người dùng cho phép.

## Vận hành sau bản sửa

- Máy local đã có POSTGRES_RUNTIME_PASSWORD riêng và MIGRATION_DATABASE_URL trong `.env` private. `DATABASE_URL` hiện trỏ runtime. Script migrate/bootstrap chọn connection quản trị; serve/worker loại bỏ env quản trị/bootstrap trước chạy process. Không sao chép `.env` này lên VPS.
- Với cài mới, dùng setup.ps1 → `docker compose up -d db` → backend.ps1 migrate → bootstrap. Docker production chạy service ops riêng theo tài liệu 39. Nếu đã có Docker network cũ khác subnet/IPAM, cần maintenance có backup để tái tạo network, giữ volumes; không dùng `down -v` trên project dữ liệu thật.
- File audit 40 và probe trong data là bằng chứng trước sửa, không phải bộ regression hiện hành. Regression đã nằm trong source/tests. Không dùng test credentials/ảnh demo làm dữ liệu người dùng production.

## Còn cần hạ tầng thật để xác nhận

Chưa có repo Git/remote hoặc VPS để chạy workflow, kiểm lịch sử secrets, SSH, DNS/ACME, firewall/OS và bảo vệ Environment/branch thực tế. Image được build/quét local, chưa publish/deploy. Image trên GHCR theo SHA chỉ là artifact chờ gate; chỉ sau image-security thành công mới được phép chạy deploy thủ công.

Restore drill local đã qua; vẫn cần backup mã hóa **ngoài VPS**, retention/cảnh báo và restore drill trên hạ tầng sẽ vận hành. Chưa có đích lưu/credential nên không cấu hình giả hoặc chuyển dữ liệu đi. Cần pin digest DB/Caddy đã chọn trước pilot, đo tải lớp thật, cấu hình hạn mức tài khoản provider, xác minh giá/model và smoke AI có ngân sách riêng khi được cho phép. Không tuyên bố production đã được nghiệm thu hoặc bảo mật tuyệt đối từ các kiểm tra local này.
