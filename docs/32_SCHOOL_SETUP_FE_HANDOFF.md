# Bàn giao setup FE F3–F8 — 20/10/2026

**Quyết định format mới 23/10:** dùng K1 + ba chữ số 001–999; username tên + viết tắt + mã. Ví dụ K01/năm chữ số bên dưới là lịch sử. Prototype đã cập nhật và 68 tài khoản pilot đã được hiệu chỉnh theo [51](51_PILOT_SCHOOL_SETUP.md); chưa đồng nghĩa toàn bộ onboarding BE đã hoàn thiện.

## Phạm vi

Thực hiện theo yêu cầu người dùng và docs31. Chỉ React/TypeScript, adapter bộ nhớ và dữ liệu tổng hợp; không thay Go, DB, migration, provider AI hoặc quyền thực trên server. Đây là nghiệm thu prototype FE, không phải chứng nhận sẵn sàng dùng học sinh thật.

## Cách mở và demo

Trong `src/fe`: `npm run dev`, mở `/?preview=1`. Dữ liệu chỉ trong tab; reload về fixture mặc định. Mở **Bản xem thiết kế**:

- **Bắt đầu trường trống**: chỉ Admin + khối6–9 + môn/chương trình nền; tự tạo toàn bộ dữ liệu theo luồng dưới.
- **Demo chuyển năm:38 lên lớp,2 lưu ban**: trường có40 hồ sơ, tài khoản đã cấp, lớp6A1 năm2026–2027, một giáo viên Tin học. Năm2027–2028 đã chuẩn bị nhưng chưa xếp lớp. Kết quả38 lên7/2 lưu6 là dữ liệu fixture do nhà trường xác nhận sẵn, không phải thuật toán tự lên lớp.
- **Đặt lại dữ liệu mẫu**: trở về demo học tập cũ. Các nút này chỉ thay dữ liệu tổng hợp trong tab đang thao tác, không ảnh hưởng DB/tab khác.
- Vai trò chưa có người dùng bị khóa. Khi tạo tài khoản, có thể chuyển vai trò và chọn người ở **Tài khoản đang xem**. Chuyển vai trò là công cụ demo, không phải đăng nhập thật bằng các mật khẩu minh họa.

### Luồng trường trống

1. Năm học → thêm mẫu6A1/6A2/7A1 tùy trường → Chuẩn bị năm học → xem trước/chỉnh tên/bỏ chọn → xác nhận. Mở ngay đúng năm vừa tạo.
2. Khóa học sinh → Tạo khóa → Học sinh → Thêm hồ sơ. Chọn nhập từng em hoặc hàng loạt, khối và năm tiếp nhận. Chưa biết năm có thể để Chưa xác định.
3. Hàng loạt: dán tối đa200 dòng, không có tiêu đề, các cột Tab: họ tên, ngày sinh YYYY-MM-DD, người giám hộ, SĐT. Hai cột cuối tùy chọn. Có nút điền12 hồ sơ tổng hợp để thử phân trang. Preview có lỗi theo dòng, mã/username dự kiến; hủy không ghi, còn lỗi không cho xác nhận; confirm kiểm tra lại toàn nhóm.
4. Cán bộ nhà trường → Cấp tài khoản nhân sự. Giáo viên chọn một/nhiều môn chuyên môn, không cần lớp/khối lúc tạo; tổ trưởng giữ tài khoản và phạm vi riêng. Chuyên môn không sinh TeachingAssignment/quyền lớp.
5. Lớp học → chọn năm/khối/lớp. Sơ đồ trái: GVCN và HS, phải: GVBM. Chọn học sinh mở vùng chọn riêng trong workspace, có tìm kiếm, phân trang8 em và chọn các em hợp lệ trên trang. Chọn qua trang/bộ lọc được giữ, số chọn là toàn bản nháp.
6. Chọn chủ nhiệm/bộ môn. Thiếu ảnh dùng icon UserRound; dữ liệu có avatarUrl được render thành ảnh. GVCN đã có lớp cùng năm hiện lớp và nút chọn disabled; GVBM có số/danh sách lớp đang dạy trong năm. Gỡ chủ nhiệm cũ có xác nhận riêng và không tự chuyển sang lớp mới.
7. Lưu nháp rồi mở lại, hoặc Xem thay đổi & xác nhận. Đóng khi có lựa chọn chưa lưu có lựa chọn bỏ thay đổi/tiếp tục. Xác nhận lớp có thể còn thiếu giáo viên trong demo; học sinh phải có ít nhất1 em. Sau chốt, không sửa danh sách HS ở workspace này; phân công giáo viên còn chỉnh được khi hợp lệ. Chuyển HS giữa lớp cần luồng riêng, không âm thầm thêm trùng.
8. Sau chốt, cấp tài khoản cho các em chưa có ngay trong lớp hoặc Tài khoản gia đình. Phiếu có lớp/năm, mật khẩu tạm một lần, xuất Excel hoặc In/Lưu PDF. Đóng phiếu không lấy lại password từ snapshot. Cấp lặp bỏ qua em đã có, không reset hàng loạt.
9. Trong chi tiết học sinh đã có account: Demo học sinh đã đổi mật khẩu → trạng thái Đã kích hoạt; không có thao tác xem password. Reset có xác nhận/hủy, trả mật khẩu tạm mới vào phiếu và về Chờ đổi mật khẩu. Đây là thay đổi trạng thái minh họa; thu hồi phiên thật/đổi mật khẩu thật thuộc BE.
10. Cấp/liên kết người giám hộ ngay từ hồ sơ đã biết học sinh: ID con được điền sẵn, tên/SĐT từ thông tin hồ sơ, username gợi ý ph.<username HS>. Người dùng phải xác minh quan hệ. Người đã có account được liên kết thêm con; không tự ghép theo SĐT. Có thể thêm nhiều người giám hộ qua các liên kết riêng.

### Luồng năm sau

1. Tạo mẫu lớp đích và mapping lớp nguồn; khi tạo năm, chọn năm nguồn. Mẫu chỉ sinh lớp và danh sách đề xuất; không tự tick xác nhận enrollment.
2. Khi chọn HS, nguồn mặc định theo mapping đã cấu hình và được đổi. Chưa có kết quả: checkbox bị khóa, Admin xác nhận lên lớp/lưu ban từng em, hoặc xác nhận kết quả theo nhóm của trang đang lọc. Xác nhận nhóm có bước review rõ và atomicity trong adapter; chưa xếp lớp.
3. Đã có kết quả hợp lệ: Đề xuất chọn các em đủ điều kiện từ lớp nguồn → chỉnh tập chọn → xác nhận lớp. Người có kết quả sang khối khác bị loại khỏi danh sách, không lẫn vào nhóm lớp6. Khối đầu vào của học sinh chuyển đến cũng được khai báo từ lúc nhập hồ sơ, không suy từ niên khóa.
4. Fixture: vào7A1 chọn đề xuất →38 em; vào6A1 chỉ thấy39/40 →2 em. Cùng giáo viên được chủ nhiệm ở hai năm khác nhau, không được hai lớp cùng năm. Có thể để lớp lưu ban chưa phân công rồi xác nhận.
5. Enrollment cũ kết thúc nhưng giữ bản ghi. Mã/khóa/account không đổi, không cấp lại. Sơ đồ lớp cũ khi toàn bộ lượt theo học đã kết thúc trở thành Lịch sử lớp, giữ đủ danh sách và chỉ xem. Chưa có nút đóng/mở lại năm vì chính sách đó còn mở.

## Quy ước và giới hạn được giữ rõ

- Mã demo giữ K01 +5 chữ số theo code hiện hữu, username tên + viết tắt + mã; không đổi tài khoản legacy. Format chính thức vẫn chờ chốt, preview nêu rõ quy ước demo.
- Hồ sơ ban đầu có một người giám hộ đại diện tùy chọn; quan hệ tài khoản thực thể một-nhiều hai chiều được tạo khi xác minh. Không tạo tài khoản dùng chung cha/mẹ, không OTP/SMS.
- Giáo viên mới khai chuyên môn cho các khối nền của trường; quyền lớp chỉ xuất hiện khi phân công. Giới hạn chuyên môn riêng theo khối nếu trường cần vẫn là chính sách cần review trước BE.
- Metadata/chương trình nền còn xem theo khối, chưa có editor chương trình khối/năm hoặc quản lý ảnh thẻ. Card hỗ trợ URL ảnh có sẵn và icon fallback; không tự thêm upload ảnh trong đợt này.
- Nút In/Lưu PDF dùng hộp thoại in trình duyệt, không gọi dịch vụ tạo PDF. File đã xuất là bản bàn giao bên ngoài; đóng phiếu trong hệ thống không thu hồi file đã lưu.
- Tài khoản/mật khẩu và audit trong adapter chỉ là mô phỏng; mật khẩu có tiền tố Demo không được dùng cho authentication thật. Không lưu password vào snapshot setup, audit hoặc localStorage.

## File và hợp đồng FE

- `setupModel.ts`: quy tắc prototype; `setupAdmission.ts`: đọc TSV, kiểm hồ sơ và điều kiện khối; `prototype.ts`: transport/các fixture/vai trò mô phỏng.
- `SchoolSetup.tsx`: điều phối các màn, quản lý tài khoản/gia đình; `ProfileIntake.tsx`: nhập/preview; `ClassSetup.tsx`: sơ đồ/xếp lớp/phân công; `AccountHandover.tsx`: phiếu một lần; `setupExport.ts`: nguồn in/export; CSS giới hạn theo component trong Refinement.css.
- Các đường dẫn `/setup/profile-import`, `/setup/eligibility`, `/setup/eligibility-batch`, `/setup/class`, `/setup/credentials`, `/setup/staff`, `/setup/parent`, `/setup/reset-account`, `/setup/account-state`, `/setup/release-homeroom` là lệnh adapter, chưa là API Go được chốt. Không tự tạo endpoint thật trùng với API có sẵn.
- Import và xếp lớp revalidate trước mutation; revision của lớp bảo vệ UI gửi bản cũ trong adapter. Class curriculum lấy snapshot lớp đã sinh. Phân công của lớp READY chỉ đổi nhân sự, không ghi lại enrollment.

## Nghiệm thu

-71 tests/14 files, TypeScript/Vite build pass. Cảnh báo bundle trên500kB còn tồn tại. Đã cập nhật test cũ theo nghiệp vụ mới (cấp sau xếp lớp, khối đầu vào tường minh, đề xuất khác danh sách đã xác nhận).
- Test có import sai/trùng không ghi một phần/không tiêu mã tại preview, eligibility khối, lưu nháp chưa enrollment, stale revision, cấp một lần, reset/activation không lộ secret trong snapshot, giáo viên nhiều lớp/GVCN không trùng năm, promotion/retention giữ lịch sử, phụ huynh2 con, setup bị chặn ngoài Admin,40 em/nguồn in đủ dòng và escape HTML.
- Browser đã chạy từ trường trống → mẫu/năm → khóa →12 hồ sơ qua2 trang → giáo viên2 môn → sơ đồ → lưu nháp/mở lại → xác nhận → cấp12 tài khoản. Đã thử đổi trạng thái mật khẩu, hủy reset, cấp phụ huynh từ đúng hồ sơ không cần chọn lại con.
- Browser fixture40 em: lớp7 nhận38, lớp6 chỉ thấy2 lưu ban; giáo viên đã chủ nhiệm7A1 hiện disabled ở lớp6, workload1 lớp; chốt lớp6 thiếu giáo viên vẫn được; lớp cũ còn40 và badge Lịch sử/chỉ xem.
- Bản build cuối đã mở ở preview local: giáo viên sinh từ setup thấy lớp6A1 có40 em, bộ câu hỏi/bài ôn đều0; học sinh được xếp lên7A1 thấy đúng khối7/năm2027–2028. Trường trống dọn cả deliveries/quizAttempts/analytics và số học liệu trong metadata môn; roster giáo viên được project từ enrollment thay vì cần class_ids legacy.
- Đã xem1366×768,1280×720 và390×844; sơ đồ desktop chia vùng cuộn HS/GVBM, footer trong viewport. Màn thấp đã đo footer.bottom662.4 trong720px; mobile không tràn ngang. Preview import có bảng trắng/xám, mobile thành card có nhãn.
- Screenshot trong `docs/screenshots/`: setup-intake-preview-desktop/mobile.jpg, setup-class-diagram-desktop/mobile.jpg, setup-final-class-desktop.jpg, setup-homeroom-conflict.jpg, setup-history-class.jpg.
- Bản build kiểm tra cuối chạy local tại `http://127.0.0.1:5177/?preview=1` trong phiên bàn giao; địa chỉ chỉ hoạt động khi preview server còn chạy. Dùng `npm run dev` để mở lại ở phiên khác; không có triển khai lên hosting.
- Đã bấm nút In/Lưu PDF và kiểm nguồn in40 em bằng test (lặp header, tránh cắt hàng, đúng năm/lớp, escape nội dung). Chưa xác minh file PDF tải ra qua hộp thoại hệ điều hành trong IAB, chưa nghiệm thu mọi tổ hợp lọc, zoom200%, bàn phím ảo và ảnh thẻ thật. Không coi build xanh là đã chứng minh các mục chưa kiểm.

## BE cần làm tiếp

B0–B6 trong docs31 vẫn chưa triển khai: migration tương thích profile/enrollment/account, sequence mã đồng thời, unique theo trường/năm, scope server, transaction nhập/xếp/cấp, audit, revision bắt buộc, session revoke, mật khẩu tạm an toàn/đổi lần đầu, xác minh gia đình, phân trang server và file bàn giao đúng quyền. Promotion/retention cần nguồn quyết định học vụ thật, sửa quyết định cần luồng riêng. Quyền reset của GVCN, format mã chính thức, vòng đời đóng/mở năm và auth PH bằng SĐT tiếp tục là điểm mở.


## Bổ sung: năm kết thúc chỉ đọc (20/10/2026)

Người dùng xác nhận: năm đã kết thúc không được thao tác dữ liệu thuộc năm đó. FE dùng chung `yearReadOnly`: CLOSED/ARCHIVED hoặc ngày kết thúc đã qua (hết ngày kết thúc mới khóa). Không tự khóa năm hiện tại chỉ vì tạo năm sau đang chuẩn bị. Fixture chuyển năm đánh dấu năm trước CLOSED.

Nút thêm lớp bị khóa, option năm cũ trong form thêm lớp/nhập học bị vô hiệu hóa; lớp lịch sử vẫn xem/tìm kiếm/in được nhưng không sửa danh sách hoặc phân công. Adapter chặn thêm/sửa lớp, eligibility, nhập hồ sơ vào năm cũ, gỡ chủ nhiệm, cấp tài khoản lần đầu qua enrollment cũ và các lệnh quản trị lớp/năm/phân công cũ. Hồ sơ/tài khoản xuyên năm không bị khóa toàn cục; thay đổi tên hồ sơ không phải sửa enrollment lịch sử. Chuyển lên năm mới vẫn dùng năm trước làm nguồn, giữ roster cũ; ghi kết thúc enrollment là phần chuyển tiếp đã có.

73/73 tests và build đạt; browser 1280×720 xác minh nút thêm bị khóa, dropdown vô hiệu hóa năm cũ, sơ đồ 40 em không còn hành động sửa; năm mới vẫn mở form thêm lớp. Bằng chứng: `screenshots/setup-year-readonly.jpg`. Mobile chưa kiểm tra lại trong bổ sung này. BE chưa triển khai: cần kiểm tra cùng quy tắc tại transaction/quyền server, không chỉ dựa vào disabled UI. Quyền mở lại năm chưa được bổ sung.


## Điều chỉnh nghiệp vụ 21/10/2026

Luồng mẫu lớp/năm học trong tài liệu này được cập nhật bởi [35_YEAR_WORKSPACE_AND_CLASS_FLOW.md](35_YEAR_WORKSPACE_AND_CLASS_FLOW.md): mẫu thuộc Cài đặt trường; năm học có workspace vận hành, mapping nguồn theo năm và tổng kết; chọn người trong sơ đồ lớp dùng Side Sheet. Quản lý học sinh/gia đình, khóa tiếp nhận và nhân sự theo [34_SCHOOL_MANAGEMENT_REFINEMENT.md](34_SCHOOL_MANAGEMENT_REFINEMENT.md). Các mục BE vẫn là backlog, chưa được coi là API đã có.
