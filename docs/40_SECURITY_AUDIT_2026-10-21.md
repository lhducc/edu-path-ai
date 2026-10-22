# Rà soát bảo mật — 21/10/2026

Đây là snapshot trước sửa. Người dùng sau đó đã yêu cầu khắc phục toàn bộ; trạng thái mới và bằng chứng nghiệm thu nằm tại [41_SECURITY_REMEDIATION.md](41_SECURITY_REMEDIATION.md).

EduPath quản lý tài khoản nhà trường, hồ sơ học tập, bài ôn/kiểm tra, điểm và kho kiến thức; backend gọi Gemini/DeepSeek cho một số tác vụ. Phạm vi tải giả định: một trường, một lớp khoảng 40 học sinh, một VPS Linux chạy API, PostgreSQL và Caddy; AI worker có thể tắt.

**Kết luận: chưa chấp nhận mở production với dữ liệu thật.** Có 12 phát hiện cần xử lý/theo dõi dưới đây. Đây là báo cáo audit, chưa phải bản sửa: không thay đổi code ứng dụng, migration, secrets, quyền file hoặc cấu hình production.

## Bằng chứng và giới hạn

- Đọc các đường vào HTTP/auth, phân quyền, hồ sơ/phụ huynh, quiz/thi/chấm điểm, ngân sách/provider AI, xử lý PDF, quản trị, migrations, cấu hình FE, Docker/Compose, CI/CD và tài liệu vận hành. Đi sâu vào đường dữ liệu nhạy cảm và phát sinh tiền; không đọc từng dòng CSS/UI.
- Quét mẫu credential trên 205 file text của snapshot, bỏ dependencies/build/data/binary/ảnh. Không thấy chuỗi private key, API token theo các mẫu đã tìm. Đây không phải chứng nhận mọi secret đều đã được tìm hết.
- Quét bổ sung theo giá trị secret local hiện tại trên 197 file text, gồm log/data phù hợp; kiểm tra riêng thêm 9 file log/JSONL và frontend đã build. Không tìm thấy secret local trùng nguyên giá trị ngoài file env riêng; không in giá trị hoặc hash secret ra báo cáo.
- Kiểm tra các biến nhạy cảm trong `.env`, `.env.classroom-demo` bằng trạng thái/độ dài, không in giá trị. Hai provider key AI local đang trống; không xác minh được production có key hay không.
- `.gitignore` và `.dockerignore` có loại `.env`/`.env.*` và data. Workspace không có `.git`, nên chưa thể kiểm tra lịch sử commit, nhánh, remote, artifact GitHub/GHCR hay secret từng bị commit. Ignore không xóa secret khỏi lịch sử.
- `npm audit`: 0 advisory được báo trên dependency tree hiện tại, gồm cả dev dependencies. Sau khi giải thích phạm vi metadata và được người dùng giao chọn phương án, đã gửi tên/phiên bản package tới npm registry; không gửi source/env/dữ liệu người dùng.
- Quét Go source bằng govulncheck 1.9.0 chạy dưới toolchain 1.26.10: 0 lỗ hổng reachable. **Quét đúng binary Docker build bằng Go 1.26.9 lại báo GO-2026-6809**; không dùng kết quả scan source/toolchain khác để kết luận image an toàn.
- GO-2026-5932 xuất hiện ở mức module `x/crypto`, nhưng ứng dụng không import/gọi `openpgp`; không coi đây là lỗ hổng bcrypt đang bị khai thác.
- 98 test FE và 47 test BE hiện có đều qua. Tám probe audit riêng đã tái hiện tám hành vi lỗi; probe dùng overlay Go tại `data/security-audit`, không thêm vào source. “PASS” của probe nghĩa là tái hiện được hành vi hiện tại, không phải hệ thống đã chặn lỗi.
- Test chỉ dùng schema tạm trong `edupath_test` local, dọn bằng cơ chế fixture hiện có. Generator/embedder giả lập; không gọi API AI trả phí, không sửa dữ liệu lớp demo.

## Must fix — xử lý trước production hoặc trước khi bật AI

### 1. [P1] Tài khoản phụ huynh kiêm giáo viên nhận dữ liệu ngoài phạm vi

Vị trí: [learning.go:100](../src/be/internal/app/learning.go:100), [learning.go:136](../src/be/internal/app/learning.go:136), [personalization.go:69](../src/be/internal/app/personalization.go:69).

- **Chức năng:** Hồ sơ học sinh dùng quyền phụ huynh hoặc quyền giáo viên để chọn dữ liệu được xem; tóm tắt phụ huynh lấy dữ liệu từ hồ sơ này.
- **Vấn đề:** `CanStudent` cho phép qua liên kết con, nhưng cờ `teacher` chỉ hỏi người đó có dạy bất kỳ lớp nào của môn/khối hay không. Probe xác nhận phụ huynh dạy 6B xem được điểm chưa công bố và nhận xét `TEACHER_ONLY` của con ở 6A; nhận xét riêng còn được đưa vào đầu vào provider tóm tắt AI giả lập.
- **Sửa:** Xác định quyền giáo viên đối với chính học sinh/lớp đang đọc, áp dụng thống nhất cho Profile/Paths. `ParentSummary` phải tự lọc đúng tập dữ liệu phụ huynh: chỉ kết quả công bố và nhận xét có visibility dành cho phụ huynh, kể cả tài khoản đang kiêm giáo viên.
- **Nếu bỏ qua:** Lộ dữ liệu học vụ riêng và gửi dữ liệu không được phép ra nhà cung cấp AI. Thêm regression test đa vai trò, lớp khác, môn khác và đầu vào provider không chứa private note.

### 2. [P1] Production chấp nhận JWT secret công khai trong file mẫu

Vị trí: [app.go:50](../src/be/internal/app/app.go:50), [production.env.example:4](../deploy/production.env.example:4), [check-compose.py:5](../deploy/check-compose.py:5).

- **Chức năng:** Secret dùng để ký cookie đăng nhập; startup hiện chỉ kiểm tra độ dài từ 32 ký tự.
- **Vấn đề:** Giá trị placeholder trong mẫu dài hơn giới hạn nên startup production chấp nhận. Probe xác nhận điều này; kiểm tra Compose cũng không chặn placeholder. Khi biết ID/version của tài khoản, người biết signing secret có thể tự tạo chữ ký hợp lệ.
- **Sửa:** Chặn secret rỗng, giá trị mẫu/được biết và giá trị không đạt quy ước sinh secret ở production; preflight deploy phải kiểm tra mà không in secret. Hướng dẫn sinh secret riêng vẫn cần giữ, không đặt secret thật vào mẫu.
- **Nếu bỏ qua:** Chỉ một lần cấu hình thiếu khi copy mẫu có thể làm mất tính tin cậy của xác thực. Chưa phát hiện local JWT secret đang dùng là placeholder; không suy ra production đã bị xâm nhập.

### 3. [P1] API và worker dùng tài khoản PostgreSQL superuser

Vị trí: [compose.yml:6](../compose.yml:6), [compose.yml:28](../compose.yml:28), [compose.yml:59](../compose.yml:59).

- **Chức năng:** Cùng tài khoản `edupath` khởi tạo PostgreSQL và kết nối runtime/migration/backup.
- **Vấn đề:** `POSTGRES_USER` của image tạo superuser; production override giữ nguyên DSN này. Truy vấn local xác nhận `rolsuper`, `rolcreatedb`, `rolcreaterole` đều true; chưa quan sát trực tiếp DB production.
- **Sửa:** Tách tài khoản khởi tạo/migration khỏi tài khoản runtime; API/worker chỉ được quyền cần thiết trên schema/tables/sequences. Kiểm thử migration, backup và chức năng thật bằng runtime role không có SUPERUSER/CREATEDB/CREATEROLE.
- **Nếu bỏ qua:** Một lỗi thực thi SQL hoặc lộ credential runtime có phạm vi tác động lên toàn PostgreSQL thay vì chỉ nghiệp vụ ứng dụng. Nguồn xác nhận hành vi image: [Postgres official image](https://hub.docker.com/_/postgres).

### 4. [P1] Binary Docker chứa Go cần bản vá kiểm tra chứng chỉ TLS

Vị trí: [Dockerfile:2](../deploy/Dockerfile:2), [go.mod:5](../src/be/go.mod:5), [pipeline.yml:66](../.github/workflows/pipeline.yml:66).

- **Chức năng:** Binary Go dùng HTTPS để kết nối provider AI; Docker và CI đang ghim 1.26.9.
- **Vấn đề:** govulncheck trên binary image local báo symbol `crypto/x509.Certificate.Verify` thuộc GO-2026-6809, sửa ở Go 1.26.10. Advisory công bố ngày 21/10/2026 nói về việc từ chối các intermediate certificate đã không còn đáng tin; khả năng khai thác còn phụ thuộc trust store/môi trường, chưa tái hiện tấn công TLS.
- **Sửa:** Đồng bộ toolchain, Docker builder và CI sang bản vá tối thiểu 1.26.10; rebuild image và quét lại chính binary được phát hành. Kiểm tra cập nhật CA của runtime cùng lần này.
- **Nếu bỏ qua:** Tiếp tục phát hành image bị công cụ bảo mật chính thức đánh dấu ở đường xác minh TLS. Bằng chứng đã đối chiếu JSON chính thức: [GO-2026-6809](https://vuln.go.dev/ID/GO-2026-6809.json).

### 5. [P1] Một người có thể kích hoạt khóa đăng nhập chung sau Caddy

Vị trí: [httpapi/auth.go:23](../src/be/internal/httpapi/auth.go:23), [app/auth.go:98](../src/be/internal/app/auth.go:98), [Caddyfile](../deploy/Caddyfile).

- **Chức năng:** Login giới hạn 15 lượt/tài khoản và 100 lượt/IP trong 15 phút; mọi lượt, kể cả đăng nhập đúng, đều tăng bộ đếm IP.
- **Vấn đề:** Backend lấy `RemoteAddr`, nên sau reverse proxy các người dùng chung IP Caddy. Probe xác nhận IP đạt 100 lượt chặn tài khoản có mật khẩu đúng trước xác thực; kết hợp cấu hình proxy, đây là khả năng chặn đăng nhập cả trường, không chỉ người tạo lưu lượng.
- **Sửa:** Chỉ nhận client IP từ proxy tin cậy, có quy tắc chống giả header; thiết kế giới hạn chịu được cả lớp dùng chung NAT và tách lượt thất bại khỏi đăng nhập thành công. Kiểm thử nhiều tài khoản qua proxy thật, không chỉ gọi localhost.
- **Nếu bỏ qua:** Một nguồn gửi nhiều yêu cầu hoặc một đợt đăng nhập đông làm cả lớp không vào được. Caddy có cung cấp `X-Forwarded-For`, nhưng ứng dụng phải dùng với trust boundary đúng: [Caddy headers](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#headers).

### 6. [P1] File chứa secret local đang đọc được bởi nhóm người dùng khác

Vị trí: [setup.ps1:10](../scripts/setup.ps1:10), [classroom-demo.ps1:30](../scripts/classroom-demo.ps1:30); đối tượng đã kiểm tra là `.env`, `.env.classroom-demo` và 3 file database dump local.

- **Chức năng:** Script sinh mật khẩu/JWT ngẫu nhiên rồi ghi file local.
- **Vấn đề:** File được ghi bằng quyền kế thừa của thư mục. ACL hiện có cho `BUILTIN\Users` đọc và `Authenticated Users` sửa; người dùng khác có quyền đăng nhập máy có thể đọc hoặc thay các giá trị. Cả 3 dump cũng có cùng quyền rộng; ignore Git/Docker không bảo vệ quyền đọc ở filesystem.
- **Sửa:** Tạo/kiểm tra ACL riêng cho file secret và thư mục backup, chỉ giữ owner, SYSTEM/Admin và danh tính vận hành được cấp rõ ràng; áp dụng cho cả file đã tồn tại, có kiểm tra lại để không làm mất quyền chạy cần thiết. Không in nội dung khi sửa ACL.
- **Nếu bỏ qua:** Trên máy có nhiều tài khoản hoặc bị chiếm một tài khoản ít quyền, DB credential/JWT/demo password có thể bị đọc. Chưa có bằng chứng đã bị lấy cắp; nếu từng chia sẻ/commit các file này thì cần rotate đúng quy trình, không đổi mật khẩu DB trong env đơn thuần.

### 7. [P2] Yêu cầu trợ lý bị từ chối vẫn phát sinh phí embedding

Vị trí: [ai.go:314](../src/be/internal/app/ai.go:314), [ai.go:197](../src/be/internal/app/ai.go:197), [ai.go:123](../src/be/internal/app/ai.go:123).

- **Chức năng:** Giải thích bài học gọi embedding để truy xuất rồi mới reserve lượt generation.
- **Vấn đề:** Khi một generation đang chạy, yêu cầu tiếp theo vẫn trả phí embedding trước khi bị `AI_BUSY`. Probe lặp 3 lần bị từ chối nhưng ghi 3 embedding SETTLED, trong khi quota explanation vẫn chỉ là 1; toàn bộ tiền trong probe chỉ là ledger giả lập.
- **Sửa:** Giữ slot/quota cho toàn bộ yêu cầu trợ lý trước bất kỳ provider call nào, bằng cơ chế atomic xuyên embedding và generation; chỉ precheck không khóa vẫn có race. Kiểm thử song song và khẳng định request bị từ chối không gọi provider.
- **Nếu bỏ qua:** Người dùng có thể tiêu hao ngân sách chung bằng các yêu cầu không nhận được câu trả lời. Trần ngân sách global hiện có vẫn hạn chế tổng chi phí theo giá cấu hình; phát hiện này không chứng minh trần đó bị vượt vô hạn.

### 8. [P2] Cấu hình tiền sai định dạng âm thầm trở về giá trị mặc định

Vị trí: [app.go:43](../src/be/internal/app/app.go:43), [app.go:51](../src/be/internal/app/app.go:51).

- **Chức năng:** Đọc hạn mức và đơn giá AI từ env.
- **Vấn đề:** `number` coi cả giá trị thiếu lẫn giá trị sai cú pháp là mặc định. Probe production với `AI_BUDGET_MICRO_USD=0-invalid` vẫn khởi động với hạn mức dương 2.500.000 microUSD; đơn giá sai định dạng cũng bị che lỗi tương tự.
- **Sửa:** Phân biệt biến không đặt với biến đặt sai; production phải từ chối giá trị sai, số vượt miền và cấu hình giá chưa hợp lệ. Kiểm thử số 0, âm, lỗi cú pháp, overflow và các giá hợp lệ; đối chiếu đơn giá thật trước bật key.
- **Nếu bỏ qua:** Người vận hành có thể tưởng đã tắt/siết chi phí nhưng runtime chạy với mức khác. Không coi cấu hình application là bảo đảm hóa đơn provider; cần giới hạn phía tài khoản provider phù hợp khi được cung cấp.

### 9. [P2] Quy tắc năm học cũ chỉ xem chưa được thực thi ở backend

Vị trí: [gradebook.go:62](../src/be/internal/app/gradebook.go:62), [school.go:62](../src/be/internal/app/school.go:62), [onboarding.go:146](../src/be/internal/app/onboarding.go:146).

- **Chức năng:** Lưu điểm, quản lý lớp/năm và nhập học gắn dữ liệu với năm học.
- **Vấn đề:** Các phép ghi chỉ kiểm tra có năm học, chưa kiểm tra trạng thái đóng/chỉ xem. Probe tạo năm kết thúc từ 2001 và vẫn ghi được điểm mới; trạng thái lịch sử trên FE không đủ để bảo vệ dữ liệu qua API.
- **Sửa:** Chốt trạng thái năm học authoritative ở backend, thêm migration nếu cần và guard thống nhất cho các phép ghi thuộc năm. Đóng/mở lại phải có quyền, audit và policy rõ; tài khoản dùng lâu dài không bị khóa chỉ vì năm cũ đóng.
- **Nếu bỏ qua:** Vẫn sửa được dữ liệu lịch sử bằng API dù UI đã khóa. Cần regression test cho năm hoạt động, năm chuẩn bị, năm đã đóng và phép đọc hợp lệ.

### 10. [P2] Endpoint login tạo dữ liệu vô hạn ngay cả sau khi bị giới hạn IP

Vị trí: [auth.go:98](../src/be/internal/app/auth.go:98), [001_initial.sql:27](../src/be/db/migrations/001_initial.sql:27).

- **Chức năng:** `login_limits` lưu bộ đếm theo username/IP.
- **Vấn đề:** Ghi row username trước khi kiểm tra IP, rồi commit cả khi đã bị giới hạn; không thấy cleanup cho row hết hạn. Probe 105 username ngẫu nhiên tạo đủ 105 row, gồm các yêu cầu sau lượt IP thứ 100; không cần biết hay đăng nhập tài khoản nào.
- **Sửa:** Chặn nguồn đã vượt giới hạn trước khi tạo thêm state theo username, giới hạn cardinality và dọn key hết hạn có index phù hợp. Giữ kiểm tra tài khoản chống brute force; không dựa vào map vô hạn trong RAM thay thế.
- **Nếu bỏ qua:** Endpoint công khai cho phép tăng storage liên tục dù người vận hành tưởng rate limit đã chặn lưu lượng. Thêm test request bị chặn không tăng số key và cleanup không xóa cửa sổ giới hạn đang hiệu lực.

## Should fix — độ bền vận hành và chống tái phát

### 11. [P2] Thu hồi reservation AI bị treo phụ thuộc worker đang tắt mặc định

Vị trí: [knowledge.go:365](../src/be/internal/app/knowledge.go:365), [main.go:72](../src/be/cmd/edupath/main.go:72), [compose.production.yml:16](../deploy/compose.production.yml:16).

- **Chức năng:** Chuyển yêu cầu AI cũ từ RESERVED sang UNCERTAIN để giữ tiền và cho Admin đối soát.
- **Vấn đề:** Recovery chỉ được gọi trong worker, còn production API có thể gọi AI khi có key mà worker profile `ai` đang tắt. Probe xác nhận reservation 20 phút vẫn gây `AI_BUSY` cho đến khi gọi recovery; serve hiện chỉ lập lịch hết giờ thi.
- **Sửa:** Cho API chạy recovery không gọi provider, hoặc scheduler riêng luôn hoạt động; giữ nguyên khoản reserve khi chuyển UNCERTAIN. Kiểm thử restart/crash với worker tắt và khả năng đối soát của Admin.
- **Nếu bỏ qua:** Một lần restart giữa request có thể khóa lượt AI của người dùng và giữ ngân sách không xử lý được qua màn hình đối soát hiện tại. Đây là lỗi khả dụng, cơ chế giữ tiền hiện không tự hoàn sai khoản chưa rõ.

### 12. [P2] CI chưa có cổng kiểm tra secret và lỗ hổng trên image phát hành

Vị trí: [pipeline.yml:37](../.github/workflows/pipeline.yml:37), [pipeline.yml:72](../.github/workflows/pipeline.yml:72).

- **Chức năng:** CI đang chạy test/build/vet và kiểm tra infra trước publish/deploy.
- **Vấn đề:** Không có bước secret scan hoặc vulnerability gate cho lockfile/binary/runtime image. Trường hợp cụ thể: 98 FE + 47 BE test vẫn qua, nhưng binary build pin Go 1.26.9 đã bị scanner báo advisory reachable.
- **Sửa:** Bổ sung scanner secret được ghim phiên bản, kiểm tra dependency và quét binary/image đúng digest sắp phát hành; phân biệt advisory reachable với module không dùng. Chặn release khi phát hiện vượt policy đã chốt, không tự bỏ qua mọi lỗi scanner hoặc upload secrets/image lên dịch vụ ngoài chưa được cho phép.
- **Nếu bỏ qua:** Việc rà soát hôm nay không ngăn secret mới hoặc bản vá bảo mật mới bị bỏ sót ở release tiếp theo. Secret scanning lịch sử chỉ thực hiện được khi có Git repository đầy đủ.

## Những lớp bảo vệ đã có

- JWT kiểm tra chữ ký/thuật toán/thời hạn/token version; cookie HttpOnly/SameSite Strict và Secure ở production. Đổi/reset mật khẩu, đổi phạm vi và logout có cơ chế thu hồi phiên; không thấy lưu token/mật khẩu thật vào localStorage/sessionStorage.
- Các query giá trị đầu vào chủ yếu có tham số; luồng chính có school/subject/grade/class scope và test chống truy cập chéo. Cần sửa trường hợp đa vai trò ở mục 1, không suy rộng rằng mọi permission đã được chứng minh an toàn.
- API mutation kiểm tra Origin; response API no-store, lỗi nội bộ được thay bằng thông báo chung. FE render text bằng React; xuất phiếu HTML/XML có escape; dữ liệu preview ở transport riêng, không thay thế xác thực backend.
- Đáp án chính thức bị loại khỏi payload học sinh trước công bố; quiz practice dùng snapshot và chấm ở server. Test hiện có xác minh ownership, giới hạn thời gian, revision, retry và release.
- AI keys nằm server-side; gọi provider đi qua reserve/settle dùng transaction, uncertain giữ dự phòng, không tự retry hoặc reset budget. Có lọc nguồn published và teacher review cho thay đổi học vụ quan trọng.
- Docker runtime non-root, read-only root filesystem, không publish DB/API ra host trong production override; deploy dùng app digest, host key SSH, backup trước migrate và health gate. Secrets không được đưa vào build args.

## Thứ tự xử lý và nghiệm thu

1. Sửa 1 và 6 trước: đóng đường dữ liệu riêng/đầu vào AI và quyền đọc secret local. Không rotate/sửa DB credential tùy tiện khi chưa xác định các consumer.
2. Sửa 2, 3, 4, 5, 9, 10 trước mở VPS cho người dùng; kiểm thử qua proxy, runtime DB role thực, file env production và image vừa rebuild.
3. Sửa 7, 8, 11 trước bật provider key. Kiểm thử provider giả với gọi đồng thời, timeout, crash/restart, budget bằng 0, cạn tiền và uncertain; sau đó mới thực hiện smoke AI có hạn mức được đồng ý riêng.
4. Thêm các ca regression và gate mục 12 trước release tiếp theo; lưu kết quả scan cùng digest, không chỉ tên tag hoặc kết quả source dùng toolchain khác.
5. Trước dữ liệu production thật: xác minh backup mã hóa ngoài VPS, retention, cảnh báo disk/budget và restore drill vào môi trường riêng. Script hiện có chỉ tạo backup local/checksum, chưa cấu hình đích offsite hoặc xác nhận khôi phục được.

Không báo có incident hay rò rỉ thật từ các probe này. Chưa kiểm tra VPS/SSH/DNS/TLS công khai, quyền GitHub/GHCR, branch protection, environment approval, firewall/OS hardening, OS-package CVE trong các image, backup offsite, restore thực tế hay cài đặt hạn mức tài khoản AI. Chưa có Git history để kiểm tra credential trong các commit cũ; ảnh chụp và backup binary không được OCR/khôi phục để truy tìm PII. Kết quả là audit snapshot hiện tại, không phải pentest độc lập hoặc chứng nhận bảo mật.

Tham chiếu nguyên tắc: [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html), [Go Vulnerability Database](https://go.dev/doc/security/vuln/database).
