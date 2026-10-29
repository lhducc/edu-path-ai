# 71 — Bổ sung dữ kiện bài tập trang43

## Chẩn đoán25/10/2026

Owner phản hồi AI production không đọc được các phương án trong phần đầu Bài9. Đọc source xuất bản qua API xác nhận trang43 có đoạn “Các lựa chọn đầy đủ được thể hiện trong PDF” thay vì đủ hai câu hỏi/A–D. PDF ảnh đúng, nhưng trợ lí nhận chữ trong chunks, không tự nhìn ảnh PDF. Đây là thiếu dữ liệu ở bước biên soạn của đợt70, không phải lỗi budget hay cần nới policy để đoán đáp án.

Tuyên bố học liệu đã chuẩn bị đầy đủ trong70 cần hiểu lại: số trang/phần và ánh xạ đã kiểm tra, nhưng tính đầy đủ dữ kiện giải từng bài tập chưa đạt. Các phần tóm tắt thay cho đề/phương án ở học liệu mới cần rà bổ sung trước khi xác nhận toàn bộ bài tập được AI hỗ trợ. Không dùng việc sửa một trang để khẳng định đã khắc phục tất cả.

## Bản sửa và kiểm chứng

Đối chiếu ảnh PDF trang43: bổ sung nguyên văn hai câu hỏi, mỗi câu đủ A–D; giữ phần kiến thức nguy cơ và chunk phần học thứ2. Không ghi suy luận đáp án như thể sách có đáp án sẵn. Không sửa PDF, khung chương trình hay prompt.

Production chỉ đọc, đã chuẩn bị patch private. Local5181 đã tạo revision qua API cá nhân có edit/review, lưu nội dung, submit/publish; phiên bản cũ archive theo workflow hiện hữu. PDF checksum/document ID giữ nguyên; cả hai chunk phần học được giữ. Student-facing lesson trả nội dung mới và không còn bản tóm tắt cũ. Truy vấn scoped retrieval cùng LIMIT6 với tin nhắn “C D” có đầy đủ phương án của cả hai câu. Không gọi AI trả phí nên chưa tuyên bố nghiệm thu câu trả lời model thật.

Patch/revision receipt: ignored `data/review/curriculum-release/page43-*`. Release package/receipts gốc được giữ nguyên để có baseline; importer chủ động dừng nếu nội dung đã thay đổi, không chạy lại để ghi đè revision.

## Production đã xuất bản — 25/10/2026

Owner duyệt riêng “Duyệt xuất bản bản sửa trang43”. Backup DB/uploads mới tại `/home/deploy/edupath/backups/edupath-20261025T100459Z-OeSAnO`, copy về private, kiểm tra SHA256 và phục hồi DB riêng đạt (46 nguồn xuất bản).

Đã tạo revision `6e2803f2a429984a1b5adf203c354e43`, lưu nội dung, submit/publish bằng tài khoản cá nhân có quyền; bản cũ `5963385a65995221afe942a669fdbc2e` chuyển archive và được giữ lại. PDF checksum/document ID không đổi; chunk phần học thứ2 nguyên vẹn. Các nguồn xuất bản khác giữ nguyên, tổng46 nguồn active. Không deploy image hoặc sửa trực tiếp DB.

Đọc lại lesson bằng học sinh production đạt. Truy vấn retrieval production đúng section/LIMIT6 với “C D” trả2 chunks, có đủ hai câu/A–D ở revision mới, không lấy revision cũ. Biên nhận `page43-production-verification.json` giữ private. Không reset dữ liệu/ngân sách và không gọi AI tính phí; chất lượng câu trả lời provider sau sửa chưa được thử trực tiếp.
