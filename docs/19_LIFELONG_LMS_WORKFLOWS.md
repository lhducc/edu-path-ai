# Luồng LMS được xác nhận — 16/10/2026

**Yêu cầu mới19/10, chưa triển khai:** [25_SCHOOL_SETUP_DISCOVERY.md](25_SCHOOL_SETUP_DISCOVERY.md) thay định hướng mã nhập tay/username hs.khóa.mã và intake gộp bằng hồ sơ→khóa→xếp lớp, mã/username tự sinh ổn định và onboarding khóa mới. Mẫu mã cụ thể/chuyển đổi tài khoản cũ chưa chốt. Không cấp lại tài khoản mỗi năm. SĐT phụ huynh hỗ trợ đối chiếu, không tự xác minh quyền. Đã xác nhận cho bàn giao tài khoản kèm mật khẩu tạm bằng file cả lớp qua giáo viên, không bắt buộc gửi riêng. Học sinh gặp vấn đề liên hệ giáo viên để hỗ trợ reset; quyền thực hiện reset cần chốt riêng, chưa đổi quyền Admin hiện tại. Vẫn đổi mật khẩu lần đầu; chưa yêu cầu chuyển sang mật khẩu chung.

**Hiệu chỉnh mới nhất:** xem `20_CLASS_CURRICULUM_AND_STAFF_SCOPE.md`. Nhập học/chuyển lớp không chọn môn riêng; chương trình thuộc lớp. Tổ trưởng theo môn, Admin/phụ huynh theo trường, không gắn lớp giả. Nội dung dưới đây về chọn môn lúc nhập học/chuyển môn cũ đã được thay thế bởi hiệu chỉnh này.

Người dùng xác nhận triển khai đề xuất trao đổi: hồ sơ học sinh xuyên suốt cấp THCS; khóa khác năm học/lớp; username sinh từ khóa và mã học sinh; mật khẩu tạm riêng, đổi lần đầu; phụ huynh do nhà trường xác minh và liên kết; sổ điểm phân biệt kết quả kiểm tra; ngân hàng câu hỏi phục vụ ôn luyện và kiểm tra; giáo viên chỉ thấy môn được giao. Chỉ local/dev.

## Quy tắc triển khai

- Khóa có mã ổn định do Admin nhập (ví dụ k01), tên và năm nhập học. Không suy ra khối hiện tại từ khóa. Mã học sinh ổn định và duy nhất trong trường, giữ số 0 đầu; chuẩn username `hs.<mã-khóa>.<mã-học-sinh>` viết thường. Xung đột username toàn hệ thống được báo, không tự đổi mã.
- Import có bước xem trước, báo lỗi theo dòng; xác nhận được kiểm tra lại trong transaction, không upsert hồ sơ hoặc reset mật khẩu khi import lại. Credential chỉ trả về một lần khi cấp/reset, không ghi audit/log/localStorage. Mật khẩu tạm ngẫu nhiên riêng hết hạn sau 7 ngày; Admin được cấp lại sau xác minh, thu hồi JWT cũ. Cấu hình này là thời hạn vận hành kích hoạt, không phải quy định học vụ.
- Tài khoản mới cần đổi mật khẩu. Trước khi đổi chỉ được me/logout/password-change; backend chặn tất cả dữ liệu học tập. Đổi mật khẩu kiểm tra mật khẩu hiện tại và thu hồi JWT cũ. Không bắt đổi hồi tố tài khoản đã tồn tại.
- Enrollment lưu lịch sử lớp/năm học riêng. Chuyển lớp kết thúc enrollment cũ và mở enrollment mới có audit; không đổi lớp trên điểm lịch sử. Không tự lên lớp, không xóa điểm cũ. Liên kết phụ huynh theo ID học sinh, hiển thị mã/khóa để đối chiếu, một-nhiều hai chiều.
- Sổ điểm lưu điểm đạt/điểm tối đa, học kỳ 1/2, năm học, môn, tác giả và nguồn kiểm tra hoặc nhập ngoài. Bản nháp chưa được gia đình thấy. Giáo viên xác nhận công bố; sửa điểm đã công bố cần lý do và lịch sử. Không tính điểm học kỳ/xếp loại khi chưa chốt công thức.
- Ngân hàng câu hỏi có bản nháp, giáo viên duyệt để sử dụng, phân biệt PRACTICE và TEST. Lượt ôn và đề thi giữ snapshot câu hỏi; sửa ngân hàng không đổi lịch sử. Ôn luyện không ghi điểm chính thức và không tự gộp vào mastery kiểm tra. AI hiện có tiếp tục theo ngữ cảnh đã duyệt; không bổ sung quyền quyết định cho AI.

## Chưa quyết định

Quy tắc điểm học kỳ, thi lại/vắng thi, promotion tự động, quyền lịch sử giáo viên khi hết phân công, OCR/import Word phức tạp, tự liên kết phụ huynh bằng mã và thông báo SMS/email vẫn mở. Không triển khai mặc định.

## Hướng dẫn vận hành local

1. Admin xác nhận năm học và cấu hình Chương trình môn học tại Lớp học. Tại Khóa & nhập học, tạo khóa, chọn lớp/năm và dán hai cột tab `mã → họ tên` (không tiêu đề, tối đa 100 dòng). Lớp có thể nhập học trước khi cấu hình môn; không tự mở Tin học.
2. Xem trước lỗi theo dòng, xác nhận cấp riêng từng tài khoản. Phiếu chứa mật khẩu tạm chỉ có ở response/lần cấp; đóng trang hoặc mất response thì Admin xác minh và cấp lại từ chi tiết tài khoản, không import lại để reset.
3. Tại Liên kết phụ huynh, đối chiếu mã học sinh/username/khóa, xác nhận quan hệ, cấp tài khoản riêng. Phụ huynh có tài khoản rồi thì thêm liên kết con, không tự gộp theo tên hoặc số điện thoại.
4. Giáo viên mở Ngân hàng câu hỏi, soạn hoặc tải **một câu JSON** vào bản xem trước, chọn lớp và KnowledgeUnit, lưu nháp rồi duyệt. Định dạng: `stem`, `choices` (4 chuỗi), `correct` (0–3), `unitId`, `weight`, `difficulty` (EASY/MEDIUM/HARD), `explanation`. Đây không phải import Word/PDF hay import hàng loạt câu hỏi. Câu ngân hàng hiện thuộc giáo viên/lớp/môn/khối được phân công; chưa quyết định kho chia sẻ toàn trường.
5. Ôn luyện lấy tối đa 20 câu PRACTICE đã duyệt của lớp/môn/khối, một lượt chưa nộp tại một thời điểm cho mỗi môn/khối. Hệ thống chấm và mở giải thích khi nộp, giữ tối đa 20 lượt gần đây trên UI; dữ liệu các lượt không bị xóa. Lựa chọn chưa nộp chỉ trong trang đang mở, chưa có autosave/offline cho practice. Không ghi mastery chính thức hoặc sổ điểm.
6. Soạn đề có thể chọn câu ngân hàng đã duyệt, được giữ nguyên phiên bản và nguồn. Câu ôn luyện đã công khai được đánh dấu khi đưa vào đề. Sửa câu cần tạo/duyệt phiên bản mới; đề đã xuất bản giữ snapshot cũ.
7. Sổ điểm: ghi bài kiểm tra COMPLETED thành bản nháp theo học kỳ, hoặc nhập điểm riêng lẻ. Tải bảng điểm TSV/TXT dùng ba cột tab `mã → điểm → điểm tối đa`, dấu chấm thập phân, không tiêu đề. Xem trước và xác nhận transaction toàn bộ, một dòng sai chặn cả đợt. Mã đợt nhập và checksum chặn gửi lặp/nội dung trùng.
8. Giáo viên rà soát từng điểm trước khi công bố. Sửa điểm nhập ngoài đã công bố cần lý do và revision đúng; audit giữ giá trị trước. Điểm lấy từ bài kiểm tra không cho sửa số điểm rời nguồn vì chưa có chính sách chấm lại. Sổ liên lạc chỉ hiện điểm công bố, có lọc năm/môn/học kỳ, không tính điểm tổng kết tự động. Nhận xét/lộ trình dùng luồng visibility hiện có.

Chuyển lớp thủ công giữ mã/tài khoản/điểm cũ, kết thúc enrollment cũ, lấy chương trình của lớp đích và thu hồi JWT. Không chuyển khi còn tham gia phòng WAITING_ROOM/IN_PROGRESS. Kiểm tra lại enrollment/token ở thao tác join để ngăn yêu cầu đã xác thực trước khi chuyển lớp.

Tài khoản tồn tại trước migration không bị bắt đổi hồi tố hoặc bị tự đặt mã/khóa. Enrollment đơn lớp được bảo toàn từ assignments; tài khoản có nhiều lớp legacy cần đối chiếu, không đoán lịch sử. Hiện luồng nhập học tạo hồ sơ mới; chuẩn hóa mã/khóa cho hồ sơ legacy chưa có công cụ bulk riêng. Không tự tạo khóa/năm/điểm giả trong database thật.

## API và dữ liệu

Migrations 008–009 thêm Cohort, StudentProfile, Enrollment, trạng thái mật khẩu tạm, bank item/version, practice snapshot, grade entry và grade import. Các khóa ngoại giữ scope trường, lớp/khối/năm học và KnowledgeUnit.

- `POST /password`, `POST /admin/users/{id}/reset-password`.
- `GET /admin/intake`, `POST /admin/cohorts`, `POST /admin/intake` (`confirm=false/true`).
- `POST /admin/parents` (explicit `verified`), `GET /students/{id}/enrollments`, `POST /admin/students/{id}/transfer`.
- `GET/POST /bank`, `PUT /bank/{id}`, `POST /bank-versions/{id}/approve|archive`.
- `POST /practice`, `GET /practice/{id}`, `POST /practice/{id}/submit`, `GET /practice-history`.
- `GET/POST /gradebook`, `PUT /gradebook/{id}`, `POST /gradebook/{id}/publish`, `POST /sessions/{id}/record-grades`, `POST /grade-imports` (`confirm=false/true`).

Tất cả đường dẫn có prefix `/api`; context môn/khối không cấp quyền. Dữ liệu AI/provider và prompt hiện có không bị thay đổi trong đợt này; chưa dùng điểm nhập ngoài làm input cho AI parent summary. Không gọi provider có phí.
