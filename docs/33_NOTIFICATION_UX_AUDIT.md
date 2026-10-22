# Rà soát thông báo theo feature — 20/10/2026

## Kết luận và phạm vi

Phần ma trận bên dưới là audit ban đầu. Cập nhật triển khai FE ngày 21/10/2026 ở cuối tài liệu ghi rõ phần đã làm; push/BE chưa triển khai. Rà source các module App, components, SchoolSetup/ClassSetup, School, ProfileIntake, TestWorkspace, Exam, QuizWorkspace, LMS, Workspace, BudgetPanel. Trạng thái UI của toàn bộ action bên dưới chưa được chạy browser trong đợt audit này.

Thông báo trong ảnh “Đã xác nhận lớp và phân công” do người dùng chủ động lưu, đã thành công, không còn quyết định cần phản hồi và chỉ có giá trị ngắn hạn. Vì vậy chọn **toast thành công 4 giây**. Modal cần ở bước **trước xác nhận xếp lớp/phân công**, hiển thị lớp/năm và thay đổi. Không hiện thêm popup “Thành công” sau khi người dùng đã xác nhận.

## Nguyên nhân trong mã hiện tại

- `App.tsx`: `notify(message)` chỉ chứa chuỗi, render `.notice` trong luồng trang. Không có severity, scope hoặc auto-dismiss. Một thông báo mới thay thông báo cũ.
- `styles.css`: `.notice` màu vàng, chữ 12px, nút đóng 30px; thông báo thành công nhìn như cảnh báo và chiếm thêm chiều cao nội dung.
- `components.tsx`: Modal và WorkEditor đọc cùng FeedbackContext, nên thông báo toàn cục cũ có thể xuất hiện lại trong đối tượng đang mở. Không đủ ngữ cảnh để phân biệt lỗi form với kết quả của thao tác khác.
- Các caller dùng notify cho cả thành công, lỗi field, lỗi tải dữ liệu và đáp án thi chưa lưu. Không thể sửa đúng chỉ bằng đổi CSS hoặc thêm timer cho tất cả notify.

## Ma trận quyết định theo feature

Lý do trong mỗi dòng mô tả nguồn sự kiện, hậu quả, nhu cầu phản hồi và tuổi thọ thông tin trước khi chốt hình thức.

| Feature / action | Phân tích và lý do | Hình thức phù hợp | Hiện trạng / việc cần làm |
|---|---|---|---|
| Lưu nháp quiz, lớp, lộ trình; lưu hồ sơ/mẫu lớp | Người dùng lưu, có thể sửa tiếp, không cần quyết định thêm, kết quả ngắn hạn | Toast success | Đang đi qua notify; chuyển sang toast 4 giây |
| Xác nhận xếp lớp, chuyển/lưu ban hàng loạt | Người dùng quyết định học vụ cho nhiều em, cần đối chiếu phạm vi trước ghi; kết quả sau ghi chỉ là phản hồi | Review có Hủy/Xác nhận trước ghi; toast sau thành công | ClassSetup có review và xác nhận outcome; giữ và đồng bộ thông báo |
| Chuẩn bị năm mới/import hồ sơ hoặc điểm | Người dùng nhập hàng loạt, có nguy cơ ghi nhầm nhiều dòng; cần xem preview trước commit, lỗi còn giá trị đến khi sửa | Preview + xác nhận tại bước cuối; lỗi từng dòng inline; toast sau commit | YearPreparation/ProfileIntake/grade import đã có preview; lỗi grade import còn notify |
| Năm đã kết thúc, roster lịch sử | Trạng thái hệ thống kéo dài, không có quyết định mở khóa được duyệt | Banner thông tin + badge chỉ xem + disabled | Đã bổ sung khóa năm; không popup mỗi lần mở lớp |
| Gỡ GVCN/chuyển phân công đang có | Người dùng thay quan hệ/quyền lớp, cần biết giáo viên và lớp bị ảnh hưởng | Modal xác nhận cụ thể; toast kết quả | ClassSetup có modal gỡ chủ nhiệm; luồng phân công khác cần kiểm tra thống nhất |
| Reset mật khẩu, vô hiệu hóa tài khoản, thay quyền | Người dùng khởi tạo, ảnh hưởng truy cập, cần xác nhận đúng đối tượng trước đổi | Modal xác nhận; lỗi tại modal; kết quả ngắn dùng toast | Reset SchoolSetup đã có modal; rà các nút trạng thái/quyền cũ trong School |
| Cấp tài khoản và bàn giao mật khẩu tạm | Người dùng cấp, thông tin chỉ xuất hiện một lần và cần tải/ghi nhận để tiếp tục | Dialog bàn giao có tải/in; không đưa bí mật vào toast | AccountHandover đã có; giữ mật khẩu ngoài thông báo/log |
| Liên kết phụ huynh | Người dùng xác minh quan hệ, ảnh hưởng quyền xem thông tin con, cần quyết định có trách nhiệm | Form xác minh rõ đối tượng + xác nhận; lỗi inline; toast kết quả | SchoolSetup có checkbox verified; không thêm popup thành công thứ hai |
| Rời trình soạn khi còn thay đổi; thoát bài đang làm | Người dùng rời, có thể mất việc chưa lưu, cần chọn tiếp tục hoặc bỏ | Modal quyết định; giữ dữ liệu khi hủy | Có ở QuizWorkspace/TestWorkspace/ClassSetup và bài ôn; rà caller khác theo cùng quy tắc |
| Nộp bài ôn/kiểm tra | Người dùng kết thúc lượt làm, không sửa đáp án sau nộp; cần xác nhận số câu chưa trả lời | Modal trước nộp; kết quả chuyển màn review | Exam/QuizWorkspace/LMS đã có; không cần popup thành công tiếp |
| Bắt đầu/thu bài/hủy phiên kiểm tra | Giáo viên quyết định ảnh hưởng đồng hồ và nhiều học sinh, cần biết số chưa vào/chưa nộp | Modal xác nhận; trạng thái phòng hiện cố định sau đó | TestWorkspace và Workspace đã có xác nhận chính; giữ |
| Công bố điểm kiểm tra/sổ điểm | Giáo viên mở dữ liệu cho học sinh/phụ huynh, không nên lộ nhầm; cần quyết định trước công bố | Modal ghi phạm vi lớp, cột điểm, người nhận; toast sau công bố | TestWorkspace có; LMS nút Công bố điểm này gọi API trực tiếp — ưu tiên bổ sung |
| Điều chỉnh điểm đã công bố | Giáo viên thay dữ kiện học vụ, cần biết trước/sau và lý do | Form có đối chiếu + xác nhận; lỗi tại form | LMS đã yêu cầu lý do cho published entry; rà bước xác nhận trước ghi |
| Duyệt/xuất bản học liệu | Subject Head cho phép dùng nguồn trong AI/học sinh, cần review version/scope trước mở sử dụng | Modal hoặc bước review cuối có xác nhận rõ; toast kết quả | Workspace nút Duyệt & xuất bản gọi action publish trực tiếp — ưu tiên bổ sung xác nhận |
| Lưu trữ nguồn học liệu | Người dùng loại nguồn khỏi sử dụng mới, tác động retrieval, cần nêu hậu quả | Modal trước lưu trữ; badge trạng thái sau đó | Workspace đã có archiveTarget modal |
| Duyệt đề hoặc giao lộ trình | Giáo viên chịu trách nhiệm nội dung/người nhận; quyết định phải ở cuối review | Bước review + xác nhận ngay trong luồng; modal nếu không có bước review | Không thêm modal trùng nếu màn đã thể hiện đủ phạm vi và quyết định; rà Workspace publish/approve |
| Xóa tài khoản/dữ liệu, reset demo | Người dùng xóa hoặc reset trạng thái, có thể mất dữ liệu không hoàn tác | Modal nêu phạm vi và hậu quả; toast sau thành công | TestWorkspace reset phòng có; nút reset toàn bộ demo trong App đang trực tiếp — cần bổ sung |
| Lỗi nhập liệu (ngày sinh, SĐT, điểm, USD, tên trùng) | Do dữ liệu người dùng nhập, cần sửa đúng field, không tự giải quyết | Inline cạnh field hoặc dòng lỗi trong form, tồn tại đến khi sửa | ProfileIntake đã có lỗi theo dòng; BudgetPanel/grade import và caller notify cần chuyển |
| Lỗi tải trang/không có quyền/thất bại lưu | Do hệ thống, không thể tiếp tục phần việc tương ứng, cần biết cách khắc phục | Error/empty state tại vùng tải + Thử lại; lỗi lưu tại form và giữ input | Nhiều load().catch dùng notify; chuyển theo scope, không popup chặn toàn ứng dụng |
| Mất kết nối/đáp án chưa lưu | Sự kiện nền, rủi ro mất bài kéo dài đến khi đồng bộ được; cần nhìn thấy trong lúc làm | Banner cố định tại quiz + trạng thái lưu và Thử lại | Exam có pending/retry nhưng còn notify cho lỗi autosave; ưu tiên tách khỏi toast |
| Học sinh rời tab/thoát fullscreen | Sự kiện nền ở dashboard giáo viên, chỉ là bằng chứng cần xem xét, không nên chặn theo từng em | Card/badge và hàng sự kiện; chi tiết khi giáo viên mở | Không popup tự động cho mỗi sự kiện; không kết luận gian lận |
| Học sinh nộp bài/vào phòng | Sự kiện nền thường xuyên, chỉ cần cập nhật dashboard | Count/status card; badge nếu ở màn khác | Không phát toast cho từng em trong lớp đông |
| AI xử lý tài liệu/đề, hết quota/tạm dừng | Trạng thái nền có thời gian hoặc lỗi cần xử lý; không phải một kết quả thoáng qua | Job status/banner + retry; badge khi hoàn tất ở màn khác | BudgetPanel đã có trạng thái paused; không toast thay banner. Chưa làm push |
| Có kết quả/lộ trình đã được duyệt/nhận xét mới từ giáo viên | Người khác tạo sự kiện, người nhận có thể ở màn khác | Badge/in-app inbox deep-link; push nếu sau này có hạ tầng và user cho phép | Backlog, chưa có thông báo nền production; chưa xin quyền push ở FE demo |
| Sao chép/xuất file | Người dùng thao tác nhỏ, không cần quyết định thêm; lỗi tải cần retry | Toast ngắn sau khi thao tác thực sự thành công; lỗi tại vùng xuất | Không báo Đã tải PDF nếu chỉ mới mở hộp thoại in |

Dialog mở form/chọn đối tượng là không gian thao tác, khác với popup thông báo. Có modal sẵn không có nghĩa cần chồng thêm modal xác nhận cho mỗi nút Lưu.

## Thứ tự triển khai FE đề xuất

1. **N1 — Tách hợp đồng phản hồi:** success/info/warning/error và toast/inline/page-state theo ý nghĩa, không đoán từ câu chữ. Chuyển riêng caller thành công trước; notify lỗi chưa migrate vẫn giữ để không tự biến mất dữ liệu quan trọng.
2. **N2 — Toast dùng chung:** 4 giây, góc trên bên phải desktop, trong safe-area mobile; chữ 14–16px, icon + nhãn theo mức độ, nút đóng tối thiểu 44px, không đẩy layout. Dừng timer khi hover/focus, không đọc lại cả stack, không cướp focus; success dùng aria-live polite. Không chứa mật khẩu/thông tin học sinh nhạy cảm.
3. **N3 — Xác nhận có hậu quả:** công bố sổ điểm, publish học liệu, reset toàn demo, đổi quyền/vô hiệu hóa tài khoản. Tái dùng Modal; Hủy giữ trạng thái, đang gửi khóa submit, lỗi nằm ngay trong dialog và không tự đóng. Nếu đã có review cuối thì dùng review đó, tránh hai lần xác nhận giống nhau.
4. **N4 — Lỗi tại nguồn:** field/import/load/save và autosave thi. Bỏ phụ thuộc FeedbackContext toàn cục khỏi modal sau khi mỗi caller đã có error scope riêng; tránh nuốt lỗi trong quá trình chuyển đổi.
5. **N5 — Sự kiện nền:** badge và job status FE demo; realtime, inbox lưu trữ, deep-link authorization và push để backlog BE, không giả đã có delivery.

## Nghiệm thu và edge case

- Success không dùng vàng cảnh báo; banner năm cũ vẫn hiện sau 5 giây; lỗi form/đáp án chưa lưu không tự biến mất.
- Mở modal mới không lặp thông báo thành công cũ; thông báo xuất hiện trên lớp hiển thị phù hợp khi native dialog đang mở. Không đặt lỗi bên dưới backdrop.
- Nhiều sự kiện liên tiếp không che nút/nội dung; gộp thông báo lặp; không thay thế cảnh báo mất dữ liệu bằng success không liên quan.
- Hủy xác nhận không gọi mutation, giữ input/đáp án; Enter/bấm đúp không gửi lặp; API fail giữ dialog và cho thử lại.
- Thành công chỉ sau commit thật; lỗi mạng sau submit cần trạng thái chưa rõ và đối soát, không mặc định thành công hoặc thất bại.
- Sự kiện suspicious chỉ trung tính, giáo viên tự đánh giá; báo badge không chứa dữ liệu ngoài quyền.
- Kiểm tra browser 1366×768, 1280×720, mobile 390×844; focus/Escape, zoom, reduced motion, nội dung dài và danh sách thông báo đông.
- Server vẫn phải kiểm tra quyền/state/idempotency/audit; FE confirm chỉ giúp người dùng quyết định đúng. Chưa làm BE theo yêu cầu hiện tại.


## Checkpoint triển khai FE — 21/10/2026

- Thêm Feedback.tsx/Feedback.css: tone tường minh tại caller, toast success/info 4 giây, pause khi hover/focus, icon/nhãn, đóng 44px, top layer để không chìm sau native dialog. Success không dùng banner vàng; cảnh báo/lỗi không tự tắt. Chỉ giữ toast mới nhất để tránh chồng lớp thông báo.
- Đã chuyển các caller thành công/thông tin ở App, School, SchoolSetup, ClassSetup, QuizWorkspace, Workspace, LMS, BudgetPanel, Exam sang tone tương ứng; không suy luận tone từ câu chữ khi chạy.
- Các lỗi cũ qua notify vẫn dùng phản hồi cố định, hiện trong modal/WorkEditor khi có; clear khi mở không gian thao tác mới để tránh lặp lỗi cũ. Chưa thay toàn bộ lỗi tải dữ liệu bằng một error state riêng từng module. Cảnh báo pending/Thử lưu lại của Exam tiếp tục nằm ở trạng thái lưu trong quiz, không phụ thuộc toast.
- FormValidation giữ native constraints và chặn submit sai, thay tooltip trình duyệt bằng lỗi cạnh trường, aria-invalid/aria-describedby, focus ô lỗi đầu; nhập đúng hoặc reset form dọn lỗi. Không dùng noValidate để bỏ ràng buộc. Có xử lý required/select/checkbox/file/email/độ dài/range/pattern/bad input.
- FileInput dùng chung cho 3 ô upload ở Workspace/LMS: Chọn tệp/Chưa chọn tệp bằng tiếng Việt, hiển thị tên tệp, giữ accept/required/multiple/disabled và handler nhập hiện có. Nút upload đồng bộ xanh EduPath, giữ input file thật cho keyboard và file picker.
- Bổ sung bước xác nhận công bố điểm sổ điểm và xuất bản học liệu. Các popup nộp bài, thu bài, hủy phiên, reset mật khẩu đã có được giữ lại. Reset toàn demo và nâng cấp mọi thao tác quyền chưa làm thêm trong checkpoint này.
- Bỏ ghi chú kỹ thuật ở upload học liệu, preview import, confirm lớp, banner mô phỏng kiểm tra, màn đọc bài; giới hạn FE/adapter chỉ ở tài liệu và khu vực công cụ xem thử, không thêm note phát triển vào main UI. Không nối AI/ingestion thật trong đợt sửa giao diện.
- Đổi Bắt đầu onboarding thành Tạo khóa học sinh theo đúng action; gộp mục Phân công bị trùng trong điều hướng setup FE vào Cán bộ nhà trường, có nút Phân công theo lớp dẫn sang Lớp học. Route cũ assignments trong prototype được đưa về users. Luồng quản trị cũ khi nối Go vẫn được giữ, chưa chuyển hợp đồng BE.
- Bổ sung quy tắc lâu dài ở docs28: không đưa ghi chú triển khai lên UI; dùng nhãn tiếng Việt, trạng thái và lỗi thật sự cần thiết. Bảng nhân sự loại môn trùng khi giáo viên có nhiều lớp; không đổi assignment/quyền thực tế.

Kiểm tra: 75/75 tests và build đạt ở vòng cuối sau chỉnh nhãn nhân sự; browser đã kiểm tra toast desktop1280×720/mobile390×844, tự đóng, upload1366×768/mobile390×844, required và sửa đúng xóa lỗi, focus ô lỗi đầu, file picker tiếng Việt và không tràn ngang. Menu nhân sự và nhãn Tạo khóa học sinh đã kiểm tra trực tiếp trong browser; bảng nhân sự không còn lặp môn. Bằng chứng trong docs/screenshots: feedback-success-toast.jpg, feedback-toast-mobile.jpg, feedback-upload-inline.jpg, feedback-upload-mobile.jpg, staff-navigation-clean.jpg.

Giới hạn: chưa kiểm thử upload PDF thật xuyên BE, push/realtime, mọi lỗi API, và các nhánh publish với tài khoản Go thật. Bundle vẫn có cảnh báo kích thước đã tồn tại; không thêm dependency trong đợt này.
