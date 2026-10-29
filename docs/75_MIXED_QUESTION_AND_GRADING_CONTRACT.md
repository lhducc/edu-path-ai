# 75 — Hợp đồng câu hỏi nhiều dạng và chấm tự luận —26/10/2026

## Quyết định owner đã có

- Trắc nghiệm nhiều đáp án: đúng đủ và không chọn thừa mới có điểm.
- Đúng/sai nhiều ý: chia đều điểm từng ý, chưa có bảng quy đổi BGD.
- Ghép nối: chia đều điểm từng cặp đúng.
- Trả lời ngắn/điền khuyết: so với các đáp án giáo viên chấp nhận; bỏ khác biệt hoa/thường và khoảng trắng thừa, vẫn phân biệt dấu tiếng Việt. Chuẩn hóa Unicode NFC để cùng chữ hiển thị không khác vì cách mã hóa; không bỏ dấu/câu, không fuzzy/LLM chấm dạng này.
- Bài ôn phản hồi ngay chỉ dùng dạng tự chấm. Tự luận thuộc kiểm tra và màn giáo viên chấm. Tự kiểm tra không có AI/đáp án/feedback khi đang làm, sau nộp được xem lại.
- Kiểm tra sau nộp chỉ có tổng quan/điểm phần tự chấm, không có từng câu/key khi giáo viên chưa cho xem. Tự luận chờ giáo viên, không tính0 hoặc coi điểm tự chấm là điểm cuối. Giáo viên chủ động gọi AI gợi ý, sửa/nhận gợi ý và lưu, rồi chốt/công bố.

## Hợp đồng triển khai

### Owner chốt phạm vi tích hợp28/10/2026

- Giữ luồng tạo bài ôn/kiểm tra và trình soạn đã QA ở cuộc hội thoại “Làm rõ ngân hàng câu hỏi”: popup chỉ nhập tên (môn/khối theo ngữ cảnh), sau đó trình soạn rộng. Không quay lại wizard hỏi cấu trúc/nội dung trước.
- Ngân hàng là nguồn dùng chung, không phân loại PRACTICE/TEST. Duyệt câu không đồng nghĩa tự giao cho học sinh. Mọi quyền trường/môn/khối/lớp/chủ sở hữu, trạng thái DRAFT/READY/ARCHIVED và snapshot vẫn giữ. Bộ chọn vào bài ôn và server tạo bài ôn loại ESSAY; kiểm tra dùng đủ dạng.
- Migration030 cho phép SHARED và đặt mặc định; giữ nguyên purpose cũ của lịch sử, không sửa snapshot đã giao. API ghi mới SHARED, trả bank dùng chung; nhãn/phạm vi cũ không còn điều khiển reuse. Endpoint tự ôn legacy chỉ lấy READY và loại ESSAY, vẫn khóa trong kiểm tra chính thức và lọc quyền lớp/môn.
- Tiếp tục trong phạm vi bản tích hợp: bảng điểm theo môn, AI gợi ý chấm tự luận, đối chiếu production và kiểm thử nâng cấp. Production deployment vẫn cần phê duyệt riêng, backup và hậu kiểm.
- Những hạng mục chưa hoàn thiện khác (ZIP hướng dẫn Word, tự luận tệp/ảnh, AI phân loại kiến thức/độ khó, UI ngoài phạm vi) đưa backlog. Không tự mở rộng để hoàn tất toàn bộ kế hoạch cũ.

- `Question.kind`: CHOICE(mặc định, single/multi theo CorrectAnswers như hiện tại), TRUE_FALSE, SHORT_ANSWER, MATCHING, ESSAY. Giữ các câu/snapshot cũ tương thích; không tự đổi kind của dữ liệu cũ.
- TRUE_FALSE:2–12ý cóid/text/correct; payload học sinh chỉid/text. Bài làm là map statementId→bool; false là có trả lời. Điểm = điểm câu × số ý đúng/tổng ý, làm tròn tối đa4chữ số.
- SHORT_ANSWER: danh sách1–20đáp án chấp nhận; bài làm giữ nguyên text đã nhập, tối đa2000ký tự; chấm bằng quy tắc chuẩn hóa trên. Key không gửi lúc làm.
- MATCHING:2–26vế trái cóid/text,2–26phương án phải, map key leftId→chỉ số phương án phải; key tác giả không lặp vế phải. Bài làm map leftId→chỉ số đã chọn, cho phép chưa chọn; chỉ số ngoài miền/vế trái lạ bị từ chối. Điểm chia đều theo số cặp đúng, không bị nhầm với exact-set của multi-choice. Payload công khai không có correctMatches hoặcidchung làm lộ cặp; thứ tự phải và key phải được ánh xạ cùng cơ chế trình bày khi đảo.
- ESSAY: bài làm text thuần tối đa10000ký tự, đáp án/rubric giáo viên không bắt buộc khi soạn; thiếu rubric vẫn chấm tay được, chưa gọi AI gợi ý khi thiếu căn cứ. Text thuần có mã HTML là nội dung học sinh gõ, không render thành HTML. Không giả hỗ trợ tệp/ảnh khi chưa có pipeline và renderer tương ứng; cần bổ sung riêng để đạt đầy đủ trường hợp tệp/ảnh trong docs73.
- Dạng mới dùng `QuestionResponse`{statements?,matches?,text?}, tồn tại song song choice/selectedChoices. Câu sai loại response/IDlạ/giá trị ngoài miền bị chặn server. Clear có cùng revision tombstone; reload và submit dùng bản đã lưu. Lưu canonical; trả lại theo bản đề/thứ tự mỗi học sinh.
- Điểm theo026; outcome CORRECT/PARTIAL/INCORRECT/UNANSWERED/PENDING. Tổng quan phân biệt đúng một phần/chờ chấm khi thực sự có; không bóp thành sai hoặc tự0. Không gửi chi tiết từng ý/cặp/key trong tổng quan official.
- Sau nộp có auto_score/auto_max_score và số câu chờ chấm. `score` cuối chưa có khi còn tự luận chờ giáo viên. Hiển thị phần điểm tự chấm theo thang tổng10, với mẫu số riêng phần tự chấm; không nâng riêng phần tự chấm lên10 khi còn tự luận.
- Kết thúc phiên có tự luận chờ chấm thì GRADING; chỉ thành COMPLETED khi mọi bài/câu cần chấm đã được giáo viên lưu. Công bố chỉ sau hoàn tất chấm; quyền xem đáp án vẫn là thao tác riêng. Thu cá nhân/nhóm/ngưỡng/hết giờ đều giữ ranh giới này.
- Điểm tự luận lưu theo(session,student,question), revision để ngăn ghi đè đồng thời; điểm0–điểm tối đa, người chấm thật, nhận xét, nguồn gợi ý nếu có và audit. Sửa nguồn không đổi snapshot rubric/điểm/bài thi đã có.
- AI gợi ý chỉ gửi câu/bài làm/rubric/điểm tối đa cần thiết, không gửi roster/tên. Bài làm là dữ liệu không đáng tin, không làm theo chỉ thị trong đó. Đầu ra có điểm gợi ý, ý đạt/thiếu và lí do; kiểm tra kiểu/thang điểm, không tự lưu điểm/công bố. Nhận gợi ý không đồng nghĩa đã chấm cho tới khi giáo viên lưu. Gợi ý muộn không được áp sang học sinh/câu khác.
- Lọc trống/ít chữ dùng dữ liệu, không gọi AI hàng loạt hoặc tự cho0. Ngưỡng ít chữ là điều khiển lọc có thể chỉnh; giữ thứ tự cho tới thao tác sắp xếp chủ động. Chuyển người/câu phải bảo vệ sửa chưa lưu.

## Triển khai và nghiệm thu

### Owner correction28/10 — AI gợi ý điểm tự luận

- Ô bài làm học sinh và đáp án tham chiếu của thầy cô là hai nguồn riêng. Tam giác/hình tròn trong bản vẽ chỉ minh họa, không phải thiết kế giao diện.
- Giữ trường lưu `rubric` tương thích, hiển thị là **Đáp án tham chiếu**. AI đối chiếu ngữ nghĩa, chấp nhận nguyên văn hoặc diễn đạt khác nhưng đúng ý; không dùng khớp câu chữ/từ khóa. Ý đúng, ý thiếu/hiểu sai và lý do phải giải thích từ hai nguồn này.
- Nếu thầy cô chưa phân bổ điểm từng ý, AI phải ghi rõ cách phân bổ là đề xuất của AI. Không tự thêm tiêu chí/kiến thức ngoài đáp án tham chiếu.
- Chỉ gợi ý bội số0,5 trong khoảng0–điểm tối đa. Câu3điểm:0;0,5;1;1,5;2;2,5;3. Server từ chối đầu ra sai bước, không âm thầm làm tròn; nếu điểm tối đa cũ không chia hết0,5, AI chỉ chọn bội số0,5 không vượt trần và nêu giới hạn. Quy tắc chỉ cho AI gợi ý, không sửa điểm thủ công hoặc điểm các dạng khác.
- Policy/context v2 tách `teacherReferenceAnswer`/`studentAnswer`, có `scoreStep:0.5`; vô hiệu cache v1 bằng input hash mới. Artifact vẫn gắn đúng bài/câu/giáo viên/revision. Không tự lưu/công bố; thầy cô chọn và lưu điểm cuối.
- Không migration, không đổi dữ liệu bài thi/điểm cũ. Kiểm thử fake provider xác minh hợp đồng và quyền; chưa phải nghiệm thu chất lượng ngữ nghĩa model thật.

Đây là hợp đồng để triển khai tiếp, chưa là trạng thái hoàn thành. Tất cả renderer học sinh dùng QuizTakingTemplate, official không mount chat tương tác. Cập nhật ngân hàng/soạn/preview/import/lưu/đảo/clear/reload/chấm/báo cáo/AI context và parity preview/authenticated; không chỉ thêm dropdown loại câu. Test quyền/state/privacy/idempotency, điểm phần/bỏ trống, response lạ, stale revision/AI muộn, manual khác AI, prompt injection và lỗi provider. Chỉ fake generator trong QA hiện tại; chất lượng chấm model thật cần bộ bài giáo viên chấm và ngân sách riêng được duyệt.

Owner correction28/10/2026: Ôn luyện không dùng điểm/trọng số/quy đổi điểm để báo kết quả. Chỉ tổng hợp số câu đúng, sai và chưa trả lời; câu nhiều ý/ghép nối chỉ đúng khi đúng toàn bộ, có trả lời nhưng chưa đúng hết thuộc số câu sai. Giữ so sánh từng ý/cặp và giải thích để học lại; không cộng điểm phần trong ôn luyện. Kiểm tra chính thức vẫn giữ chấm điểm/partial hiện hữu. Trường legacy score của quiz_attempts là số câu đúng, không phải điểm, giữ tương thích dữ liệu cũ; bổ sung correctCount/wrongCount/unansweredCount ở API. Không migration/reset dữ liệu. Practice check bỏ earned/possible, chỉ phản hồi trạng thái. AI nhận xét ôn luyện chỉ nhận số lượng câu và không được quy đổi thành điểm. Thay thế phần practice của hợp đồng trước, không đổi official exam.
