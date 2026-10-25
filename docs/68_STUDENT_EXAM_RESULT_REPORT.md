# 68 — Báo cáo bài kiểm tra cho chính học sinh

## Phạm vi local đã triển khai và kiểm thử —24/10/2026

Owner cho tiếp tục big update sau khi xem báo cáo đầu việc và chốt quy trình treo máy. Yêu cầu báo cáo trong docs59 chuyển từ note sang triển khai local/QA trong đợt này. Chưa push, deploy, tự công bố kết quả thật hoặc làm demo QR. Học liệu toàn chương trình còn chờ bộ PDF các bài khác.

## Quyết định và hợp đồng

- Chỉ khi bài đã nộp, phiên COMPLETED và giáo viên đã công bố thì học sinh được xem điểm và trạng thái chấm bài của chính mình. Không cần giáo viên ghi điểm vào Sổ liên lạc trước. Không thay đổi quyền công bố, tính điểm hoặc luồng ôn luyện có lời giải.
- GET `/api/sessions/{id}` và stream cùng serializer giữ kiểm tra school/course/class/participant hiện hành. Student payload không trả `correct`, `explanation`, source ids hoặc khóa đáp án kể cả sau công bố. Teacher APIs vẫn có dữ liệu theo quyền hiện hành.
- Sau công bố, Session bổ sung `result`: `total`, `correct_count`, `incorrect_count`, `unanswered_count`, `questions[{id,position,stem,outcome}]`. `outcome` là CORRECT/INCORRECT/UNANSWERED; chỉ trạng thái, không phương án đúng/lời giải. Thứ tự là đề đã giao cho chính học sinh, kể cả câu/phương án đã đảo. Bỏ trống hoặc tombstone là UNANSWERED.
- Điểm lấy từ score/max_score đã chấm; số câu đúng không thay thế điểm có trọng số. Giao diện hiển thị điểm quy đổi thang10 và điểm gốc để đối chiếu. Không dùng AI.
- Xem ngay ở màn sau nộp khi đã công bố, hoặc mở lại từ Tiến bộ → Kết quả kiểm tra của chính học sinh. Giáo viên/phụ huynh không dùng entry này để mở report học sinh. Trang chờ công bố không có số đúng/sai hay trạng thái câu.
- Preview dùng cùng giao diện/hợp đồng với dữ liệu tab-local và kiểm tra quyền/state phù hợp. Chỉ bổ sung parity cho feature này, không triển khai bộ demo QR mới. Không fake backend persistence.
- Không migration; không thay đổi điểm, evidence, gradebook hoặc audit của các thao tác nộp/công bố hiện có. Thay đổi so với code cũ: bỏ answer key/explanation đã trả sau release; đây là chủ đích theo yêu cầu mới của owner, không phải giữ hành vi cũ.

## Nghiệm thu

Backend: trước/sau nộp/công bố; đúng/sai/bỏ trống/xóa đáp án; điểm trọng số; đảo câu/lựa chọn; không lộ khóa/lời giải; từ chối người khác, parent và scope khác. Teacher access và practice không bị thay đổi. Kiểm tra serializer dùng cho stream.

Frontend/preview: summary + từng câu, entry từ Tiến bộ, loading/error/retry, chưa công bố, dài/rỗng; desktop/mobile; không AI tương tác trong bài thi. Không coi build là nghiệm thu thị giác.

### Kết quả thực thi

- Toàn bộ backend suite qua PostgreSQL đạt, không có skip; gồm quyền/scope, chưa công bố, đảo đề/phương án, tombstone bỏ trống, điểm có trọng số và không cần gradebook. Ba assertion cũ mong đợi trả answer key sau release đã đổi theo chủ đích của hợp đồng mới. Log private: `data/review/noted-refinements/backend-test-latest.log`.
- Frontend150 tests/34 files đạt, TypeScript/Vite build đạt; cảnh báo bundle size có sẵn vẫn còn. Test mới kiểm tra nội dung, điểm quy đổi, dữ liệu rỗng và safe preview payload.
- Browser QA authenticated trên localhost5181: học sinh mở lại phòng, thấy2/3 câu đã trả lời, AI khóa; nộp qua modal; sau đóng vẫn chỉ thấy chờ công bố; sau RELEASE báo cáo tự hiện. Xem lại từ Tiến bộ, tải lại rồi mở lại vẫn đúng. GET và SSE thực tế đều không có `correct`, `explanation`, `source_ids`; một câu đúng trọng số5, sai trọng số2, bỏ trống trọng số3 cho điểm5/10 và số câu1/1/1.
- Desktop1366×768 và mobile390×844 đã xem trực tiếp summary, câu dài, ba trạng thái và nút mở lại trong Tiến bộ; mobile documentWidth390, không radio/textarea/chat tương tác. Preview cùng component đã kiểm tra desktop/mobile, quay về Tiến bộ. Preview fixture nhỏ chỉ nối báo cáo minh họa7/10 hiện có, không phải bộ kịch bản QR.
- QA artifact: một deck/plan có tiền tố `QA bao cao`, một participant/attempt và evidence trên **bản clone QA5181 lớp6A4**. Dùng credential pilot ngoại lệ username=password đã được owner xác nhận; không đổi/reset mật khẩu. Lần thử credential khởi tạo cũ bị401 trước mọi write. Không dùng nhóm6QA50 vì mật khẩu các tài khoản synthetic cũ không được lưu sau lần đổi trước. Không sửa lớp/phân công, không ghi gradebook; không chạm pilot5180 hoặc production. Receipt và ảnh ở ignored `data/review/noted-refinements/student-report/`.
- QA image `sha256:a4a36470aac5f1a87c080019bdcbf8ac2032e04bcf635b030506f733fe574ca1`; FE `index-D8q9wDwO.js` / `index-Bh8BMBOe.css`. Chưa push/deploy. Không gọi AI trả phí. Owner QA cuối chưa thực hiện; gián đoạn mạng/tải lớn ở browser chưa phải nghiệm thu của đợt này.
