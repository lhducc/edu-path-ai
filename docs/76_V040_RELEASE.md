# 76 — Phát hành v0.4.0: Ôn luyện, kiểm tra và bảng điểm

## Phạm vi và quyền thực hiện — 29/10/2026

Owner yêu cầu "deploy bản mới luôn nhé bạn" sau QA bản tích hợp5183. Quyền này bao gồm chốt source/PR, CI, scan image, backup mới, migration và kiểm tra production. Không reset database, promote dữ liệu QA, đổi tài khoản/mật khẩu, provider key hoặc trần USD2. Không gọi AI trả phí để smoke.

Giữ ngân hàng câu hỏi chung; tạo đề hỏi tên trước rồi vào trình soạn rộng; nhập Word có review/chỉnh sửa/loại câu; Ôn luyện chỉ thống kê đúng/sai/chưa trả lời, không điểm/tự luận. Kiểm tra có điểm, nhiều dạng câu, các phiên lớp độc lập trên trang đề chung; quy tắc thu theo số lần rời màn hình tự nhập, sửa trước START, khóa sau START. Tự luận dùng đáp án tham chiếu của giáo viên, AI gợi ý ngữ nghĩa theo bước0.5 kèm giải thích, giáo viên quyết định. Bảng điểm theo môn có ĐGTX/GK/CK; TBM để — do owner hoãn công thức. Các backlog khác không nằm trong phát hành này.

Migration021→032 đã diễn tập trên bản sao production; dữ liệu gốc của15 bảng bảo toàn. Agent QA ghi tại docs74 checkpoint28;229 FE tests/build, backend/HTTPS end-to-end và browser preview/authenticated đạt trong phạm vi kiểm tra. Chất lượng provider AI thật chưa nghiệm thu, không tuyên bố đã kiểm chứng bằng model trả phí.

## Các cổng phát hành

Repo private đã xác minh. Branch protection API trả403 do gói GitHub hiện tại; vẫn đi qua PR và chỉ merge sau CI. Quyền token local không đọc được package; workflow kiểm tra package private trước/sau khi push image bằng GITHUB_TOKEN, không bỏ gate. Không dùng image QA incremental để phát hành: CI build từ exact release commit, scan trước publication, deploy theo immutable digest.

Giữ image cũ và backup DB/uploads mới. Rollback image không đảo migration; phải đối soát dữ liệu phát sinh trước khi phục hồi DB. Bằng chứng private thuộc data/review/release-v040, không Git/image. Kết quả triển khai sẽ được ghi sau khi kiểm chứng.
