# 76 — Phát hành v0.4.0: Ôn luyện, kiểm tra và bảng điểm

## Phạm vi và quyền thực hiện — 29/10/2026

Owner yêu cầu "deploy bản mới luôn nhé bạn" sau QA bản tích hợp5183. Quyền này bao gồm chốt source/PR, CI, scan image, backup mới, migration và kiểm tra production. Không reset database, promote dữ liệu QA, đổi tài khoản/mật khẩu, provider key hoặc trần USD2. Không gọi AI trả phí để smoke.

Giữ ngân hàng câu hỏi chung; tạo đề hỏi tên trước rồi vào trình soạn rộng; nhập Word có review/chỉnh sửa/loại câu; Ôn luyện chỉ thống kê đúng/sai/chưa trả lời, không điểm/tự luận. Kiểm tra có điểm, nhiều dạng câu, các phiên lớp độc lập trên trang đề chung; quy tắc thu theo số lần rời màn hình tự nhập, sửa trước START, khóa sau START. Tự luận dùng đáp án tham chiếu của giáo viên, AI gợi ý ngữ nghĩa theo bước0.5 kèm giải thích, giáo viên quyết định. Bảng điểm theo môn có ĐGTX/GK/CK; TBM để — do owner hoãn công thức. Các backlog khác không nằm trong phát hành này.

Migration021→032 đã diễn tập trên bản sao production; dữ liệu gốc của15 bảng bảo toàn. Agent QA ghi tại docs74 checkpoint28;229 FE tests/build, backend/HTTPS end-to-end và browser preview/authenticated đạt trong phạm vi kiểm tra. Chất lượng provider AI thật chưa nghiệm thu, không tuyên bố đã kiểm chứng bằng model trả phí.

## Các cổng phát hành

Repo private đã xác minh. Branch protection API trả403 do gói GitHub hiện tại; vẫn đi qua PR và chỉ merge sau CI. Quyền token local không đọc được package; workflow kiểm tra package private trước/sau khi push image bằng GITHUB_TOKEN, không bỏ gate. Không dùng image QA incremental để phát hành: CI build từ exact release commit, scan trước publication, deploy theo immutable digest.

Giữ image cũ và backup DB/uploads mới. Rollback image không đảo migration; phải đối soát dữ liệu phát sinh trước khi phục hồi DB. Bằng chứng private thuộc data/review/release-v040, không Git/image. Kết quả triển khai sẽ được ghi sau khi kiểm chứng.

## Kết quả phát hành — 29/10/2026

- PR #6: https://github.com/lhducc/edu-path-ai/pull/6; PR CI40836097648 đạt đầy đủ, gồm container scan.
- Source/merge SHA `f0d8469924d58e12d77da4fd17ad084a799b49f7`; release https://github.com/lhducc/edu-path-ai/releases/tag/v0.4.0.
- Pipeline production40837026172 đạt frontend/backend race/infrastructure/source secret/image scan/private registry/deploy: https://github.com/lhducc/edu-path-ai/actions/runs/40837026172. Run push trùng40836959721 hủy trước publication; run deploy chạy lại mọi gate, không bypass.
- Image được quét trước publication và đang chạy: `ghcr.io/lhducc/edu-path-ai@sha256:06821a2565eee15046853e28c653f18afa44ffddb28f428e660b75a385dad59f`.
- Previous image giữ lại: `ghcr.io/lhducc/edu-path-ai@sha256:180819a3b6d0033564ca9f33e709515bff38adcda0d57551c8ae69810d19b507`.
- Backup trước phát hành `/home/deploy/edupath/backups/edupath-20261029T073321Z-CXZAKd` đã copy private về local, xác minh checksum72 PDF, phục hồi database riêng và diễn tập021→032 bằng candidate đã QA; chạy migration lặp không đổi các hàng gốc.
- Backup mới ngay trước migration do pipeline tạo: `/home/deploy/edupath/backups/edupath-20261029T075119Z-ZzR0Ql`; copy off-host vào private release-rehearsal/release-v040-final-backup, SHA256/72 PDFs đạt. Không gọi bản sao QA là backup production.

Production hiện schema032, API/DB healthy. Đối chiếu từng hàng gốc trong15 bảng trước/sau đạt, bao gồm users/classes/enrollments/học liệu/bank/điểm/phiên/bài làm/tiến độ/AI ledger. Hash provider keys/JWT, runtime cap và DB capUSD2 giữ nguyên. Không reset/đổi mật khẩu/quyền hoặc promote QA. Không có phiên IN_PROGRESS khi kiểm tra trước phát hành; phòng chờ gốc và hai phiên completed được giữ.

HTTPS smoke teacher/student đạt: shared bank, decks, class sessions, report-card theo môn,17 bài; học sinh bị chặn bank/admin/knowledge workspace. Browser giáo viên production1280x720: tải đúng assets index-BGdP7tBm.js/index-BD8FFZjP.css, trang Kiểm tra có đề trên/phiên dưới, mở đề rồi thoát chưa sửa không modal. Trang có thể giữ HTML cũ trong cache cho tới khi reload; reload đã xác nhận lấy đúng bản mới. Ảnh private production-test-page.png. Mobile dựa trên bằng chứng QA cùng assets, không tuyên bố kiểm tra browser mobile mới trên production.

Giới hạn còn lại: TBM theo quyết định hoãn; chất lượng provider AI thật chưa nghiệm thu bằng paid calls. Không dùng điểm học sinh thật hoặc tạo dữ liệu học tập production để smoke. Các kiểm chứng/receipts private ở data/review/release-v040; không gửi DB/khóa/ảnh QA lên Git hay image. Ghi chú hậu phát hành này local-only, không tự phát hành thêm image chỉ để đẩy docs.
`nVPS cleanup29/10 (owner approved): under .deploy.lock removed only unused app image IDs81c31487a11e,705107117df0,b84668d4dfbe without force. Retained active06821a2565ee, rollback180819a3b6d0 and running PostgreSQL/Caddy. Images7 to4, Docker image usage1.39GB to1.133GB; three containers remain healthy. No volume/database/upload/backup/registry deletion. HTTPS health checked after cleanup.
