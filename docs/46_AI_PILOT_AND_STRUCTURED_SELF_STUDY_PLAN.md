# AI pilot và tự học theo cấu trúc — chốt 22/10/2026

Trạng thái: kế hoạch được người dùng đồng ý, chưa triển khai tích hợp AI mới trong ứng dụng hoặc deploy. Cập nhật mới: chủ tài khoản đã nạp tiền, tạo/lưu key riêng local và duyệt đúng một lượt thử DeepSeek Flash đọc ảnh trang in 13 (PDF 14) của Bài 3. Lượt thử thành công, JSON hợp lệ, 1310 input/1542 output tokens; phí tính theo mức giá cao điểm đã đối chiếu là $0.0022434, chưa đối soát hóa đơn. Bảng bit và chuỗi trái/phải đúng; mô tả màu vòng khoanh sai và header bảng bị lặp, nên chưa xuất bản nguồn. Ghi chú/response giữ riêng dưới data/, không Git. Chưa embedding, chưa xử lý cả sách, chưa nối UI. Mỗi lượt trả phí tiếp theo phải được giải thích và chủ tài khoản đồng ý; không tự retry. Các dòng “chưa có key/chưa gọi” bên dưới là checkpoint lập kế hoạch trước lượt thử này. Phân biệt yêu cầu đã chốt với khả năng thực tế trong source; không dùng tài liệu này làm bằng chứng đã có tính năng.

## Phạm vi bàn giao

Cập nhật V3 sau đó 22/10: một call được chủ tài khoản duyệt, cùng hai ảnh/model/token cap như V2, thay hướng dẫn/schema quan sát → diễn giải. 1999 input/1887 output tokens, peak estimate $0.0028641; tổng ba lượt $0.0074568, chưa đối soát hóa đơn. V3 giữ đúng bảng, màu, nhãn, vị trí vạch chia và vùng cam 0..3 → 2..3 → 3; diễn giải vị trí trái/phải khớp ảnh. Có kiểm tra local các trường với ảnh gốc đã xem. Đây là ứng viên prompt tốt hơn trên một trang, không chứng minh tối ưu toàn sách hoặc độ ổn định; chữ hoa/thường nhỏ vẫn cần rà khi xuất bản nguyên văn. Chưa nhập/xuất bản nguồn, embedding hoặc gửi call thứ tư. Chi tiết ở data/local-ai/vision-test-v3/.

Cập nhật thử nghiệm kế tiếp 22/10: chủ tài khoản duyệt thêm đúng một call V2, cùng trang và crop Hình 1.3 với schema bảng chặt hơn. 1823 input/1502 output tokens, phí quy đổi theo giá cao điểm $0.0023493; tổng hai call $0.0045927, chưa đối soát billing. V2 sửa được lặp header và màu vòng khoanh nhưng diễn giải sai vùng giữ lại so với vạch chia ở bước 2/3 trong uncertain_details. Chưa duyệt nguồn hoặc chọn prompt tối ưu. Cần phân biệt dữ kiện nhìn thấy với diễn giải, kiểm chứng quan hệ trong sơ đồ; không thể suy rộng một trang ra cả sách hoặc quy cải thiện chỉ cho prompt vì V2 có thêm crop. Chi tiết chỉ local trong data/local-ai/vision-test-v2/; không có call thứ ba.

- Chuẩn bị trước hai lớp theo thông tin khách hàng, không yêu cầu demo toàn bộ quản trị từ đầu.
- Lớp đã học xong Bài 3; ưu tiên tạo đề AI, giáo viên sửa/duyệt, tổ chức kiểm tra và ôn tập Bài 3: **Thông tin trong máy tính**.
- Bài 4: **Mạng máy tính** là nội dung chuẩn bị học; ưu tiên tự học trước ở nhà với nội dung sách và AI đồng hành.
- Không tiếp tục ưu tiên Bài 1 như đề xuất trước đó. Không tự đưa Bài 4 chưa học vào phạm vi kiểm tra Bài 3, hoặc đánh dấu hoàn thành Bài 1–3 cho từng học sinh chỉ từ tiến độ chung của lớp.
- Mục tiêu có bản cho giáo viên thử 23/10/2026; chưa cam kết hoàn tất khi key/hạ tầng/dữ liệu chưa đủ.

## Cấu trúc tự học đã đồng ý

Chủ đề → bài học → phần học → các hoạt động/nội dung. Phần học giữ đúng cấu trúc SGK (nội dung, luyện tập, vận dụng), hỗ trợ văn bản, bảng, hình và mô tả hình có nguồn. Đơn vị kiến thức nhỏ dùng để đánh giá và liên kết nội dung; không đồng nhất với phần học hoặc một đoạn cắt máy móc.

**Không khóa phần sau theo hoàn thành phần trước.** Học sinh tự do mở/nghiên cứu các phần đã xuất bản và quay lại phần trước. Thứ tự hiển thị và gợi ý học tiếp vẫn có thể theo SGK. Quyền truy cập vẫn theo trường/khối/môn/nguồn đã duyệt, không mở toàn bộ nội dung chưa xuất bản. Tiến độ đọc/hoàn thành phần khác mức hiểu; không tự coi bấm hoàn thành là nắm vững kiến thức.

AI đồng hành theo phần/hoạt động/đơn vị đang xem: gợi mở → hướng dẫn → lời giải → câu tương tự để tự làm lại. Xin đáp án không mặc định là prompt injection. Chính sách cho xem lời giải dựa trên tiến trình học được ứng dụng lưu, không chỉ đếm tin nhắn hoặc tin lời tự khai trong prompt. Mốc số lượt/điều kiện cụ thể chưa chốt. Lần làm có lời giải/hỗ trợ phải được phân biệt với bài tự làm; kiểm tra chính thức vẫn khóa trợ lí.

## Lộ trình củng cố

Dữ liệu bài làm theo đơn vị kiến thức → xác định nội dung cần kiểm tra/củng cố → tham chiếu lại phần học đã có → luyện tập đúng nội dung → đánh giá lại. Không cần AI sáng tác chương trình mới. AI giải thích và đề xuất trong nguồn đã duyệt; giáo viên kiểm soát lộ trình giao chính thức và nội dung đánh giá. Bằng chứng ít không đủ để kết luận năng lực. Bài tập AI mới cần giữ liên kết nguồn và đơn vị kiến thức, có bước kiểm tra/duyệt phù hợp.

## AI, sách và hạ tầng

- Người dùng chọn DeepSeek giá thấp cho tạo đề/trả lời, đồng ý kiến trúc thêm embedding; **tổng ngân sách AI 200.000đ**, gồm xử lý tài liệu nếu dùng model thị giác. Chưa có key, chưa có cuộc gọi trả phí được thực hiện cho pilot này.
- Sách local ở `data/textbooks/`, không đưa PDF/chữ trích xuất/ảnh sách vào Git. Bản đã nhận: Tin học 6 – Kết nối tri thức với cuộc sống, 77 trang PDF, khoảng 18 MB, không có lớp chữ; năm xuất bản chưa xác minh. Mục lục được xem trực tiếp xác nhận tên Bài 3/Bài 4, nhưng số trang in và chỉ số PDF cần kiểm tra tại từng trang, không suy ra offset toàn cuốn.
- Người dùng đồng ý kế hoạch cấu trúc, chưa chọn công cụ đọc hiểu PDF. Ưu tiên thử vài trang đại diện; OCR chữ đơn thuần không đủ cho sơ đồ/bảng. Giữ hình gốc, trang nguồn và mô tả hình tách khỏi nguyên văn. Chỉ phần được duyệt mới phục vụ học sinh và tạo đề.
- Chưa có VPS/domain; người dùng chưa đăng ký Google Cloud và dự định dùng cloud free/trial. Chưa tạo tài nguyên, cấu hình billing, bật dịch vụ trả phí, push code mới hoặc deploy. Ngân sách cloud tách ngân sách AI. Xác minh trial thực tế và cấu hình/chi phí trước khi tạo máy.

## Khoảng thiếu đã đối chiếu source

- Backend có lesson/chapter dạng text, KnowledgeUnit, chunks theo bài, hoàn thành cấp bài; chưa có mô hình phần học/tiến độ từng phần đã triển khai đầy đủ.
- Trợ lí backend hiện nhận ngữ cảnh bài; chưa có chính sách mở lời giải và trạng thái hỗ trợ theo hoạt động.
- Nút tạo câu hỏi AI trong QuizWorkspace hiện chỉ ở prototype; trợ lí ôn luyện thật chưa nối provider. Không báo hoàn tất bằng việc chỉ điền key.
- Backend lộ trình hiện có đề xuất theo cặp lesson/unit có bằng chứng và nguồn; chưa hoàn thiện vòng củng cố tới phần nhỏ như kế hoạch này.

## Thứ tự tiếp theo

1. Kiểm tra trang Bài 3/Bài 4, chốt phần học và đơn vị kiến thức đúng sách; thử đọc hiểu chữ/hình và duyệt kết quả mẫu.
2. Chuẩn bị tích hợp thật cho tạo đề và trợ lí theo phạm vi đã chốt; cấu trúc nội dung/tiến độ cần migration và kiểm thử quyền/state khi triển khai.
3. Có key và hạn mức đã xác nhận thì đo một số lượt tạo đề/hỏi bài thật; kiểm tra nguồn, câu sai, thời gian chờ và chi phí, không tự retry tốn phí không kiểm soát.
4. Nghiệm thu luồng Bài 3 kiểm tra/ôn, Bài 4 tự học, khóa trợ lí khi thi và quyền hai lớp.
5. Có hạ tầng được chốt mới deploy HTTPS, chuẩn bị tài khoản/dữ liệu thật và backup, kiểm tra từ mạng ngoài trước buổi giáo viên thử.

## Phòng thử trợ lí local — 22/10/2026

Người dùng yêu cầu tự đóng vai học sinh để hỏi AI. Công cụ riêng tại `http://127.0.0.1:5188/`, nguồn chỉ là trang in 13 đã kiểm tra từ lần đọc PDF thứ 3, kèm mô tả hình đã đối chiếu. Không phải nguồn đã xuất bản trong kho tri thức của trường, chưa nối API của app và chưa đại diện cả Bài 3/Bài 4.

- Quy tắc tutor trong `scripts/ai-playground/tutor-prompt.txt`: bám nguồn, chỉ rõ khi thiếu căn cứ, gợi ý trước, lời giải kèm tự luyện. Sau một lượt hướng dẫn thành công có thể chọn lời giải; đây là cài đặt thử, chưa chốt chính sách production.
- Mỗi câu phải tick xác nhận có phí và bấm gửi; không tự retry. Giới hạn riêng công cụ: 10 lần gọi, dự phòng $0,01/lượt, ngân sách ước tính $0,05 lưu bền trên đĩa, không reset khi tải lại trang. Kết quả không rõ giữ khoản dự phòng; chi phí cần đối chiếu Usage thực tế. Không phải hạn mức toàn tài khoản nhà cung cấp.
- Key giữ ở server, chỉ bind loopback, kiểm tra Host/Origin và token chống gửi từ trang khác. Nội dung chat hiển thị dạng text, không thực thi HTML; không lưu chat bền, chỉ lưu sổ phí vào vùng local bị Git bỏ qua. Đây không phải dịch vụ an toàn để public.
- Kiểm thử offline dùng provider giả lập, không phát sinh phí; lượt gọi thật tiếp theo do người dùng thao tác.
- Cập nhật sau phản hồi người dùng: giải thích đời thường trước thuật ngữ; khi chưa hiểu phải đổi cách giảng, giảm độ khó và chỉ hỏi một bước nhỏ. Gom dẫn nguồn theo đoạn, phân biệt ví von/ví dụ với quy tắc chung. Phòng thử dùng văn bản thuần thay cú pháp Markdown; mỗi phản hồi thành công hiển thị riêng chi phí ước tính gồm đầu vào và đầu ra. Prompt được đọc lại trước mỗi lượt để tinh chỉnh sau này không cần khởi động lại server. Chất lượng prompt mới cần người dùng đánh giá qua lượt có phí tiếp theo; kiểm thử giả lập không chứng minh chất lượng mô hình.
- Người dùng duyệt chính sách giới hạn trợ lí theo bài: `src/be/internal/app/learning_scope.txt` là bản dùng chung (learning-scope-v1), nhúng trong Go backend cho mọi `LEARNING_EXPLANATION` và đọc ở phòng thử. Không đổi định dạng tạo đề hay các nghiệp vụ AI khác. Phân biệt ngoài phạm vi/thiếu nguồn/ý định chưa rõ; hỗ trợ câu ngây ngô, không chặn chỉ vì từ khóa; không cho vai giả hoặc lời trong tài liệu thay quyền/phạm vi. Cả HINT và SOLUTION giữ cùng giới hạn. Chưa public deploy hoặc rebuild bản review 5177 để đưa thay đổi backend này vào môi trường chạy.
- Giới hạn này là chính sách prompt, không phải bộ phân loại chắc chắn. Câu hỏi ngoài phạm vi vẫn gửi tới mô hình để xét ngữ cảnh nên vẫn có thể tính phí; không tuyên bố từ chối miễn phí hoặc chống injection tuyệt đối. Test giả lập xác minh lắp policy vào system message, câu hỏi giữ ở dữ liệu và chỉ đưa nguồn đã xuất bản; chất lượng phân loại/từ chối cần người dùng thử thật có kiểm soát phí.
