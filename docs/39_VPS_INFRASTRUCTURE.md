# Chuẩn bị VPS và CI/CD — 21/10/2026

Current implementation/execution supersedes the historical workflow below: [56_PRODUCTION_RELEASE_EXECUTION.md](56_PRODUCTION_RELEASE_EXECUTION.md). Scanning now gates image publication, runtime registry auth is temporary and the actual deploy root uses the existing unprivileged deploy user's home. Platform restrictions on branch/reviewer protection are documented explicitly.

Update 22/10: repo đã có commit đầu trên origin/main. Người dùng muốn chuyển sang tự deploy production sau khi thuê được VPS; hiện giữ deploy thủ công cho đến khi cấu hình/kiểm chứng hạ tầng thật. Bản review local và phạm vi kiểm chứng ở [44_LOCAL_RELEASE_REVIEW.md](44_LOCAL_RELEASE_REVIEW.md).

Phạm vi được yêu cầu: viết sẵn hạ tầng triển khai. Chưa tạo VPS, cấu hình DNS/secrets, push GitHub/GHCR hoặc chạy deployment công khai. Mẫu dùng **GitHub Actions + GHCR + một VPS Linux amd64 + Docker Compose + Caddy**; nhánh mặc định giả định là `main`. Không bổ sung Kubernetes, Terraform hoặc một hệ thống backend khác.

## 1. Các thành phần

| File | Vai trò |
|---|---|
| `.github/workflows/pipeline.yml` | Test FE/BE/infra, build image; publish trên main; deploy thủ công qua environment production |
| `deploy/Dockerfile` | Multi-stage Node 22/Go 1.26.10; FE và API trong một image; runtime user 10001, có Poppler |
| `compose.yml` | Local/dev, giữ cổng loopback và worker hiện có |
| `deploy/compose.production.yml` | Image dựng sẵn; DB/API không mở cổng host; Caddy HTTPS; worker profile ai |
| `deploy/production.env.example` | Mẫu cấu hình riêng cho VPS, không dùng mật khẩu/tài khoản demo |
| `deploy/release.sh` | Lock → kiểm tra → pull digest → backup → migration → cập nhật → HTTPS health → ghi release |
| `deploy/check-compose.py` | Kiểm tra cấu hình production, không in secrets |
| `deploy/database-role.sql` | Cấp runtime role riêng; không cấp superuser, không đưa mật khẩu quản trị vào API/worker |
| `deploy/security-image.sh` | Quét binary Go và image chính xác trước cho phép deploy |
| `deploy/backup.sh` | DB dump + toàn bộ uploads + checksum; chỉ tạo COMPLETE sau khi kiểm tra định dạng |
| `deploy/systemd/` | Mẫu backup hằng ngày, chưa cài vào máy nào |
| `deploy/tests/test_infrastructure.py` | Kiểm tra các điều kiện an toàn và thứ tự deploy với Docker/curl giả lập |

API và worker dùng cùng image. Production không build source trên VPS. CI ghi source SHA vào OCI label và phát hành digest; script kiểm tra label trùng bundle trước migration. Image/tag của Postgres và Caddy có thể cấu hình riêng; cần pin digest đã thử trước pilot. Không tự nâng phiên bản major của database.

## 2. Luồng GitHub Actions

1. Pull request: quét secret toàn bộ lịch sử Git có sẵn; npm audit → npm ci/test/build; Go vet/test race với PostgreSQL 17 + pgvector thật; kiểm tra Compose/script; Docker build không push. Không dùng pull_request_target hoặc production credentials cho PR.
2. Push main: qua test/source/secret gates rồi publish `ghcr.io/<owner>/<repo>:sha-<commit>`, kèm digest, provenance và SBOM. Image theo SHA là artifact chờ kiểm tra: job image-security quét chính digest đó bằng govulncheck 1.9.0 và Trivy 0.76.1 trước khi job deploy được phép chạy. Policy chặn advisory reachable và HIGH/CRITICAL có bản vá; không tự deploy lên VPS.
Scanners được pin theo version/digest, findings secret được redact; scanner chạy local trên runner, không upload source/image lên dịch vụ phân tích ngoài. Secret history gate cần repo Git thật; snapshot máy hiện tại không có .git.

3. Chọn **Run workflow** trên main, bật input `deploy`: kiểm tra và build lại commit đó; deploy đúng digest từ job build. Job deploy dùng GitHub Environment `production`. Cần bật Required reviewers và giới hạn environment chỉ main trong cấu hình GitHub; YAML không tự tạo hoặc bật được các bảo vệ này.
4. SSH dùng host key đã xác minh, không tự trust kết quả ssh-keyscan. Bundle chỉ chứa Compose/deploy; `.env` nằm riêng trên VPS. Các release ở `/opt/edupath/releases/<sha>`, current chỉ chuyển sau health check thành công. Tên project `edupath` giữ nguyên volumes giữa các release.

Actions được ghim theo full commit SHA lấy từ repository chính thức lúc chuẩn bị. Chưa chạy workflow trên GitHub vì workspace này chưa có remote/repository được cấu hình. Nếu nhánh khác main, sửa trigger push, điều kiện container-check/image/deploy và environment branch rule cùng lúc.

### Secrets của Environment production

| Secret | Nội dung |
|---|---|
| VPS_HOST | IPv4 hoặc hostname, không có scheme/path |
| VPS_PORT | Cổng SSH, để trống dùng 22 |
| VPS_USER | Tài khoản Linux chuyên deploy, ví dụ edupath |
| VPS_SSH_KEY | Private key riêng cho deploy |
| VPS_KNOWN_HOSTS | Dòng known_hosts đã đối chiếu fingerprint qua console VPS; cổng khác 22 dùng dạng `[host]:port` |

Repo mã nguồn có thể công khai. Image phát hành phải nằm trong package GHCR riêng tư đã tồn tại. Workflow kiểm tra quyền hiển thị của package trước và sau khi push, dừng nếu không đọc được trạng thái hoặc package không còn private. Chỉ triển khai từ main bằng workflow_dispatch với deploy=true sau khi được phê duyệt.

Publish GHCR dùng GITHUB_TOKEN trong job có packages:write. VPS cần quyền pull image: nếu GHCR private, operator đăng nhập GHCR bằng token read:packages riêng, qua password-stdin, dưới đúng user deploy. Không chép token này vào repository hoặc dùng token write để pull trên VPS.

## 3. Chuẩn bị VPS một lần

Đánh giá pilot 23/10 (37 học sinh, dự phòng 50 người đồng thời): chưa đo tải trên VPS thật. Không khuyến nghị mua gói 1 vCPU/1 GB RAM/10 GB SSD cho toàn bộ stack chỉ dựa vào Go/Caddy nhẹ: còn PostgreSQL/pgvector, OS/Docker, ảnh trang PDF và worker khi bật profile AI. Mức khởi đầu đề xuất là 2 vCPU/2 GB RAM/20 GB SSD với xử lý tài liệu trước giờ học và giới hạn đồng thời; 4 GB RAM/30–40 GB SSD có thêm dư địa. Đây là đánh giá kỹ thuật, không phải cam kết tải. Không cộng các `mem_limit` như RAM tiêu thụ thực tế; chúng là trần (API 512 MB, worker 1 GB trong Compose gốc). Không build source trên VPS; cần kiểm thử đợt đăng nhập/lưu đáp án/nộp bài tập trung và giới hạn số cuộc gọi AI đang chạy trước demo. Đánh giá riêng khả năng request/chi phí của AI provider. Hạn mức tài khoản không phải giới hạn hiệu năng server.

Giá gói nhà cung cấp cần kiểm tra kỳ thanh toán và VAT: ảnh gói Platinum 1 hiển thị 109.000đ/tháng nhưng thanh toán sáu tháng (654.000đ trước VAT), không suy thành có thuê từng tháng với giá đó. Chưa mua hay triển khai VPS.

Chọn Linux amd64 có systemd, Docker Engine, Compose plugin **>=2.24.4** (cần hỗ trợ `!reset`), bash, python3, curl, tar/gzip, sha256sum và flock. Mức RAM/CPU cần đo với lớp thực tế; không coi cấu hình resource limit trong Compose là cam kết tải.

Operator tạo user `edupath`, thêm SSH public key của deploy và quyền truy cập Docker, cấp quyền sở hữu `/opt/edupath` cho user đó. Quyền Docker cho phép kiểm soát tương đương root trên host; tài khoản/key này phải được quản lý như quyền quản trị. Đây là hướng dẫn, không phải script tự đổi quyền trên máy hiện tại.

- Trỏ DNS A về VPS. Chỉ tạo AAAA nếu IPv6 hoạt động thực sự.
- Mở 80/443, giới hạn SSH phù hợp. DB và API nằm sau proxy, không publish host port. Không mở 5432/8080 ra Internet.
- Caddy tự cấp/gia hạn chứng chỉ khi DNS và 80/443 đúng; dữ liệu chứng chỉ lưu trong volume riêng.
- Tạo `/opt/edupath/releases` và `/opt/edupath/backups`, quyền user deploy; không dùng thư mục chia sẻ công khai cho backups.
- Tải mẫu `deploy/production.env.example` thành `/opt/edupath/.env`, `chmod 600`. Điền DOMAIN đúng hostname. Sinh ba secret độc lập bằng `openssl rand -hex 32` cho POSTGRES_PASSWORD, POSTGRES_RUNTIME_PASSWORD và JWT_SECRET. Giữ AI keys trống ở giai đoạn hiện tại.
- Cấu hình EDUPATH_NETWORK_CIDR, EDUPATH_DYNAMIC_CIDR (dải cấp động là subnet con) và EDUPATH_PROXY_IP nằm ngoài dải động/gateway. Mặc định 172.30.10.0/24, dải động 172.30.10.128/25, proxy 172.30.10.2. Đổi cả ba nếu trùng mạng host; chỉ IP proxy này được tin chuyển client IP.
- Pin `EDUPATH_DB_IMAGE` và `EDUPATH_PROXY_IMAGE` theo digest đã kiểm chứng. Đổi POSTGRES_PASSWORD trong .env không tự đổi mật khẩu database của volume đã tồn tại; cần quy trình rotate riêng. Không chạy down -v để giải quyết lỗi mật khẩu. Nếu mạng Compose cũ khác IPAM, cần maintenance/backup rồi tái tạo network với volumes được giữ nguyên; không tự đổi mạng giữa giờ thi.

Không chuyển `.env` local hoặc `.env.classroom-demo` lên VPS. Không chạy `seed-classroom` trên production; lệnh này đã chặn production/DB ngoài localhost.

## 4. Release đầu tiên

Sau khi có repo GitHub và environment/secrets, chạy workflow với deploy=true. Kiểm tra summary chứa image digest và source SHA. Release kiểm tra quyền .env (group/other không được đọc), secrets độc lập/đúng định dạng, giá/limit và phạm vi proxy; backup → chạy service migrate bằng tài khoản quản trị → cấp quyền edupath_runtime → chạy API/worker bằng runtime role. Production env runtime là whitelist, không có POSTGRES_PASSWORD/MIGRATION_DATABASE_URL/BOOTSTRAP_PASSWORD. Startup từ chối role quản trị. Lần đầu chưa có user, `/api/health` vẫn có thể healthy; cần bootstrap Admin riêng.

Trên VPS, ở thư mục current, operator đặt tạm BOOTSTRAP_USERNAME/PASSWORD trong private .env rồi chạy:

```bash
cd /opt/edupath/current
export EDUPATH_IMAGE="$(cat /opt/edupath/active-image)"
docker compose --project-name edupath --profile ops -f compose.yml -f deploy/compose.production.yml run --rm --no-deps -T bootstrap
```

Bootstrap chỉ chấp nhận database chưa có user. Bootstrap credentials chỉ truyền cho service bootstrap, không truyền API/worker. Xóa hai biến bootstrap khỏi .env sau khi tạo Admin. Đăng nhập qua domain HTTPS để kiểm tra cookie Secure và phân quyền, sau đó tạo tài khoản/lớp thật qua nghiệp vụ được hỗ trợ. Không dùng tài khoản fixture làm tài khoản học sinh thật.

API tự xử lý hết giờ kiểm tra; **không cần bật worker AI** để thi. Deploy mặc định dừng worker cũ. Chỉ khi có yêu cầu tích hợp AI và cấu hình đã kiểm chứng mới chạy release.sh với đối số thứ ba `--with-ai`. Workflow hiện không bật AI.

## 5. Cập nhật và sự cố

- Không deploy trong giờ lớp đang thi. Một VPS/Compose không cung cấp rolling zero-downtime; API restart làm đứt SSE và học sinh phải reconnect. Đáp án đã được server xác nhận lưu nằm trong PostgreSQL; đáp án còn pending ở client không được bảo đảm.
- Mỗi release giữ backup trước migration. `active-image`, `previous-image`, `active-revision`, `last-attempt` là metadata local; không chứa secrets. Nếu bước health/migration lỗi, current không chuyển nhưng container mới có thể đã được chạy; xem last-attempt và trạng thái container, không đoán current đang phản ánh toàn bộ runtime.
- Xem `docker compose ... ps`, logs API/proxy và health endpoint. Không in `docker compose config` chứa secrets vào log công khai.
- **Rollback code không tự rollback DB.** Chỉ dùng image trước khi đã xác nhận schema sau migration còn tương thích. Trong trường hợp đó operator chọn bundle release cũ, export EDUPATH_IMAGE từ previous-image rồi `docker compose --project-name edupath -f compose.yml -f deploy/compose.production.yml up -d --no-build --wait api proxy`. Không chạy migrate từ code cũ và không giả là đã hoàn tác dữ liệu.
- Nếu schema không tương thích, cần maintenance và khôi phục backup vào database mới sau khi kiểm chứng. Không chạy lệnh restore đè vào database lớp học đang hoạt động. Không có auto-downgrade hoặc tự xóa migration/data.

## 6. Backup và tập khôi phục

Có thể cài service/timer từ `deploy/systemd` vào `/etc/systemd/system`, rồi `systemctl daemon-reload` và `systemctl enable --now edupath-backup.timer`. Mẫu chạy khoảng **02:30 giờ Việt Nam**, có trễ ngẫu nhiên tối đa 10 phút. Operator chỉ bật sau khi current/active-image và quyền user deploy đã đúng. Chưa có lịch nào được cài bởi lượt code này.

Chỉ dùng backup có COMPLETE, kiểm tra `sha256sum -c SHA256SUMS`. Script kiểm tra pg_restore --list và tar -tzf; các bước đó chưa thay thế buổi restore drill. Copy bản mã hóa ra nơi khác VPS bằng phương án do operator cấu hình; backup cùng ổ đĩa không bảo vệ khi VPS mất. Chưa có credential/dịch vụ offsite nên không cấu hình giả là đã gửi đi. Theo dõi dung lượng và quyết định retention; script không tự xóa bản cũ.

Thử khôi phục trong môi trường riêng: tạo DB rỗng, nạp database.dump bằng pg_restore với --exit-on-error, giải nén uploads vào volume riêng, chạy đúng image tương ứng. Đối chiếu tài khoản, lớp, số bài nộp, điểm, quyền và file nguồn; không gọi AI khi diễn tập. Chỉ đưa vào vận hành sau khi đã thử khôi phục thành công trên hạ tầng thật.

## 7. Nghiệm thu

Đã kiểm chứng local: bash -n cho release/backup/security-image; 9/9 kiểm thử hạ tầng trên Linux container (gồm chặn triển khai khi backup/migration/health lỗi); actionlint 1.7.12 cho workflow; Compose production hợp nhất qua kiểm tra policy, với cả profile ai và ops được đưa vào bước kiểm tra cấu hình. Xem nghiệm thu bảo mật mới nhất tại [41_SECURITY_REMEDIATION.md](41_SECURITY_REMEDIATION.md).

Docker image build thành công trên linux/amd64 (FE và Go binary). Runtime smoke check qua với filesystem read-only, user UID 10001, OCI revision label đúng, binary API, FE index và pdftotext có trong image. Kiểm tra này chưa khởi động toàn bộ stack production hoặc thay thế kiểm thử HTTPS trên VPS. Workflow GitHub, SSH đến VPS, DNS/ACME và restore drill trên VPS chưa được chạy; cần hạ tầng và secrets thật. Không báo public deployment hoặc production-ready chỉ từ việc có các file này.

Tài liệu chính thức tham chiếu khi chuẩn bị: [GitHub publish Docker images](https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images), [GHCR](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry), [Docker Compose up](https://docs.docker.com/reference/cli/docker/compose/up/).
