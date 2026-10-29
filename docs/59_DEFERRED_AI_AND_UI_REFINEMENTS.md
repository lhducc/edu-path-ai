# 59 — Góp ý AI và giao diện cần xử lý sau

**Update24/10:** Owner has now authorized implementing clear items autonomously on local QA only. Follow [65_LOCAL_NOTED_REFINEMENTS.md](65_LOCAL_NOTED_REFINEMENTS.md) for implementation and actual verification; the plan-only restrictions below describe the earlier note-taking sessions. No push/deploy or paid AI probe is authorized.

Owner confirmed 23/10/2026: record these items for later implementation. Update24/10: v0.2.0 has been released (docs63); the backlog below remains deferred. New notes authorize documentation only, not application changes or another deployment.

## AI ôn bài: giải thích dễ hiểu và dẫn nguồn trung thực

- Giữ nguồn SGK ở cuối câu trả lời. Không lặp “theo sách”, “đúng theo sách” trong từng đoạn; không để yêu cầu bám nguồn làm mất khả năng giải thích sư phạm.
- Phân biệt nội dung thật sự có trong nguồn, suy luận từ nội dung đó và ví dụ do AI đặt thêm. Không gán cách giải, quy ước hay yêu cầu cho SGK nếu trang được truy xuất không nói như vậy. Câu “sách dặn dùng bội 1000 hay bảng 1024” trong hội thoại là một khẳng định cần kiểm chứng, không phải dữ kiện đã xác nhận.
- Khi học sinh nói chưa hiểu, tìm đúng bước bị vướng và đổi cách diễn đạt; không chỉ lặp lại phép tính. Giải thích vì sao cần từng phép nhân, dùng ví dụ cụ thể, Markdown và một bước kiểm tra ngắn.
- Với câu 1 về GB → B: minh họa từng tầng GB → MB → KB → B, giải thích mỗi tầng chứa bao nhiêu đơn vị nhỏ hơn và vì sao cần ba lần nhân. Dùng dấu ≈ cho ước lượng; phân biệt với quy ước 1024 khi thực sự cần, không đưa hai hệ đổi cùng lúc làm rối người mới.
- Chế độ lời giải từng bước được owner đánh giá tốt: giữ dữ liệu → thao tác → lý do → kết quả → lưu ý. Chỉ giải câu đang hỏi, không tự bung cả bốn câu khi yêu cầu là “phần vừa hỏi”.
- Mỗi ví dụ phải đầy đủ và tự kiểm tra tính nhất quán. Hồi quy trường hợp 6 → 110 (không phải 100), 3 → 011 và 2 → 010; giải thích vì sao hoạt động dùng dãy 0–7.
- Sau khi sửa, kiểm tra hội thoại nhiều lượt: chưa hiểu → hỏi “tại sao” → chất vấn nguồn → lời giải. Không gọi API trả phí chỉ để ghi nhận kế hoạch này.

## Rà soát spacing toàn hệ thống

- Nút sát card cuối bài (ví dụ “Em đã đọc xong”), nhóm nút, khoảng cách nhãn/control, select và thanh điều hướng câu hỏi cần được rà soát cùng một đợt khi đủ quota.
- Dùng quy tắc khoảng cách dùng chung, tránh chồng nội dung do thanh sticky và tránh sửa lẻ bằng margin tùy ý. Kiểm tra desktop/mobile và các trạng thái nội dung dài, rỗng, lỗi.
- Áp dụng đồng nhất preview và ứng dụng đăng nhập. Đây là kế hoạch kiểm tra toàn hệ thống, chưa phải tuyên bố mọi chỗ spacing đã được sửa.

## Xem trước toàn đề

- Chuyển thao tác “Xem trước toàn đề” sang popup/modal đủ rộng để đọc toàn đề và quay lại soạn câu thuận tiện.
- Giữ nguyên câu đang chọn, dữ liệu chưa lưu, đáp án, thanh xác nhận và luồng lưu bộ câu hỏi. Kiểm tra focus, Escape, cuộn nội dung và màn hình nhỏ; không để toolbar che câu hỏi.

## Tổ chức thông tin và phân cấp thị giác toàn hệ thống

- Ngoài màu/độ tương phản đã ghi ở docs54, rà soát cách nhóm dữ liệu, tiêu đề, thông tin phụ, empty state và vị trí hành động.
- Mẫu cần cải thiện: hồ sơ học sinh, tạo lộ trình củng cố và nhận xét giáo viên hiện trải dài, trống, chưa giúp người dùng hiểu thứ tự thao tác. Tổ chức theo công việc, phân biệt dữ kiện học tập, đề xuất AI và nội dung giáo viên xác nhận.
- Không thêm dữ liệu giả hoặc card trang trí để lấp khoảng trắng. Giữ quyền truy cập, phạm vi chia sẻ nhận xét và quyền duyệt của giáo viên.

## Làm rõ định hướng thị giác — owner xác nhận24/10/2026

- Giữ nhận diện education/gamification của EduPath: xanh/cyan, góc bo mềm, chữ thân thiện và nút có phần đế nổi. WeDo chỉ là tham chiếu về cảm giác đầy đủ, gắn kết và hoàn chỉnh; không sao chép style, banner hoặc gradient của WeDo.
- Cảm giác trống không chỉ do thiếu màu hoặc thiếu component. Rà cách gom nhóm, tỷ lệ vùng chính/phụ, nhịp bố cục và liên kết giữa tiêu đề–dữ liệu–hành động. Phát triển cá tính EduPath nhất quán sang card, icon, vùng mở đầu và trạng thái rỗng; không nhấn mọi thành phần ngang nhau.
- Có thể bổ sung thông tin hoặc thao tác hữu ích khi chúng thực sự giúp người dùng; không thêm số liệu giả hoặc trang trí chỉ để lấp khoảng trắng.

## Tiêu đề dài và xuống dòng lẻ một chữ — note24/10/2026

- Ví dụ tên trường ở sidebar: “Tiểu Học Và Trung Học Cơ Sở Cái Dầu” đang để riêng chữ “Dầu” ở dòng cuối, nhìn mất cân đối.
- Rà cách ngắt dòng và chiều rộng vùng tiêu đề/tên trường, giữ các cụm từ hợp lý và tránh một từ đứng lẻ nếu có thể. Không hard-code cách ngắt chỉ cho tên trường hiện tại; kiểm tra tên ngắn/dài, sidebar mở/thu gọn và desktop/mobile.
- Bảo đảm người dùng vẫn đọc được tên đầy đủ khi cần; không tự đổi tên trường được lưu hoặc chỉ thu nhỏ chữ quá mức để ép một dòng.

## Điều hướng “Các phần học” trong tự ôn bài — note24/10/2026

- Luồng mong muốn theo ảnh: danh sách phần của Bài3 (ảnh2) → mở một phần/SGK (ảnh3) → bấm “Các phần học” → trở về đúng danh sách phần của Bài3 (ảnh2).
- Hiện owner báo nút này đưa ra ngoài màn chương trình học/bản đồ các bài (ảnh4). Đây là lỗi lùi quá một cấp; cần phân biệt nút “Các phần học” với nút cấp ngoài “Bản đồ học tập”.
- Khi quay lại, giữ bài/môn đang chọn và trạng thái học tập; không đánh dấu hoàn thành, xóa hội thoại hoặc mất nội dung AI đang nhập chỉ vì đổi cấp hiển thị. Kiểm tra mở phần khác sau khi quay về, desktop/mobile và cả preview/authenticated.
- Chỉ ghi nhận để sửa sau; chưa thay code hoặc phát hành từ yêu cầu note này.

## Case study: đủ thông tin nhưng giáo viên vẫn khó dùng —24/10/2026

- Owner dùng component chi tiết tài liệu làm case study của cả dự án: bố cục có đủ thông tin nhưng cảm nhận thị giác quá đơn giản, khó đọc và khó sử dụng. Người phát triển cũng gặp khó khăn; không mặc định giáo viên lớn tuổi hoặc ít quen công nghệ sẽ tự hiểu luồng. Phản hồi về OLM là trải nghiệm khách hàng kể lại, không phải đánh giá sản phẩm đã được kiểm chứng độc lập.
- Tách các tiêu chí cần đạt: dễ đọc (cỡ chữ, tương phản, khoảng cách), dễ hiểu (ngôn ngữ gần với công việc giáo viên) và dễ thao tác (trạng thái, hành động chính, kết quả/đường quay lại rõ ràng). Chỉnh màu/viền hoặc thêm component riêng lẻ không đủ chứng minh đã giải quyết vấn đề.
- Với ảnh tham chiếu, cần đánh giá độ nổi của thông tin phụ, cách nhóm người biên soạn/sửa/duyệt và sự ưu tiên giữa mở PDF, tạo phiên bản mới và lưu trữ. Nhãn quản lý phiên bản có thể cần giải thích theo mục đích sử dụng; thao tác lưu trữ cần phân biệt với công việc thường dùng. Đây là điểm cần nghiên cứu khi sửa, chưa phải quyết định đổi quyền hay tên nghiệp vụ.
- Khi thiết kế lại, xác định tác vụ chính và trạng thái thực tế trước, rồi tổ chức nội dung/nhấn thị giác theo tác vụ. Giữ nhận diện EduPath education/gamification; giáo viên không phải học thêm thuật ngữ kỹ thuật để hoàn thành công việc.
- Nghiệm thu bằng tác vụ thực: mời giáo viên, ưu tiên người lớn tuổi/ít quen công nghệ, tự tìm tài liệu, mở sách, nhận biết trạng thái và thực hiện bước phù hợp mà không được chỉ từng nút. Quan sát chỗ dừng, đọc nhầm, bấm nhầm và cần hỏi; kiểm tra cảm nhận dễ đọc/dễ hiểu trực tiếp. Người code tự dùng và ảnh đẹp không thay thế kiểm thử với người dùng.
- Ghi nhận cho đợt rà UI/UX sau; không sửa code hoặc deploy từ trao đổi này.

## Báo cáo kết quả kiểm tra cho học sinh, không lộ đáp án — note24/10/2026

**Cập nhật thực thi local:** owner đã cho tiếp tục big update; mục này đã triển khai và qua API/browser QA ở cả authenticated và preview. Hợp đồng, bằng chứng và giới hạn ở [68](68_STUDENT_EXAM_RESULT_REPORT.md). Các dòng “chưa cho phép sửa code/triển khai sau” bên dưới là trạng thái lúc nhận note, đã được thay thế bởi đợt thực thi này; chưa push/deploy hoặc owner QA cuối.

- Khách hàng yêu cầu bổ sung báo cáo cho chính học sinh: tổng số câu đúng/sai và nhận biết từng câu mình làm đúng hay sai. Không công bố đáp án đúng của câu hỏi. Ghi nhận để triển khai sau; yêu cầu này chưa cho phép sửa code, tự công bố điểm hoặc deploy.
- Phạm vi là kết quả bài kiểm tra đã được giáo viên công bố theo luồng hiện hành; không tự mở kết quả ngay khi học sinh nộp bài. Tách rõ kết quả kiểm tra với điểm chính thức trong Sổ liên lạc, không buộc phải ghi sổ mới xem được báo cáo bài kiểm tra.
- Hiển thị điểm, tổng số câu và trạng thái từng câu theo đúng bài/mã đề học sinh đã nhận. Câu bỏ trống cần trạng thái “Chưa trả lời” riêng, không trình bày như câu đã chọn sai. Dữ liệu do hệ thống chấm cung cấp, không dùng AI suy đoán đúng/sai.
- Không đánh dấu phương án đúng, không trả khóa đáp án hoặc lời giải/giải thích làm lộ đáp án trong báo cáo học sinh. Quyền giáo viên xem bài và đáp án giữ nguyên; báo cáo học sinh chỉ truy cập được bài của chính mình.
- Điểm cần xử lý khi triển khai: API Session hiện bổ sung `correct` và `explanation` sau `released_at` (assessment.go). Chỉ giấu trên giao diện không đáp ứng yêu cầu này. Cần rà toàn bộ đường trả dữ liệu cho học sinh, trả trạng thái chấm an toàn và kiểm thử không lộ đáp án qua payload sau công bố; trước công bố vẫn phải khóa kết quả. Đây là phát hiện từ source, chưa phải một bản vá đã phát hành.
- Nghiệm thu: trước/sau công bố, bài đúng/sai/bỏ trống, mã đề và lựa chọn đã đảo, quyền truy cập bài người khác, preview/authenticated, desktop/mobile. Kiểm tra các nguồn đáp án trong payload, không chỉ ảnh giao diện. Không áp thay đổi này sang luồng ôn luyện có lời giải nếu chưa xác định yêu cầu riêng.

## Chốt hai đợt phát hành và mở rộng tự học Tin học6 — owner24/10/2026

### Đợt1: big update cho ứng dụng thật

- Hoàn tất các mục big update đã chốt, QA agent rồi chủ dự án kiểm thử/feedback. Việc triển khai còn lại vẫn tạm dừng theo yêu cầu trước đó; cập nhật plan này không khởi động lại luồng tự chạy.
- **Bổ sung phạm vi:** chuẩn bị đầy đủ phần ôn tập/tự học tại nhà cho chương trình Tin học lớp6, mở rộng từ Bài3–4 hiện có sang các bài còn lại.
- Chủ dự án sẽ trích các file PDF và đặt vào folder theo cách đã làm Bài3–4, rồi cung cấp vị trí/bộ file. Phần nhập dữ liệu phụ thuộc các file này; hiện chưa có xác nhận đã nhận đủ, chưa import thêm.
- Khi có dữ liệu và owner cho tiếp tục: kiểm kê đủ bài/trang theo đúng bộ sách, đối chiếu mục lục; gắn chương/bài/phần học, đơn vị kiến thức, nguồn/trang PDF và phạm vi Tin học6; nhập theo workflow đã dùng cho Bài3–4. Giữ truy vết nguồn, phiên bản và các bước kiểm tra/duyệt/xuất bản theo quyền hiện hành. Không suy đoán nội dung thiếu hoặc báo đã có học liệu khi chỉ mới có khung bài.
- Giữ và đối chiếu Bài3–4 để không tạo trùng hoặc ghi đè nguồn đã duyệt. Rà thứ tự bài, ảnh/trang sách, phần học, điều hướng học sinh và ngữ cảnh AI; kiểm tra local trước khi đưa dữ liệu lên môi trường thật. PDF/nội dung sách và dữ liệu riêng vẫn ở kho private, không đưa vào Git/frontend bundle.
- Cần phân biệt phạm vi nội dung tự học toàn chương trình với việc tự sinh ngân hàng câu hỏi/đề thi toàn chương trình. Số câu ôn cho từng bài và nội dung cần biên soạn thêm chưa được chốt trong yêu cầu này; lập danh sách thiếu khi kiểm kê, không tự đánh dấu hoàn tất từ PDF đơn thuần.
- Đây thuộc bản phát hành big update. Số phiên bản chưa chốt; production vẫn cần phê duyệt release riêng, backup và kiểm tra theo AGENTS/docs55. Không deploy từ yêu cầu ghi plan.

### Đợt2: bản trải nghiệm mẫu qua QR, làm sau đợt1

- Owner xác nhận **hai bản phát hành/deploy khác nhau**: xong big update trước, sau đó mới chuyển sang sửa và phát hành bản trải nghiệm mẫu. Không gộp demo QR vào đợt1; không khởi động phần demo trong lúc big update còn dở. Cách hosting/URL cụ thể và số phiên bản để chốt sau.
- Mục tiêu là giới thiệu tính năng để người quét QR hiểu sản phẩm; không phải chứng minh kỹ thuật hoặc kiểm thử tải. **100 user là100 người quét QR**, cùng trải nghiệm **một kịch bản chuẩn bị sẵn**, không phải100 học sinh có100 kịch bản riêng. Mỗi khách có trạng thái trải nghiệm riêng, không sửa dữ liệu của nhau.
- Dùng chung UI/component và luồng sản phẩm theo bản thật được duyệt sau big update; không sao chép một bộ màn hình riêng dễ lệch. Tận dụng adapter preview và tách fixtures/bộ chạy kịch bản khỏi backend thật; tránh rải nhánh demo khắp domain/backend hoặc tạo100 tài khoản production chỉ để xem demo.
- Dữ liệu nền trường EduPath Demo: khối6–9, danh mục các môn và lớp/phân công mẫu đủ cho câu chuyện. Tái sử dụng cấu trúc trường Cái Dầu khi phù hợp, không chép thông tin cá nhân thật, credential hoặc kết quả học sinh thật vào demo công khai. Học liệu/workflow học tập tập trung Tin học; môn chưa có học liệu hiện đúng trạng thái.
- Chuẩn bị bài kiểm tra10 câu, bài ôn5 câu, học sinh/kết quả/phân tích/lộ trình/nhận xét mẫu và mục Demo kiểm tra để chạy cùng một kịch bản xuyên suốt. Các con số và trạng thái phải nhất quán theo kịch bản; không giả vờ là bằng chứng học tập thật. Có đường đặt lại trải nghiệm riêng.
- **Đã chốt AI:** câu trả lời mẫu theo ngữ cảnh, không gọi AI thật, không giới hạn3–5 lượt. Có phản hồi dẫn về kịch bản khi ngoài phạm vi; hiển thị rõ dữ liệu/phản hồi AI mô phỏng. Cấu hình AI thật/budget của production độc lập.
- Hiện chỉ ghi plan; chưa tạo seed mới, đổi preview, chạy kịch bản hay deploy. Chi tiết kịch bản và phạm vi tương tác từng màn sẽ cùng owner duyệt khi bắt đầu đợt2.

## Bản cải thiện giao diện — ưu tiên bảng điểm, owner chốt25/10/2026

Chỉ ghi kế hoạch từ phản hồi này, chưa sửa code hoặc triển khai production. Bản v0.3.0 đã phát hành theo docs70; rà UI còn lại thuộc bản tiếp theo, tách bản trải nghiệm QR. Gom đầu việc theo phiên bản, chốt phạm vi và QA trước phát hành; hotfix production xử lý riêng khi được duyệt.

**Ưu tiên đầu tiên: sửa nghiệp vụ biểu diễn Sổ liên lạc/bảng điểm.** Owner xác nhận ảnh preview “Bảng điểm các môn” là hành vi đúng; production hiện chỉ liệt kê từng bản ghi điểm đã công bố là chưa đáp ứng. Đây là khoảng trống nghiệp vụ/tích hợp, không chỉ chỉnh màu hoặc spacing.

Checkpoint28/10 (docs74 checkpoint24): đã tích hợp local/QA bảng môn từ enrollment/class-subject thật, phân loại ĐGTX/GK/CK, nhiều đầu điểm/điểm0 và chi tiết môn; preview/đăng nhập dùng chung ReportCard. Server kiểm tra nháp/công bố, quyền học sinh/phụ huynh, revision/audit và giữ nguyên điểm nguồn. Owner chọn TBM tự tính nhưng tạm hoãn cung cấp quy tắc, nên cột TBM giữ dấu —. Không coi checkpoint này là đã phát hành production hoặc hoàn tất công thức TBM. Preview import/session-record adapter chưa đầy đủ; backend thật có kiểm thử riêng. Rà thị giác rộng hơn bên dưới vẫn là backlog.

- Hiển thị toàn bộ môn thuộc chương trình/lớp của học sinh trong năm học đang xem, kể cả môn chưa có điểm. Lấy danh mục thật, không hard-code tám môn từ ảnh. Môn chưa có điểm để trống hoặc ký hiệu chưa có, không gán0.
- Mỗi môn một hàng, bốn cột điểm: **ĐGTX, GK, CK, TBM**. ĐGTX phải chứa được nhiều đầu điểm; không ép về một điểm duy nhất.
- Chỉ đưa điểm chính thức đã công bố vào đúng loại cột; không tự coi mọi kết quả bài kiểm tra là điểm ĐGTX/GK/CK. Điểm chưa công bố không được lộ qua API cho học sinh/phụ huynh.
- TBM lấy theo quy tắc và dữ liệu hợp lệ đã được hệ thống chốt; khi triển khai phải kiểm tra cách tính, điều kiện đủ điểm và kỳ/năm, không tự phát minh công thức hoặc dùng0 thay dữ liệu thiếu.
- Rà luồng giáo viên ghi/nhập, phân loại, điều chỉnh, công bố → học sinh/phụ huynh xem để đóng luồng thực tế. Phân biệt bảng tổng hợp môn với chi tiết kết quả kiểm tra; quyết định cách mở chi tiết khi triển khai, không xóa lịch sử dữ liệu.
- Đồng bộ preview và ứng dụng đăng nhập bằng component dùng chung; giữ phân quyền server và audit. Kiểm tra không có điểm, chỉ có một loại điểm, nhiều ĐGTX, điểm0 hợp lệ, điểm nháp/công bố, đổi học kỳ/năm/lớp và desktop/mobile.
- Trước khi báo hoàn tất: chứng minh lấy đủ môn từ backend và phân loại điểm thật đúng, không chỉ cập nhật bảng trong preview. Những chính sách tính điểm chưa xác định phải ghi lại để owner chốt.

Sau đầu việc này tiếp tục rà tổ chức thị giác Sổ liên lạc (nhất là “Hành trình lớp học”), Sổ điểm giáo viên và phần đầu Ngân hàng câu hỏi. Các màn đã hưởng component chung chưa được coi là đã rà UI/luồng trọn vẹn.

## Điều kiện nghiệm thu đợt sau

QA28/10 (docs74 checkpoint25), nonblocking UX: mở lại một bộ câu hỏi đã lưu rồi bấm Thoát khi chưa sửa vẫn hiện “Các thay đổi chưa lưu sẽ không được giữ lại”. Chưa có kiểm tra dirty-state trong composer; không gây mất dữ liệu nhưng thông báo dễ gây hiểu nhầm. Đợt QA này chỉ ghi nhận, chưa đổi luồng được owner duyệt.

Có danh sách màn đã rà soát, ảnh desktop/mobile ở cả hai chế độ, kiểm tra tương phản/spacing/focus và hồi quy các luồng chính. Chỉ triển khai production sau phê duyệt phát hành riêng.
