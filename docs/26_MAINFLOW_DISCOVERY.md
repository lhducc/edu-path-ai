# Mainflow: duyệt tri thức, tự học, đánh giá — brainstorm19/10/2026

## Xác nhận sau trao đổi

Người dùng đã **chốt các thay đổi theo plan vừa trao đổi**, gồm UI và setup ở docs23/25 cùng hướng mainflow tại đây. Đây là xác nhận hướng triển khai cho đợt code tiếp theo, không phải yêu cầu bắt đầu code trong lượt này. Các tham số đã ghi còn mở (mẫu mã, ngưỡng quiz, quyền chủ nhiệm/reset, công thức điểm...) vẫn cần chốt, không tự điền. Riêng **RAG** người dùng đang cần hiểu thêm trải nghiệm upload PDF như ChatGPT; chưa coi phương án UI duyệt chunk và pipeline kỹ thuật là quyết định cuối cùng. Không đổi provider hoặc chuyển sang gửi cả sách mỗi câu hỏi khi chưa thống nhất.

Trải nghiệm mong muốn: tải sách một lần, hệ thống chuẩn bị, xác nhận nguồn/phạm vi rồi AI tự tìm nội dung liên quan; không bắt tổ trưởng làm thao tác chia đoạn thủ công. Cần giải thích phân biệt đọc PDF trực tiếp trong ngữ cảnh với tra cứu file đã lập chỉ mục, không khẳng định cơ chế nội bộ của phiên ChatGPT cụ thể. OpenAI có cả file inputs (PDF chữ+hình với model phù hợp) và hosted File Search (tra cứu semantic/keyword trên kho file). Đây là tham khảo, không phải quyết định dùng OpenAI trong EduPath.

Chỉ kế hoạch/trao đổi, chưa sửa source, parser, DB hoặc gọi AI trả phí. Tin học6 là dữ liệu demo; khối/lớp/môn phải theo cấu hình trường, không hard-code6–9 (hiệu chỉnh người dùng sau doc25). Các phương án UX/kỹ thuật bên dưới là đề xuất, chưa coi mọi chi tiết là đã duyệt.

## 1. Kho tri thức và rủi ro chunking

Người dùng hình dung PDF→xử lý→đọc dữ liệu đã chunk→xác nhận; muốn nghe phân tích trước đưa ý tưởng. Giữ PDF gốc và tham chiếu trang; vectorDB không thay kho lưu nguồn. UI dùng “Nội dung đã trích xuất/Đoạn kiến thức”, không buộc user hiểu embedding.

Đề xuất workspace duyệt: PDF gốc bên trái, cây chương/bài và các đoạn trích bên phải, chọn đoạn để mở đúng trang; cho thấy đoạn thuộc bài/mục/trang/phiên bản nào. PDF xem được cả hình; text chunk **không tự chứa hiểu biết về hình**. Trang có sơ đồ/bảng cần kiểm tra phần giải thích đã trích đủ, OCR/multimodal chỉ chọn sau xem PDF thực tế. Chưa chốt parser mới. Tham khảo kỹ thuật: https://pymupdf.readthedocs.io/en/latest/app1.html và https://pymupdf.readthedocs.io/en/latest/page.html (tách đọc chữ và render trang, không quyết định đổi stack).

Sai có thể ở trích xuất (thứ tự cột, thiếu chữ/caption), ranh giới (cắt định nghĩa khỏi ví dụ, trộn hai bài), metadata (gán sai bài/trang), hình/bảng bị bỏ hoặc truy xuất nhầm sau khi đã chia đúng. Embedding không sửa lỗi đầu vào; RAG không đảm bảo tuyệt đối không bịa.

Đề xuất chia theo chương→bài→mục/ngữ nghĩa trước giới hạn độ dài, giữ ngữ cảnh/nguồn, tránh cắt ví dụ/câu hỏi/đáp án tùy tiện. Cần UI phát hiện đoạn trống/quá ngắn/mất trang, review gộp/tách/gán lại hoặc yêu cầu xử lý lại, và bộ câu hỏi thử truy xuất có đối chiếu nguồn trước nghiệm thu. Chỉnh nội dung/ranh giới sau embedding phải tái lập chỉ mục phần ảnh hưởng, không giữ vector cũ. Chưa chốt sẽ embed trước review như pipeline hiện tại hay sau review để giảm làm lại; cả hai đều chỉ được student/generation truy xuất khi đã duyệt, xuất bản và scope đúng. Xác nhận cuối là xuất bản phiên bản hợp lệ, không tự public ngay khi upload xong.

## 2. Chương trình tự học độc lập kho tri thức

Yêu cầu: tự tạo chủ đề/chương→workspace bài→nội dung/mục nhỏ. Không sinh cấu trúc bài bắt buộc từ chunk hoặc xóa bài khi đổi nguồn. Bài có học liệu PDF/trang sách và quiz riêng; gắn nguồn tri thức đã xuất bản để AI hỗ trợ đúng bài. Upload học liệu bài không tự cấp quyền dùng cho RAG. Có thể chọn trang từ PDF nguồn đã có để tránh upload trùng, vẫn hỗ trợ học liệu riêng theo quyền/phê duyệt.

Đề xuất kết hợp hai hướng người dùng nêu: vào bài thấy các chặng nhỏ; mở chặng→đọc khái niệm/ví dụ→AI gợi ý hoặc hỏi áp dụng→mini quiz đã duyệt→mở chặng kế→quiz tổng. Lưu tiến độ và quay lại chặng dở, xem lại chặng hoàn tất; không bắt ngồi học hết bài một lần nếu mất mạng/thoát. Hoàn thành các chặng và quiz tổng theo điều kiện được giáo viên cấu hình mới đánh dấu xong bài. Ngưỡng qua, số lần thử, bỏ qua, thứ tự và quyền soạn/duyệt bài cần chốt.

Không “freeze” thiết bị hoặc khóa thoát để suy ra học nghiêm túc: đề xuất chế độ tập trung thu sidebar, nhiệm vụ ngắn và kiểm tra hiểu. Thời gian mở trang/đọc xong không chứng minh nắm vững. AI hỗ trợ ví dụ/hints bám nguồn; không cần fine-tuning để bắt đầu. Nội dung quyết định mở khóa/chấm điểm dùng quiz+đáp án do giáo viên duyệt; câu sinh tức thời chỉ bổ trợ cho đến khi có cơ chế kiểm chứng phù hợp. Mini quiz/tự học không tự trở thành bằng chứng đánh giá chính thức trong quyết định mới.

## 3. Ngân hàng và trình soạn đề

- Modal chi tiết: metadata bài/mức độ, câu hỏi, từng phương án thành vùng rõ, đáp án có icon+nhãn và giải thích riêng; bỏ ghi chú kỹ thuật dư, không trộn đáp án đúng vào một dòng chữ khó thấy.
- Bảng: chip mức độ có chữ, filter khối/chủ đề/bài/mức độ/trạng thái và tìm kiếm, phân trang; môn cố định theo phân công hoặc chỉ chọn giữa môn được giao. Không tự thêm taxonomy Bloom chưa chốt.
- Chọn ngân hàng: lọc tương tự, xem nhanh, giữ lựa chọn qua filter/page, số đã chọn và vùng xem các câu đã chọn, câu có trong đề có trạng thái chống thêm trùng; thanh hành động cố định. Các filter chỉ lộ khi hữu ích, không mở tất cả làm nặng UI.
- Đề xuất soạn **một câu tại một thời điểm**: header lưu/xem trước cố định, lưới số câu có trạng thái thiếu/đủ nội dung, trước/sau, sắp xếp/xóa. Preview toàn đề là chế độ đọc cuộn dài riêng, quay về đúng câu đang sửa. Không dùng editor cuộn vô tận làm đường duy nhất.
- Đáp án dùng textarea tự xuống dòng; mặc định xếp dọc, đủ rộng mới2cột; không input một dòng gây cuộn ngang hoặc cắt chữ. Nội dung dài cuộn trong vùng cần thiết, CTA vẫn truy cập được; mobile một cột. Bộ đề vẫn cùng trình soạn, tách giao ôn tập và mở phòng kiểm tra.

## 4. Ôn luyện: phản hồi và động lực, không đánh giá chính thức

Xác nhận người dùng: AI assistant có mặt, dữ liệu ôn luyện không dùng đánh giá học sinh chính thức. Vẫn ghi hoạt động và kết quả để phản hồi, công nhận nỗ lực và giúp giáo viên tổ chức bài ôn; không đưa vào mastery/cảnh báo yếu/điểm sổ liên lạc tự động.

Đề xuất học sinh thấy bài đã ôn, lượt hoàn tất, thay đổi kết quả của chính mình; ghi nhận cụ thể như “Em đã hoàn thành3bài ôn tuần này”. Không bảng xếp hạng số lượt hay gắn nỗ lực chỉ theo thời gian online. Thử nhiều không đồng nghĩa hiểu tốt.

Giáo viên sở hữu bài, xem lớp được giao: số được giao/đã tham gia/hoàn tất, lượt bắt đầu và lượt nộp riêng, học sinh chưa tham gia, kết quả trung bình, thời gian làm, câu sai nhiều, lọc lớp/ngày/lần đầu/lần gần nhất. Phải nói rõ trung bình theo lượt hay theo học sinh để một em làm nhiều không bóp méo. Đề xuất mặc định lượt hoàn tất gần nhất mỗi học sinh; lựa chọn cuối chưa chốt. Thời gian là thời gian đo được với giới hạn nghỉ/để tab mở, không khẳng định thời gian học tập thực. Bài đã thấy đáp án không so ngang với kiểm tra chính thức.

## 5. Kiểm tra chính thức và vòng lặp cải thiện

Theo flow hiện có: mã→phòng chờ→giáo viên bắt đầu→lưu/nộp→chấm→phân tích→giáo viên công bố. Dashboard số học sinh/trạng thái nộp, phân bố điểm, câu sai nhiều, kết quả theo đơn vị kiến thức, bằng chứng sự kiện đáng chú ý. Điểm/thống kê tính bằng software/SQL, không để LLM tự tính hay bịa.

Kết quả chính thức làm bằng chứng hồ sơ kiến thức, phát hiện phần cần hỗ trợ; AI giải thích/dự thảo lộ trình dựa số liệu và nguồn RAG liên quan. Giáo viên duyệt/giao→học sinh học lại→đánh giá lại→so tiến bộ. Cảnh báo có lý do và bằng chứng, chỉ đúng người được phép; trước công bố không rò điểm sang gia đình. Ngưỡng cảnh báo, thời điểm/kênh gửi và cách công bố lộ trình cần chốt, không tự thêm SMS/push. Sự kiện blur không kết luận gian lận; lượt ôn không tự gộp thành mastery chính thức.

## 6. Workspace nhận xét riêng

Theo yêu cầu: group/chọn lớp→danh sách/card học sinh→chọn em mở vùng chi tiết cùng workspace: điểm chính thức/kiến thức cần hỗ trợ/lộ trình/hoạt động ôn (phân biệt nguồn), nhận xét trước, AI gợi ý và ô soạn. Có trước/sau/tìm kiếm và trạng thái đã nhận xét/chưa nhận xét, giữ vị trí/filter khi đổi em; không phải mở nhiều tab/back liên tục. Mobile chuyển danh sách/chi tiết và có lối quay về rõ.

AI chỉ gợi ý dựa bằng chứng, giáo viên sửa và xác nhận lưu/công bố; không tự gửi hàng loạt. Đề xuất lưu nháp, cảnh báo nội dung chưa lưu khi đổi học sinh. Nhận xét có tác giả/thời điểm/phạm vi và người được xem; quyền chủ nhiệm nhiều môn còn mở, không tự cấp vì có workspace mới.

## Lát cắt demo ưu tiên đề xuất

Duyệt/xuất bản một phạm vi SGK→một bài với vài chặng+quiz→một bộ ôn→một phòng kiểm tra thật→dashboard kiến thức→AI đề xuất, giáo viên duyệt lộ trình→học lại→đánh giá lại→gia đình thấy tiến bộ/nhận xét. Dựng FE review trước nối BE. Không để import toàn sách/OCR phức tạp/tất cả dashboard hay vòng đời nhiều năm chặn lát cắt này. Chưa coi mock hiện tại hoàn thành mainflow thật.
