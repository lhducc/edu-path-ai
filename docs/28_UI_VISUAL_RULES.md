# EduPath — Quy tắc thị giác và nghiệm thu UI

Owner27/10 follow-up: desktop composer must keep its footer outside the scrolling editor/map so it never covers content; primary question setup should minimize scroll and put related type controls together. Group settings label count/points columns explicitly. Controlled numeric fields preserve blank edit text instead of visibly forcing0 while typing. The latest fix is docs74 checkpoint15; the deeper redesign of primary/secondary question setup and flow is deferred, not implicitly approved by test/build success.

Owner27/10: mẫu chi tiết câu hỏi là mốc thị giác đã duyệt — phân cấp câu/đáp án rõ, từng đáp án thành hàng riêng, có nhãn đáp án đúng. Xem lại Word và xem trước toàn đề hiển thị một câu bên trái, danh sách chia nhóm bên phải; sửa câu ngay trong vùng xem lại. Không xếp tất cả thành form dài hoặc dùng dòng tam giác bung/thu cho luồng này. Trong trình soạn mở rộng, tên đề sửa trực tiếp và căn giữa bên dưới hàng Thoát. Nâng cấp metadata bài học/kiến thức để sau. Xem docs74 checkpoint14 về phạm vi thực hiện và QA.

Quy ước theo phản hồi người dùng ngày20/10/2026. Áp dụng cho mọi thay đổi UI, kể cả sửa nhỏ. Mục tiêu là giao diện cân đối, dễ đọc và nhất quán; không buộc các vùng phải đối xứng hoặc bằng chiều cao khi không có lý do sử dụng.

## 1. Giữ thiết kế đã được duyệt

- Xác nhận 23/10 cho bản dự thi: chân trang đăng nhập có dòng thương hiệu bên trái, hai dòng thông tin giáo viên/trường bên phải, căn giữa theo chiều dọc. Nội dung: “Giáo viên Tin Học: Phan Thanh Thuỳ” và “Trường: Tiểu Học Và Trung Học Cơ Sở Cái Dầu”. Mobile xếp dọc, căn giữa, cho phép xuống dòng; không đổi tên trường trong dữ liệu quản trị chỉ từ thay đổi trình bày này.

- Giữ bản sắc xanh lam/cyan, nền sáng nhẹ của EduPath. Không sao chép gradient hồng/tím hoặc toàn bộ bố cục của sản phẩm tham khảo.
- Tham khảo nguyên tắc bố cục, không tự thêm mô tả, menu, chức năng hay đổi nghiệp vụ để lấp chỗ trống.
- Sửa UI đang được yêu cầu; giữ các phần đã được người dùng chấp nhận. Ghi quyết định mới vào tài liệu khi nó thay quy ước cũ.

## 2. Căn hàng và bố cục

Owner29/10: teacher Kiểm tra is one page, decks first and class sessions below, with source title visible. Remove the Đề đã soạn switch/intermediate plan navigation. Each class session has its own card and opens directly to its dashboard. Room settings show two departure-collection choices (off/custom count), editable until START; thereafter read-only. Numeric fields must preserve a blank editing value, use shared NumberInput (or string draft), and never coerce deletion into a leading0. An enabled empty/fractional/nonpositive threshold shows a local error and cannot be saved/started; unsaved settings must be saved before START. Do not replace blank with a guessed default. Keep deadline semantics and student explanations separate from this rule.

- Các tiêu đề ở hai cột cùng hàng phải cùng mốc trên và cùng nhịp chữ; header từng card phải nhất quán.
- Hàng icon/nút + tiêu đề căn giữa theo chiều dọc. Kiểm tra cả cảm nhận thị giác và kích thước thực tế; không bù lệch bằng margin tùy ý ở từng màn.
- Dùng grid/flex và cùng padding cho các khối tương đương. Nội dung dài phải xuống dòng, không đẩy nút hay làm tràn cột.
- Chỉ dùng hai cột khi mỗi cột có vai trò rõ. Nội dung ngắn nên giới hạn chiều rộng hoặc căn giữa; không kéo card rộng hết màn chỉ vì còn diện tích.
- Khoảng trống có mục đích là chấp nhận được. Không thêm nội dung, card rỗng hay tăng padding để ép hai cột cân nhau.

## 3. Khoảng cách và độ cô đọng

- Ưu tiên nhịp4/8/12/16/24/32px; điều chỉnh có lý do theo component, không áp một khoảng cách cho mọi phần tử.
- Nội dung liên quan ở gần nhau; nhóm khác nhau có khoảng tách rõ. Search/filter không chạm bảng hoặc hàng card: thường24px desktop,16px mobile.
- Khoảng cách giữa nút thường8–12px; padding card thường16–24px. Đây là giá trị khởi điểm, không phải buộc mọi màn dùng đúng một kích thước.
- Header chỉ giữ thông tin cần để định hướng, tránh tiêu đề lớn và dòng phụ lặp thông tin làm mất diện tích thao tác.
- Không mặc định mỗi màn/card có bộ heading + mô tả. Màn thao tác/danh sách ưu tiên một tiêu đề định danh ngắn; chỉ thêm mô tả khi giúp ra quyết định hoặc giải thích một quy tắc chưa rõ. Không dùng câu khẩu hiệu làm heading phụ trước nội dung đã rõ nghĩa.
- Khi menu/breadcrumb và toolbar đã xác định rõ màn danh sách, có thể bỏ heading hiển thị và giữ H1 `sr-only` cho ngữ nghĩa. Không ẩn heading/mô tả hàng loạt bằng CSS: tên đối tượng đang mở, cảnh báo, điều kiện duyệt/công bố và hướng dẫn quan trọng phải được xét riêng. Xem phạm vi đã rà soát tại `30_HEADING_AND_SPACING_AUDIT.md`.
- Gộp nút quay lại, tên đối tượng và metadata ngắn vào một header khi cùng ngữ cảnh; không tách mỗi phần thành một tầng dọc. Tìm kiếm, bộ lọc và số kết quả dùng chung toolbar khi đủ chỗ. Trong danh sách đã thuộc một lớp, không lặp tên lớp ở mọi dòng; dùng mã học sinh nếu có.
- Không giảm font hoặc hit area để che lỗi spacing. Không tăng chiều cao hàng bảng hoặc checkbox theo chiều cao input chữ.

## 4. Chữ, màu và trạng thái

- Tiến bộ học tập (25/10 local): tên nội dung/nhãn metric16px, evidence/chú thích14px, summary giải thích tỷ lệ có vùng bấm44px. Mobile dưới600px xếp metric thành từng hàng với số bên phải để giữ chữ dễ đọc. Dùng chung authenticated/preview và profile phụ huynh; đây không phải tuyên bố mọi màn đã được rà. Xem docs69.

- Trang chi tiết nguồn học liệu (23/10): dùng header nền trắng, viền nhấn cyan và icon tài liệu có nền để nổi trên nền trang; gom trạng thái/người biên soạn/thao tác vào header. Tên file upload tự gắn vào tiêu đề được tách xuống metadata khi khớp chính xác filename, không thay dữ liệu gốc. Nút biên soạn là hành động chính ở bản nháp, gửi duyệt/xuất bản vẫn ưu tiên theo trạng thái. Vùng nội dung có header riêng; empty state không lồng khung nét đứt, không tăng khoảng trống để tạo cảm giác đầy.
  Kiểm chứng local: desktop 1440×900 và mobile 390×844, đã cuộn tới nội dung/lịch sử. Các nút mobile xếp dọc cùng chiều rộng, reset margin dùng chung chỉ trong header nguồn. Build qua và 107 FE tests qua tại đợt sửa; không đổi trạng thái duyệt hay gọi AI. Ảnh QA ở `data/review/knowledge-source-desktop.png` và `knowledge-source-mobile.png` (Git ignore).

- Ưu tiên nội dung chính16px, bảng15–16px, nhãn14–16px, chip/thông tin phụ13–14px; không thu nhỏ hành động quan trọng thành chữ phụ.
- Các thành phần cùng cấp có cùng cỡ chữ/độ đậm; tiêu đề phải tạo thứ bậc rõ mà không lấn nội dung.
- Màu thương hiệu dùng cho điều hướng/hành động; xanh lá/cam/đỏ chỉ dùng đúng ý nghĩa trạng thái. Trạng thái cần nhãn/icon, không chỉ dựa vào màu.
- Nhãn trung tính `gray` dùng chung màu chữ#526b7b trên nền#f1f5f8; trạng thái thiếu nguồn/đã kết thúc không được rơi về màu xanh lá mặc định. Nhãn nhóm điều hướng dùng13px/#526b7b, caption12px/muted; đã kiểm chứng các màn đại diện local trong docs65.
- Kiểm tra focus bàn phím, contrast và mục tiêu chạm khoảng44px cho nút; checkbox/radio có kích thước kiểm soát riêng, không nhận width100%/padding của input chữ.
- Owner xác nhận lại24/10 sau QA: trả màu xanh ngọc sáng cũ cho toàn bộ nút chính, gồm Đăng nhập và Tiếp tục làm bài. `--action-fill` dùng lại `--accent` (#1cb0f6), hover#0fa5ed, đế dùng `--accent-shadow` (#0797d6). Quyết định này thay màu nút đậm của lượt rà trước (#007fa9); giữ geometry, spacing và focus bàn phím#12678a. Màu sáng/chữ trắng đo trước đó2,44:1, nên không tiếp tục tuyên bố đạt4,56:1 sau thay đổi theo lựa chọn thị giác của owner. Không đổi màu trạng thái/nút phụ/nút nguy hiểm theo token này.
- Search chỉ có một khung viền/focus chung; input bên trong không tạo thêm hộp viền lồng nhau.

## 5. Modal và thứ tự nút

- Chọn chiều rộng theo nội dung: xác nhận ngắn khoảng440–480px, form/chi tiết có thể rộng hơn; không mặc định dùng modal workspace cho mọi thông báo.
- Chừa lề màn nhỏ khoảng16px; padding thường18–24px. Thông báo ngắn không có vùng trắng lớn không phục vụ việc đọc.
- Nhóm hành động ở cuối modal, căn phải. Với xác nhận thoát bài: **[Thoát bài ôn] [Tiếp tục làm bài]**; nút tiếp tục là primary, nút thoát là secondary.
- Owner nhắc lại26/10: căn phải cả hành động đơn ở popup; cặp nút cùng hàng phải bằng chiều cao cả border box lẫn phần bóng đổ nhìn thấy. Đo bằng trình duyệt, không chỉ ước lượng CSS. Card bài ôn dùng nhãn “Bắt đầu ôn” kể cả đã làm, đặt nút bên phải. Popup bắt đầu: hai card radio, mặc định Ôn có hướng dẫn, mô tả ngắn, tên bài tách riêng, cuối là Quay lại/Bắt đầu.
- Giữ thứ tự DOM trùng thứ tự nhìn thấy và thứ tự Tab. Không dùng CSS đảo nút để che thứ tự sai trong markup.
- Khi thiếu chiều ngang, cho nút xuống dòng/stack rõ ràng, không cắt nhãn. Đóng/X/Escape không thực hiện hành động bỏ dữ liệu.
- Xác nhận phải nêu đúng hậu quả; hủy xác nhận giữ dữ liệu. Không tự thêm popup vào mọi thao tác có thể đảo ngược.
- Xác nhận nộp bài luôn có nút quay lại rõ ràng, không buộc người dùng tìm dấu X: **[Quay lại làm bài] [Xác nhận nộp bài]**, căn phải. Hủy chỉ đóng modal và giữ đáp án; khóa hành động khi đang nộp để tránh gửi lặp.

## 6. Viewport và cuộn

- Owner25/10: khi đang đọc một phần, nút quay lại ngoài khung sách là “Các phần học”, về danh sách của chính bài đó; không đặt bản trùng trong vùng nội dung cuộn. Giữ nút ngoài khung nhìn thấy khi cuộn, reset vị trí sách/trang khi về danh sách và giữ chat/nháp AI. Ở danh sách phần học vẫn có đường quay ra chương trình. Xem docs69 về kiểm chứng local.

- Xác nhận 23/10: màn học bài tự ôn cũng dùng chế độ tập trung toàn viewport như các màn làm quiz/ôn/thi. Desktop trang sách ở trái, AI ở phải; mobile đọc trước, AI dưới. Các phần học là card có thể mở tự do. Câu gợi ý AI chỉ gửi khi học sinh chủ động bấm; bài thi chính thức vẫn khóa AI. Không bắt buộc học theo thứ tự.

- Các màn làm quiz dùng chung `QuizTakingTemplate`: `practice`, `exam`, `mini`, `path`, `self-study`. Không sao chép layout riêng cho từng module. Timer, lưu đáp án, chấm điểm, hoàn thành bài/lộ trình do module gọi quản lý; dùng chung giao diện không đồng nghĩa dùng chung cách đánh giá. Các module chưa có workflow quiz không được coi là đã triển khai chỉ vì template hỗ trợ biến thể đó.
- Biến thể `exam` chỉ hiện mascot, lời động viên cố định và trạng thái AI tạm khóa; không mount ô nhập/nút gửi, không gọi AI để tạo lời động viên trong lúc kiểm tra. API vẫn phải chặn trợ lí khi có bài kiểm tra đang diễn ra; khóa UI không thay thế quyền server.

- Desktop màn làm bài: một câu đang làm, lưới nhảy câu và trước/sau; giữ đáp án khi chuyển. Nút nộp luôn tiếp cận được. Câu dài hoặc AI dài cuộn trong vùng nội dung phù hợp.
- Khi vào làm bài ôn/kiểm tra, chuyển sang bố cục tập trung toàn viewport, ẩn sidebar/topbar/chọn môn. Có thể yêu cầu Fullscreen API; khi bị từ chối hoặc không hỗ trợ vẫn giữ bố cục tập trung. Thoát/nộp khôi phục điều hướng. Không hứa khóa tuyệt đối các phím hệ thống.
- Lưới câu hỏi: ít câu dùng ô lớn, tăng số câu thì giảm mật độ theo nhóm; hiển thị tối đa60 ô trước khi cuộn, không cắt bỏ câu vượt60. Cột phải giữ phần chat đủ dùng, chuyển nút trước/sau xuống footer câu hỏi khi cần dành diện tích. Mật độ cao có thể dùng ô số nhỏ hơn nút thao tác chính; vẫn phải đọc rõ và truy cập bằng bàn phím.
- Owner chốt26/10: ôn có hướng dẫn bắt đầu bằng một card/icon “AI giải thích”, không lặp mascot/tiêu đề và không mở chat sẵn. Ưu tiên lời giáo viên, thiếu thì model giải thích và tái sử dụng cache; sau khi xem mới có “Mình vẫn chưa hiểu” để mở chat. Luồng tự học vẫn chat trực tiếp. Chat sau giải thích có lịch sử cuộn trong khung ổn định, ô nhập và nút gửi cùng chiều cao/cùng cạnh. Ngữ cảnh câu đang xem phải rõ, mỗi tin nhắn gắn đúng câu tại thời điểm gửi. Kiểm tra chính thức và Tự kiểm tra đang làm không có AI hỗ trợ.
- Mobile ôn luyện: câu hỏi/đáp án trước, chat phía sau. Lưới câu hỏi mặc định ẩn, mở bằng nút Lưới câu ở thanh chuyển nhanh; chọn câu thì đóng hộp và cuộn về câu đó. Thanh chuyển nhanh cũng có nút tới Câu hỏi/Trợ lí AI; không che ô nhập/nút nộp. Desktop lưới vẫn hiện sẵn. Không giữ rule responsive cũ đảo trợ lí lên trước câu hỏi.
- Bỏ chọn đáp án và đánh dấu xem lại là hai hành động riêng; cờ xuất hiện trên ô câu trong lưới, độc lập với màu đã trả lời. Mobile dùng icon có tên truy cập và vùng bấm44×44px, desktop có nhãn chữ. Hai footer làm bài/chat phải cùng đường phân cách và hai card cùng mép trên/dưới. Khi căn nút với input phải tính cả box-shadow/transform; composer không dùng bóng nổi làm lệch cạnh nhìn thấy.
- Không dùng overflow:hidden để che mất nội dung/nút; không dùng chiều cao cố định chỉ vừa một ảnh chụp. Flex/grid cần min-height:0/min-width:0 khi vùng con co giãn/cuộn.
- Tránh cuộn toàn trang do header/padding thừa. Không cấm cuộn khi nội dung thực sự dài hoặc màn nhỏ; mobile cho đọc tự nhiên và không tràn ngang.
- Bảng dài có phân trang/vùng cuộn phù hợp; filter và hành động không bị đẩy khỏi màn bởi spacing thừa. Header/action sticky không che nội dung hay focus.
- Kết quả ôn desktop: câu trả lời bên trái, tổng kết bên phải; mobile tổng kết ở đầu. Không ép trang review dài vào một màn.

## 7. Kiểm tra bắt buộc trước khi báo hoàn thành

1. Đọc component, CSS liên quan và các nơi dùng chung. Xác định thay đổi có ảnh hưởng role/màn khác không; ưu tiên sửa nguyên nhân thay vì chồng override riêng lẻ.
2. Mở trang đã render và xem toàn bố cục: hàng tiêu đề, lề trái/phải, khoảng tách nhóm, kích thước chữ/nút, đường đọc và khoảng trắng. Không chỉ soi phần vừa sửa.
3. Kiểm tra desktop1366×768 và màn thấp1280×720 khi thay viewport; kiểm tra mobile khoảng390×844 khi thay responsive/component chung. Nội dung có thể kiểm tra ở200% zoom khi thay cỡ chữ/khung co giãn; không làm nhỏ chữ để vượt qua kiểm tra.
4. Kiểm tra trạng thái liên quan: nhãn/nội dung dài, rỗng, đang chọn, disabled, modal mở, hủy/xác nhận, focus bàn phím; ưu tiên các trạng thái thay đổi có thể ảnh hưởng, không giả tất cả màn đã được kiểm thử.
5. Với lỗi viewport/căn hàng, đo vị trí hoặc scrollWidth/scrollHeight nếu cần; vẫn phải xem ảnh để đánh giá bố cục. Build/test xanh không chứng minh bố cục đẹp.
6. Nếu kết quả vẫn lệch, chật, quá rộng hoặc tràn, sửa và xem lại trước khi bàn giao. Lưu screenshot đại diện; báo rõ phạm vi đã kiểm tra và phần chưa xác minh.

Checklist kết thúc: **căn thẳng — nhịp khoảng cách — chữ dễ đọc — khối vừa nội dung — hành động đúng thứ tự — cuộn đúng vùng — giữ dữ liệu — xem lại ảnh**.


## 8. Chọn hình thức thông báo (quy tắc người dùng 20/10/2026)

Đánh giá từng action theo người khởi xướng, hậu quả/khả năng hoàn tác, quyết định bắt buộc và thời gian thông tin còn giá trị. Modal dùng trước thao tác nguy hiểm hoặc quyết định bắt buộc; toast cho phản hồi ngắn sau thao tác, tự tắt 3–5 giây; banner/inline giữ trạng thái/lỗi còn cần xử lý; push/badge cho sự kiện nền hoặc từ người khác. Không dùng cùng banner vàng cho mọi mức độ; không chuyển toàn bộ lỗi thành toast tự tắt. Phân tích các feature thực tế, lý do và backlog tại [33_NOTIFICATION_UX_AUDIT.md](33_NOTIFICATION_UX_AUDIT.md). Tài liệu audit chưa có nghĩa đã refactor các caller.


## 9. UI như sản phẩm thực tế — người dùng xác nhận 20/10/2026

Không đưa ghi chú triển khai lên màn hình: “bản thiết kế”, “mô phỏng metadata”, “chưa nối backend”, “chunking/embedding chưa thật”, format chờ duyệt và các giải thích kỹ thuật tương tự phải ở tài liệu handoff, không nằm trong banner/card/form. Không thêm heading/mô tả/note chỉ để giải thích quá trình phát triển. Bộ công cụ đổi vai trò/kịch bản chỉ ở khu vực công cụ xem thử riêng. Dữ liệu tổng hợp vẫn là dữ liệu tổng hợp, không đổi thành tích học tập thật và không báo thành công cho thao tác chưa làm.

Giữ nhãn trường/trạng thái, lỗi cần sửa, thông tin cần để ra quyết định và hậu quả trước thao tác nhạy cảm. Chỉ giữ hướng dẫn thao tác thật sự cần thiết và viết ngắn ngay nơi dùng; không thay toàn bộ ghi chú kỹ thuật bằng một mô tả khác.


Nhãn hiển thị dùng tiếng Việt nhất quán: không dùng “onboarding”, “reset”, “dashboard” làm nhãn hành động/mô tả cho người dùng khi có từ tương ứng rõ nghĩa. Tên component, biến và tài liệu kỹ thuật không cần đổi theo nhãn UI. Không tạo hai menu dẫn cùng một bảng chỉ khác tiêu đề; nhân sự quản lý tài khoản/chuyên môn, phân công lớp thực hiện trong ngữ cảnh lớp.


## 10. Card cùng loại có kích thước nhất quán — 21/10/2026

Lưới card lớp giữ các cột cố định theo breakpoint (auto-fill), không giãn card duy nhất thành toàn hàng như auto-fit. Trong cùng viewport, đổi khối có một/nhiều lớp không đổi chiều rộng/chiều cao chuẩn của card. Nội dung và chân hành động có cùng mốc; text dài được xuống dòng, không che/cắt thao tác. Mobile một cột; đây là quy tắc cho nhóm card cùng loại, không ép mọi panel trong sản phẩm cùng chiều cao.


## 11. Heading và breadcrumb — xác nhận 21/10/2026

Khi breadcrumb đã định danh feature, bỏ heading hiển thị trùng tên feature, giữ H1 sr-only. Hành động vẫn có toolbar riêng, không ẩn cả nút theo heading. Giữ lời chào cá nhân (ví dụ Chào Minh An), tên đối tượng đang xem (lớp, năm học, bài học, bài kiểm tra) và heading phân nhóm nội dung có ích.

Empty state không tự thêm một mô tả chung khi caller không cung cấp nội dung. Mặc định chỉ icon + tên trạng thái; giữ hướng dẫn hoặc hành động cụ thể nếu caller có cung cấp.

## 12. Vị trí thao tác làm bài — xác nhận 22/10/2026

Footer của `QuizTakingTemplate` đặt nút nộp bên trái, cặp Câu trước/Câu tiếp bên phải. Thứ tự DOM trùng thứ tự hiển thị; không đảo vị trí chỉ bằng CSS. Mobile thiếu chỗ thì cặp chuyển câu xuống hàng và vẫn căn phải, không tách hai nút chuyển câu. Áp dụng chung các biến thể làm bài; quy tắc nộp/chấm/lưu vẫn ở caller.


## 13. Điều hướng thống nhất — xác nhận 23/10/2026

Áp dụng cho mọi lần sửa tiếp theo: thay màn hình, cách biểu diễn role/không gian hoặc workflow phải rà và cập nhật cả preview lẫn bản đăng nhập thật. Lấy quyết định mới nhất đã được người dùng duyệt làm chuẩn, không mặc định mọi phần preview đều mới hơn bản thật. Ưu tiên dùng chung cấu hình/component. Kiểm tra chuyển không gian, sidebar, breadcrumb, link từ tổng quan, màn con và trạng thái trống; bỏ màn cũ phải bỏ cả lối vào cũ ở hai chế độ. Không báo hoàn tất workflow nếu mới sửa một chế độ hoặc chỉ đổi tên menu; ghi rõ phần chưa tích hợp backend.

Giáo viên kiêm tổ trưởng dùng chung không gian giáo viên theo docs49, vẫn giữ các phân công và quyền môn/khối/bài trên server. Gộp không gian UI không tự gộp role, xóa phân công hay mở rộng quyền. Dữ liệu thật không đi qua adapter giả lập để làm giao diện trông giống preview.

Sidebar Admin lấy bản preview đã duyệt làm chuẩn và dùng chung `adminNavigation` cho preview/đăng nhập thật. Giữ Quản lý học sinh, Khóa học sinh, Cán bộ nhà trường; Tài khoản & quyền/Phân công là tab bên trong Cán bộ nhà trường. Mục Học liệu & chương trình tiếp tục mở KnowledgeWorkspace đã cập nhật theo docs49 ở bản thật; không thay lại bằng màn quản trị nguồn cũ. Đổi menu không cho phép bật thao tác chỉ có trong adapter giả lập trên dữ liệu thật.

Mobile tự ôn bài: Trợ lí AI là vùng chính, SGK mặc định thu gọn với nút mở khi cần và lời nhắc học cùng sách. Chọn phần học vẫn truy cập được khi sách đóng. Mở/đóng sách giữ hội thoại và nội dung đang nhập. Desktop giữ sách bên trái, AI bên phải; quy tắc này không đổi thứ tự câu hỏi/AI trong màn làm quiz.


### Authoring follow-up27/10 — owner feedback

Teacher authoring is desktop-only for now (<=900px shows a computer-use notice); keep student quiz mobile support. Preserve the approved one-question review view. Editing uses shared Câu hỏi/Đáp án/Thiết lập tabs with retained values, compact rows and side-by-side matching columns. Header/title and save footer need visible containers, viewport-safe spacing and grouped question numbers consistent with the right navigation. Structure settings must expose Xóa dạng, pending affected counts and restore/undo before persistent save. Long/many-part questions may scroll in the content region; do not claim arbitrary content fits one screen. Checkpoint16/docs74 records representative preview/authenticated coverage and remaining limits.

Owner27/10 structure follow-up (docs74 checkpoint17): show question count and group-point columns for both authoring modes; practice labels relative allocation without imposing exam total10. Whole-type deletion requires explicit confirmation in the same dialog before pending removal. Keep inline small-group checklists; groups>6 use a replacement dialog view with search,4rows/page and persistent selection across pages/filtering, exact selection count before confirming. Back/X/Escape cancels that selection view; no stacked workspace dialogs. Preserve pending-delete/restore and unsaved structure values. Long stem previews use2lines with full-text tooltip. Representative authenticated/preview QA recorded in docs74.

Owner correction28/10 (docs74 checkpoint18) supersedes checkpoint17 practice points: structure settings show counts only in PRACTICE, including delete confirmation and question selector. TEST retains group/total points. Shared selection/restore flows unchanged;214 FE tests/build and preview/authenticated desktop checks pass. QA5182 only; no scoring/data/backend/production change.

Owner28/10: bên trong tab Thiết lập câu hỏi, hiện nội dung trực tiếp; không thêm accordion/chi tiết đóng-mở cho Giải thích đáp án. Shared review và composer phải nhất quán.

Owner28/10: giữ tab Câu hỏi/Đáp án/Thiết lập khi chuyển câu trong cùng phiên soạn; review đang chỉnh sửa cũng giữ edit mode khi chuyển trước/sau hoặc nhảy câu. Không nhớ tab riêng cho từng câu. Main composer mở đề khác mặc định Đáp án; không thêm persistence. QA docs74 checkpoint19.

Owner28/10: trong Thiết lập composer, chọn Bài học ở dropdown trái trước Nội dung được đánh giá ở dropdown phải, cùng hàng desktop. Lọc nội dung theo bài, suy ra bài từ liên kết câu cũ; đổi bài bỏ lựa chọn nội dung cũ và yêu cầu thầy cô chọn lại, không tự gắn mục đầu. Bài không có nội dung phải có empty-state rõ. QA docs74 checkpoint20.

Owner28/10 practice follow-up: show whole-question counts correct/wrong/unanswered in results, history and teacher reports, no grade/weighted fraction/progress score meter. Partial responses count as wrong in totals; preserve explanations and per-part review. Unanswered is separate, no completed attempt stays “Chưa hoàn thành”. Remove the explanatory Viền xanh/!/− paragraph below teacher question-group navigation; retain visible states, accessible labels and focus. Desktop/mobile and preview/authenticated coverage in docs74 checkpoint21.

28/10 subject report: preview and authenticated student/parent use shared ReportCard; actual enrollment subjects, year/semester filters, all published category entries with spaced wrapping score chips, and subject-detail dialogs. Missing data/TBM show —, genuine0 remains visible; preserve non-ten source denominators. ResponsiveTable supplies mobile cards. Teacher entry/import/session recording explicitly choose category; unclassified drafts prompt classification before publication. Coverage and remaining parent-auth/preview-adapter limits are recorded in docs74 checkpoint24.
