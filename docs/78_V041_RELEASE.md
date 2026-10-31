# 78 — Phát hành v0.4.1: Khám phá giao diện với dữ liệu mẫu

## Quyền và phạm vi — 31/10/2026

Owner chấp thuận release phiên bản đã test tại5183 lên production. Phạm vi docs77: dữ liệu minh họa xuyên role trong bộ nhớ frontend, SGK Tin học6 đã xuất bản, bỏ công cụ demo cũ và lựa chọn tổ trưởng riêng. Giáo viên kiêm tổ trưởng dùng chung workspace; server roles/quyền không đổi.

Được chốt source/PR, chạy CI, scan exact image, publish private GHCR, backup mới và deploy theo immutable digest. Không promote database QA, reset production, đổi tài khoản/provider secrets/trần USD2 hoặc gọi AI trả phí. Không có migration mới; pipeline vẫn kiểm tra migrations idempotent.

236 FE tests và build đạt; browser preview/authenticated desktop/mobile của docs77 còn áp dụng, menu role đã kiểm tra lại31/10. Source snapshot Gitleaks không phát hiện secret. Repo private, main remote vẫn là source v0.4.0 khi chuẩn bị. Đối soát baseline production thực hiện tại VPS, không xuất hàng dữ liệu về máy: schema032,15 bảng, không có phiên thi IN_PROGRESS, capUSD2. Hash hàng và secret chỉ lưu private trên VPS để đối soát sau release.

Đóng gói tĩnh71 PDF+71 WebP và tên hiển thị theo ngoại lệ owner docs77. Không đưa PDF nháp, bản sao database, credentials, điểm thật hoặc uploads riêng vào source/image. Quy tắc cũ loại toàn bộ PDF/danh tính khỏi Git không áp dụng cho đúng các tài nguyên demo được owner cho phép này.

Giữ previous image và backup DB/uploads mới trên VPS. Pipeline backup trước migration; kiểm checksum trước khi báo hoàn tất. Kết quả PR/CI, source SHA, immutable digest và post-deploy được bổ sung sau khi có bằng chứng. Bằng chứng private: `data/review/release-v041`.

Giới hạn giữ nguyên: demo dùng nội dung AI chuẩn bị sẵn, tab độc lập và F5 reset; không chứng minh chất lượng provider thật. TBM vẫn hoãn. Không chạy lại toàn bộ QA học vụ không bị thay đổi; CI bắt buộc vẫn chạy đủ.
