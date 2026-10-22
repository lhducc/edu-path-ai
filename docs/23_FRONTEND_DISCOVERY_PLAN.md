# Kế hoạch khám phá UI và nghiệp vụ — 17/10/2026

## Trạng thái

**Hiện trạng mới:** người dùng đã cho triển khai đợt1; phần FE đã thực hiện và tinh chỉnh theo feedback tiếp theo, xem [27_STAGE_ONE_FRONTEND.md](27_STAGE_ONE_FRONTEND.md) cho phạm vi,41tests/build, browserQA và phần còn thiếu. Các câu chờ yêu cầu code phía dưới là lịch sử, không phủ định việc đợt1 đã triển khai. Đợt2 chưa được triển khai.

**Đã chốt hướng sau brainstorm:** người dùng đồng ý các thay đổi đã trao đổi trong docs23/25/26; chờ yêu cầu code tiếp theo, không tự chạy khi hạn mức reset. Riêng RAG vẫn đang giải thích/chọn trải nghiệm và cách xử lý, chưa khóa phương án duyệt chunk/pipeline mới; các tham số/quyền/công thức được ghi còn mở vẫn giữ mở.

**Mainflow brainstorm mới:** [26_MAINFLOW_DISCOVERY.md](26_MAINFLOW_DISCOVERY.md) ghi7nhóm: review PDF/chunk và chống sai nguồn; bài tự học độc lập, chặng nhỏ/mini quiz; ngân hàng có filter/chip; soạn một câu+điều hướng+preview; ôn luyện có thống kê/động lực nhưng không dùng đánh giá chính thức; kiểm tra→phân tích→lộ trình; workspace nhận xét theo lớp. Chỉ plan, phương án chi tiết còn review. Khối/lớp cấu hình tổng quát cho trường, THCS/Tin6 chỉ phạm vi demo.

**Brainstorm quản trị trường mới nhất:** xem [25_SCHOOL_SETUP_DISCOVERY.md](25_SCHOOL_SETUP_DISCOVERY.md): phân trang học sinh, khóa riêng, hồ sơ trước xếp lớp, mã/username tự sinh, onboarding khóa mới, mẫu lớp theo năm và đề xuất danh sách lên lớp có Admin duyệt, tài khoản gia đình tách nhân sự, liên kết phụ huynh và chương trình đủ môn theo khối. Chỉ plan, chưa code. Các chênh lệch với docs19/20 và điểm còn mở đã ghi riêng.

### Feedback mới — 19/10/2026: chỉ lên kế hoạch, chưa sửa code

Người dùng yêu cầu brainstorm khi hạn mức thấp. Bản doc24 là hiện trạng; yêu cầu dưới đây dành cho đợt chỉnh tiếp theo và được ưu tiên nếu mâu thuẫn với ghi chú lịch sử.

**Sổ điểm và nội dung UI**

- Chốt bố cục hiển thị **Môn học | ĐGTX | GK | CK | TBM**, tương ứng Đánh giá thường xuyên / Giữa kỳ / Cuối kỳ / Trung bình môn. ĐGTX có thể nhiều đầu điểm. Thay nhóm miệng/15 phút/1 tiết trong bản phác thảo. Điểm thang10 hiển thị7, 8, 9.5, không7/10. Số câu đúng2/2 là số câu, vẫn giữ ý nghĩa riêng.
- Giữ bộ lọc lớp/năm học/học kỳ, dữ liệu chưa công bố để trống thay vì0. Bỏ hai ghi chú “Ô trống là chưa có kết quả công bố, không phải điểm0. Chưa tính điểm trung bình hoặc xếp loại.” và “Mẫu bố cục · Nhóm điểm chưa chốt” khỏi nội dung sổ điểm.
- UI demo dùng ngôn ngữ sản phẩm thực tế. Rà tất cả role, trang, modal, toast, bảng và trạng thái trống để loại các ghi chú thiết kế/technical/chưa chốt dư thừa. Chuyển ghi chú triển khai về tài liệu/công cụ xem thiết kế gọn. Không chỉ sửa hai câu ở sổ điểm.
- Không đổi dữ liệu thiếu thành dữ liệu giả hoặc báo AI/parser/lưu dữ liệu thật thành công khi chưa thực hiện. Thông tin có ảnh hưởng đến quyết định đặt tại đúng điểm sử dụng hoặc ẩn hành động chưa khả dụng, không rải disclaimer trên mọi trang.
- Xác nhận này chốt **nhãn và cách trình bày**, chưa chốt công thức TBM, trọng số, làm tròn, số đầu điểm, môn nhận xét/xếp loại. Trước tính điểm chính thức phải đối chiếu quy định hiện hành và cấu hình trường; không suy công thức từ ảnh. Chưa đổi schema/API.

**Kết quả ôn luyện — ảnh2**

- Feedback bổ sung: cần phản hồi/hiệu ứng thị giác giúp học sinh hiểu nhanh kết quả, đồng thời căn lại layout để giảm cảm giác trống. Đề xuất vùng tổng kết có số câu đúng nổi bật và thanh tỷ lệ đúng/sai kèm nhãn; từng câu có icon+chữ trạng thái, lựa chọn được đánh dấu rõ, giải thích tách thành vùng dễ đọc. Không chỉ dùng màu để phân biệt. Chuyển động nhẹ khi hiện kết quả/thanh tiến độ, tôn trọng tùy chọn giảm chuyển động; không animation kéo dài hoặc confetti che nội dung. Chi tiết hiệu ứng là đề xuất để review, chưa chốt triển khai cụ thể.
- Cân vùng tổng kết, danh sách câu và hành động theo grid/khoảng cách thống nhất. Bài ngắn dùng chiều rộng hợp lý, căn giữa và giảm khoảng đệm dư; desktop đủ rộng có thể bố trí tóm tắt cạnh phần xem lại khi nội dung phù hợp. Mobile xếp một cột. Giảm khoảng trống bằng tổ chức nội dung, không kéo giãn chữ/card hoặc thêm trang trí vô nghĩa để lấp đầy màn hình.

- Vấn đề: chữ và đáp án dàn dọc, phân cấp yếu; nội dung lệch trái và vùng phải trống lớn. Sửa cấu trúc thông tin và chiều rộng vùng kết quả, không chỉ kéo giãn card.
- Đề xuất: tóm tắt gọn số câu đúng và hành động; từng câu có trạng thái bằng chữ+icon, câu hỏi, lựa chọn của em, đáp án đúng khi cần và giải thích phân cấp rõ. Tránh lặp đáp án đúng hai lần khi học sinh đã chọn đúng.
- Bài ngắn căn khối kết quả vào giữa với độ rộng dễ đọc; chỉ thêm cột phụ tóm tắt/điều hướng khi hữu ích, không tạo card lấp khoảng trống. Mobile một cột; giữ lề, heading, CTA nhất quán. Bài dài cuộn tự nhiên, không thu nhỏ chữ để ép vào một màn.

**Tổ trưởng chuyên môn — xác nhận nghiệp vụ mới**

- Tài khoản tổ trưởng **độc lập tài khoản giáo viên bộ môn/chủ nhiệm**, dù cùng một người. Ví dụ8môn→8tài khoản là ví dụ tổ chức, không giới hạn cố định8 hoặc một tài khoản mỗi môn. Mỗi tài khoản phải gắn người phụ trách để audit, không biến thành tài khoản dùng chung vô danh.
- Trường có thể cấp tổ trưởng một môn toàn khối6–9 hoặc một/số khối theo phân công. Vào thẳng kho môn được cấp, tên môn rõ và không chọn ngoài quyền; bên trong chia/lọc theo khối, rồi nguồn/phiên bản/trạng thái. Không gắn quyền Head với lớp học.
- Rà luồng tạo tài khoản, danh sách tài khoản và phân công: làm rõ tài khoản tổ trưởng, môn, toàn khối hay khối cụ thể. Không tiếp tục flow gắn Head vào chính tài khoản giáo viên trái với quyết định mới. Tách feature chi tiết sẽ bàn tiếp, chưa tự chốt thêm menu hoặc quy trình chuyển đổi.
- Chênh lệch đã thấy: `School.tsx` hiện cho chọn tài khoản có sẵn để cấp role TEACHER/SUBJECT_HEAD; Head mới chọn môn, chưa chọn khối. Doc20 trước đây mô tả Head phạm vi môn toàn trường. Quyết định mới thay phần đó bằng **môn × phạm vi khối được cấp**, tài khoản tách giáo viên.
- Khi triển khai phải rà BE, quyền truy cập, RAG filters, migration và test ranh giới khối; bộ lọc FE không đủ. Cách xử lý tài khoản nhiều role hiện hữu cần review trước thay đổi phá vỡ tương thích. Đợt này không tự chuyển/cấp tài khoản hoặc mở rộng quyền.

**Sidebar — ảnh3 chỉ là tham khảo**

- Tham khảo nhịp khoảng cách, icon/chữ, mục đang chọn và khu vực tài khoản cuối. Giữ nhận diện EduPath, menu theo role, grouping và mô tả ngắn từng nhóm; không sao chép nguyên mẫu hoặc xóa grouping hiện có.
- Gom theo công việc từng role, phân bổ chiều cao hợp lý nhưng không kéo giãn quá mức, thêm chức năng giả hoặc trang trí để lấp chỗ trống. Logo đầu và tài khoản cuối ổn định; menu cuộn khi thiếu chiều cao. Kiểm tra thu gọn và mobile.

**Thứ tự dự kiến khi được yêu cầu triển khai:** sổ điểm + kiểm kê copy toàn hệ thống → kết quả ôn luyện → sidebar → review riêng tài khoản/phạm vi Head và kho môn→khối trước nối BE. Chưa triển khai phần tách feature còn hẹn thảo luận; không tự khởi chạy khi hạn mức reset.

**19/10/2026:** người dùng đã yêu cầu bắt đầu code. Bản frontend tương tác, kết quả kiểm chứng và giới hạn tại `24_INTERACTIVE_FRONTEND.md`. Các ghi chú “chưa triển khai/chờ prompt” bên dưới là lịch sử brainstorm, không phải lệnh tạm dừng hiện hành. Quyết định chưa chốt vẫn giữ mở.

### Ưu tiên phục vụ đi thi — cập nhật sau brainstorm

**Hiệu chỉnh mới nhất của người dùng:** “Nền trước mainflow” chỉ là các bước setup thực sự cần để chuẩn bị và chạy mainflow đúng nghiệp vụ. Không phải hoàn thiện mọi CRUD hoặc mọi luồng LMS dài hạn trước khi làm mainflow. Phần liệt kê nền rộng ở dưới là diễn giải cũ, được thu hẹp bởi mục này.

Thứ tự hiện hành:

1. Setup tiên quyết: trường/năm học đang hoạt động, lớp và chương trình môn của lớp, tài khoản/nhập học/phân công đúng đối tượng (liên kết phụ huynh nếu có trong kịch bản), cấu hình và phê duyệt nguồn SGK để mainflow có kiến thức hợp lệ. Chỉ hoàn thiện các thao tác cần cho kịch bản, không tự thêm mọi quy trình vòng đời.
2. Mainflow thật: tự học → chuẩn bị/phát hành bài đánh giá cần cho demo → thực hiện/chấm/phân tích → giáo viên duyệt/giao lộ trình → học cùng AI → đánh giá lại/theo dõi tiến bộ. Việc soạn bài kiểm tra để chạy demo thuộc mainflow, không phải điều kiện phải hoàn thiện toàn bộ module ngân hàng trước setup.
3. Luồng phụ vận hành dài hạn khai thác sau. Ví dụ người dùng nêu rõ: tạo bộ đề một lần dùng qua nhiều năm không phải setup và có thể hoãn. Kết thúc năm/chuyển năm và các vòng đời khác đã brainstorm vẫn giữ yêu cầu, không mặc định là điều kiện chặn demo nếu kịch bản không cần.

Các quyết định dài hạn vẫn được lưu để thiết kế không tự mâu thuẫn; việc ghi nhận không đồng nghĩa phải triển khai ngay. Không tự coi danh sách hoãn ngoài ví dụ người dùng nêu là phạm vi đã chốt: khi lên backlog, đối chiếu từng việc với nhu cầu kịch bản đi thi.

Người dùng xác định: trước mainflow phải làm tốt phần nền, đúng nghiệp vụ và CRUD mượt để thể hiện khả năng phát triển lâu dài. Sau đó hoàn thành mainflow xuyên suốt trước, tối ưu kỹ thuật sâu sau; tạm hoãn brainstorm deep technical. Đây là thứ tự ưu tiên, không phải lệnh triển khai ngay hoặc yêu cầu mở rộng toàn bộ LMS trước mainflow.

- Diễn giải nền rộng trước hiệu chỉnh: tài khoản/phân công, năm học/lớp/enrollment và liên kết gia đình, phạm vi môn/khối, soạn bộ đề/ngân hàng/giao lớp. Phạm vi triển khai phải theo thứ tự hiện hành phía trên; không bắt hoàn thiện toàn bộ danh sách này trước mainflow.
- Mainflow giữ vòng giá trị dự án: nguồn SGK được duyệt → tự học/đánh giá → phân tích phần cần cải thiện → giáo viên duyệt/giao lộ trình → học cùng AI → đánh giá lại → theo dõi tiến bộ. Chỉ cấu hình/nội dung demo khối 6 Tin học; nền không hard-code phạm vi đó.
- Chốt và review prototype/luồng nền trước, rồi nối BE cho lát cắt cần thiết để chạy mainflow thật. Mock chỉ phục vụ review UI, không coi là hoàn thành mainflow hoặc khả năng AI thật.
- Có thể hoãn tối ưu tải lớn, tự động hóa nâng cao và các edge case chưa cần cho kịch bản đi thi; không hoãn kiểm tra quyền server, bảo vệ dữ liệu, trần chi phí, nguồn AI được duyệt và quyền quyết định của giáo viên. Không bịa quyết định còn mở để hoàn thiện CRUD.
- Mốc hoàn thành phần nền: người dùng thực hiện được kịch bản setup → giáo viên có đúng lớp/môn → chuẩn bị bộ đề → giao đúng đối tượng, thao tác rõ ràng và không mắc lỗi chặn. Sau đó chuyển sang mainflow, tránh tiếp tục tinh chỉnh mỹ thuật hoặc mở rộng nền vô hạn.

Chưa có ngày thi/deadline cụ thể được cung cấp; không tự lập cam kết ngày hoàn thành. Vẫn chờ prompt triển khai, hiện chỉ lưu kế hoạch và trao đổi nghiệp vụ.

Người dùng đã yêu cầu cập nhật các thông tin này vào dự án và tiếp tục brainstorm sau đó. Việc lưu tài liệu không đồng nghĩa phê duyệt mọi đề xuất hoặc yêu cầu triển khai ngay. Tài liệu này là đầu mối feedback mới; docs/README và checkpoint đã dẫn tới đây.

Người dùng yêu cầu chỉ feedback/brainstorm/lên plan để tiết kiệm hạn mức; chỉ triển khai sau prompt mới. Chưa sửa source, chưa tắt/ngắt BE đang chạy, chưa tạo asset hoặc gọi AI. Tài liệu này ghi yêu cầu và đề xuất, không coi các đề xuất là quyết định nghiệp vụ đã duyệt.

Định hướng: hệ thống THCS hoàn chỉnh; Tin học khối 6 là cấu hình demo. Ưu tiên FE tương tác bằng dữ liệu mẫu độc lập BE trước, sau đó mới điều chỉnh hợp đồng API theo nghiệp vụ đã chốt. Không xóa service/domain/migration hiện có hoặc nới xác thực để xem UI.

## Feedback đã nhận

- Login: bỏ badge khẩu hiệu và dòng bảo vệ tài khoản; chỉnh layout, nền asset lệch màu, khoảng trống, câu chữ. Người dùng đang cân nhắc chọn role lúc đăng nhập.
- Shell: bỏ icon trường bên cạnh tên THCS, giữ nhận diện trường và vai trò. Nền trang học tập còn phẳng; giữ card tiếp tục lộ trình làm trọng tâm, thêm chiều sâu có kiểm soát.
- Môn học của em: giữ UI, chưa khai thác sâu trong demo.
- Ôn luyện: giáo viên tạo và phát hành bộ quiz; học sinh xem danh sách bộ quiz, vào làm, có AI hỗ trợ theo ngữ cảnh như lộ trình. Ảnh LMS chỉ giải thích mô hình, không sao chép UI.
- Kiểm tra: giữ luồng mã phòng, căn viewport gọn. Mã phòng có thể bị chia sẻ; không chứng minh hiện diện tại lớp hoặc bảo đảm chống gian lận.
- Sổ liên lạc: dựng nháp bảng điểm toàn môn/năm/học kỳ theo hình dung vnEdu, dữ liệu demo vẫn chủ yếu Tin học. Mẫu cột miệng/15 phút/1 tiết/học kỳ là tham khảo, chưa coi là chuẩn học vụ hiện hành.
- Giáo viên: phân biệt chủ nhiệm và giảng dạy bộ môn, học sinh nằm trong lớp; overview cần mock tình huống dễ hiểu. Kho học tập dùng ngôn ngữ giáo viên và mục đích rõ ràng. Soạn câu hỏi/đề thống nhất; Word/Excel là trải nghiệm nhập tài liệu, không bắt người dùng hiểu JSON.

## Đề xuất để thảo luận

Các điểm được xác nhận sau đó xem mục cập nhật cuối tài liệu; không tiếp tục coi cơ chế Admin đóng năm/chuyển lớp có duyệt là chưa chốt.

1. Login chỉ username/password; role được xác định sau xác thực. Người có nhiều phân công có thể đổi không gian sau login. Đây là đề xuất UX; không cấp quyền theo dropdown. Copy nháp: “Dạy học hiệu quả. Theo sát từng bước tiến.” / “Quản lý lớp học, tổ chức kiểm tra và hỗ trợ học sinh trên một nền tảng.” Form dùng “Đăng nhập” thay CTA hành trình. Artwork robot gốc với nền trong suốt/đồng nhất; mobile ưu tiên form. Trang trí nhẹ quanh minh họa, không rải nền vào bảng/form.
2. Shell thống nhất ba lớp: nền trung tính, vùng tiêu đề có điểm nhấn nhẹ, nội dung trắng. Không lấp mọi khoảng trống bằng artwork. Trang vào thi/chờ thi/hoàn tất có bố cục gọn theo viewport; bảng cuộn trong vùng dữ liệu, có phân trang; bài dài/soạn đề cuộn theo nội dung, không ép thu nhỏ chữ hoặc cắt chức năng.
3. Ôn luyện: danh sách quiz theo môn/chủ đề và trạng thái → chi tiết số câu/thời lượng/cách làm → làm quiz với trợ lý gợi ý → kết quả/giải thích → làm lại hoặc nội dung nên ôn. Giáo viên chọn câu ngân hàng/soạn mới/nhập file, xem trước và phát hành cho lớp. Tách practice khỏi điểm chính thức và bài kiểm tra có giám sát.
4. Sổ liên lạc: chọn năm/học kỳ, bảng nhiều môn; hỗ trợ nhiều điểm mỗi nhóm và môn nhận xét, chưa có điểm khác 0. Nhận xét/lời nhắn tách khỏi bảng. Dựng nháp tên nhóm điểm cấu hình, đối chiếu quy định hiện hành và cách trường vận hành trước khi chốt DB/công thức. Không tự thêm xếp hạng, danh hiệu, học lực/hạnh kiểm hoặc tính điểm trung bình từ ảnh cũ.
5. Giáo viên: Tổng quan / Lớp học / Kiểm tra & ôn luyện / Ngân hàng câu hỏi / Học liệu giảng dạy. Lớp học gồm Lớp bộ môn và Lớp chủ nhiệm khi được phân công. Chi tiết lớp bộ môn: học sinh, quiz, kiểm tra, điểm, hỗ trợ. Chủ nhiệm dự kiến tổng quan nhiều môn và phối hợp gia đình nhưng quyền xem/ghi cần chốt riêng, không kế thừa tự động quyền giáo viên bộ môn.
6. Soạn thống nhất nội dung câu hỏi, kiến thức liên quan, đáp án, giải thích; tách cấu hình lúc phát hành thành ôn luyện hoặc kiểm tra. Import Word/Excel có tải mẫu → chọn file → preview → báo câu/dòng lỗi → giáo viên xác nhận. Prototype có thể mô phỏng quy trình, phải nói rõ chưa có parser thật; không hứa xử lý mọi định dạng.

## Thứ tự triển khai khi được yêu cầu

1. Chốt sơ đồ màn hình, phạm vi chủ nhiệm và flow ôn luyện/soạn quiz; dựng wireframe trước chi tiết mỹ thuật.
2. Tạo chế độ prototype độc lập BE chạy FE local. Dữ liệu tổng hợp nhất quán theo ID, lớp, môn, năm, cha mẹ/con; chuyển role chỉ phục vụ thiết kế. Cùng component với UI thật, không hai bản giao diện riêng. Không gọi API hoặc lưu tài khoản thật; có reset dữ liệu mẫu và chỉ báo minh họa gọn.
3. Login/shell/viewport; giữ trọng tâm StudentHome, tinh chỉnh nền và kích thước.
4. Demo xuyên suốt: giáo viên vào lớp → soạn quiz → phát hành → học sinh làm với gợi ý → xem kết quả → giáo viên xem phần cần hỗ trợ. AI trong prototype là câu trả lời kịch bản, không provider thật; practice không tự tạo điểm chính thức hoặc lộ trình đã giao.
5. Mock overview giáo viên/chủ nhiệm, sổ liên lạc Student/Parent và lớp học. Quiz và bài kiểm tra dùng chung trình soạn nhưng có quy tắc phát hành khác nhau.
6. Review màn hình và tình huống với người dùng → chốt nghiệp vụ → ghi chênh lệch API/DB → mới triển khai BE/migration/test quyền. Không sửa migration đã áp dụng.

## Các điểm còn mở

- Quiz: số lượt, có hạn giờ/ngày mở đóng hay không; hiển thị đáp án sau từng câu hay khi nộp; AI gợi ý được đến mức nào; giao cho lớp/nhóm/cá nhân. Không mặc định các chính sách này từ ảnh tham khảo.
- Chủ nhiệm: ai phân công, phạm vi xem nhiều môn, quyền nhận xét/liên lạc và giới hạn sửa điểm. Điểm danh/nề nếp chưa được yêu cầu triển khai, không thêm để lấp dashboard.
- Sổ điểm: tên nhóm, số đầu điểm, môn nhận xét, công thức và phê duyệt theo quy định hiện hành/cấu hình trường. Các quyết định mở tại docs/14 và 19 vẫn giữ nguyên.
- Import: chuẩn Word/Excel hỗ trợ, câu có ảnh/công thức, phạm vi chia sẻ ngân hàng. Mock preview không tương đương parser production.

## Tiêu chí review prototype

### Viewport — người dùng xác nhận, rà soát toàn bộ UI ở đợt triển khai tiếp theo

Người dùng xác nhận mong muốn trang vừa khung hiển thị, không có cuộn dọc thừa như ảnh login: nội dung chỉ vượt chiều cao một chút nhưng vẫn sinh thanh cuộn toàn trang. Sau khi hạn mức phục hồi và có prompt tiếp theo, rà soát toàn bộ UI để chỉnh tiêu chí này; không tự chạy khi hạn mức reset.

- Login/nhập mã/phòng chờ và các tác vụ ngắn: cân theo cả chiều rộng lẫn chiều cao thực tế; nội dung và hành động chính vừa một màn hình ở kích thước desktop thông thường. Màn thấp giảm khoảng cách/ảnh hợp lý, giữ chữ và form dễ dùng.
- Shell/sidebar/header ổn định; bảng/danh sách lớn cuộn trong vùng dữ liệu hoặc phân trang khi phù hợp. Tránh nhiều vùng cuộn lồng nhau không cần thiết.
- Bài học/trình soạn dài cho phép cuộn tự nhiên; mobile, bàn phím mở và phóng to chữ được cuộn khi cần. Không coi “không scroll” là yêu cầu tuyệt đối ở mọi kích thước/nội dung.
- Sửa nguyên nhân layout/overflow; không chỉ giấu thanh cuộn, khóa body hoặc cắt nội dung để đạt hình thức vừa màn hình.
- Checklist rà soát: login, từng trang của từng role, sidebar mở/thu gọn, bộ lọc, bảng, modal, trình soạn, màn thi/chờ/kết quả; kiểm tra desktop chiều cao thấp và mobile. Chú ý CTA cuối trang, thông báo lỗi, nội dung dài và khi bàn phím xuất hiện. Chỉ ghi nhận viewport/kịch bản thực sự đã kiểm tra.

Đợt hiện tại chỉ cập nhật tài liệu, chưa sửa CSS/source hoặc chạy QA lại.

### Căn chỉnh và cân bằng thị giác — feedback bổ sung

### Màu sắc và nhận diện môn học — feedback bổ sung

- Người dùng yêu cầu đồng bộ theme xanh dương/cyan: badge số bài, icon lộ trình, thanh tiến độ và các phần tử trang trí không giữ xanh lá từ theme cũ nếu không có ý nghĩa trạng thái. Rà soát toàn bộ role/component thay vì sửa riêng ảnh StudentHome.
- Màu trạng thái vẫn phân biệt khi có ý nghĩa (thành công/hoàn thành, cảnh báo, lỗi); không đổi tất cả về xanh dương máy móc. Xác định rõ thanh tiến độ chỉ biểu diễn tiến độ hay trạng thái đạt/hoàn thành trước chọn màu; kèm chữ/icon, không dùng màu làm tín hiệu duy nhất.
- Ý tưởng **tùy chọn**, chưa phải yêu cầu bắt buộc: chi tiết trang trí theo môn để tăng nhận diện và giảm cảm giác trống, ví dụ ký hiệu toán, dụng cụ thí nghiệm; Tin học có thể dùng biểu tượng máy tính/dữ liệu. Giữ ngôn ngữ hình ảnh và bảng màu chung, không hard-code theme toàn nền tảng thành Tin học hoặc tự thêm môn vào chương trình demo.
- Đề xuất ưu tiên minh họa tĩnh hoặc chuyển động nhỏ ở vùng tiêu đề/card điểm nhấn; tránh sau chữ, bảng, form hoặc trong lúc thi. Không gây tràn viewport, giảm độ đọc hay phân tán; chuyển động nếu có phải tôn trọng giảm chuyển động và phù hợp mobile. Không lấp mọi khoảng trắng bằng hiệu ứng.
- Lưu vào lượt rà soát UI sau. Hiện chưa sửa màu, sinh asset hay triển khai animation; ý tưởng theo môn không được chặn setup/mainflow đi thi.

### Chi tiết tiêu chí căn chỉnh

Người dùng chỉ ra StudentHome: tiêu đề “Bài học trong chương trình” và “Theo dõi việc học” lệch hàng, mép trên card hai cột không cùng mốc; muốn UI được căn chỉnh kỹ và nhất quán. Cần phân tích bố cục thay vì ép cân theo mô tả.

- Các tiêu đề ngang cấp trong cùng hàng dùng mốc căn nhất quán, vùng heading xử lý cả trường hợp có nút phụ “Xem chương trình”; nút không làm một tiêu đề bị đẩy xuống. Card bên dưới cùng mốc trên khi hợp lý.
- Thống nhất khoảng cách heading–nội dung, gutter, padding, chiều cao hàng thao tác, kích thước icon và căn chữ/icon. Rà soát toàn bộ role, không chỉ StudentHome.
- Cân trọng lượng thị giác hai cột và giảm khoảng trống không có mục đích; không bắt hai cột luôn cùng chiều cao, kéo giãn card/nội dung giả, thêm dữ liệu hoặc cắt chức năng chỉ để cân.
- Tùy nội dung chọn bố cục khác hoặc gộp vùng; khoảng trắng có chủ đích vẫn giữ. Ưu tiên phân cấp/dễ đọc hơn đối xứng máy móc.
- Kiểm tra cả tiêu đề xuống dòng, tên dài, trạng thái rỗng/lỗi và responsive; các hàng khác nhau trên mobile không bị ép chiều cao desktop.

Ghi nhận cho lượt rà soát UI/viewport tiếp theo; chưa được coi là yêu cầu sửa code ngay trong giai đoạn brainstorm.

- Mở và chuyển role không cần tài khoản/backend; mọi dữ liệu và AI giả được nhận diện rõ.
- Thao tác xuyên suốt có thay đổi trạng thái nhất quán, có ví dụ rỗng/lỗi/đã hoàn thành; không chỉ màn hình tĩnh hoặc toast giả thành công.
- Giáo viên phân biệt ngay lớp chủ nhiệm/lớp bộ môn, tìm học sinh từ lớp; Student/Parent xem đúng con/năm/môn trong kịch bản mẫu.
- Desktop 1366×768 và mobile 390×844: trang tác vụ ngắn không cuộn thừa; vùng dữ liệu lớn vẫn truy cập đủ, CTA không bị che.
- Không gọi BE/provider thật, nới auth hay ghi dữ liệu giả vào DB ứng dụng để làm đẹp prototype.

## Cập nhật brainstorm: năm học và soạn đề dùng chung

### Người dùng đã xác nhận

- Xác nhận tiếp theo: đồng ý đề xuất chọn nguồn câu ngay từ đầu với mặc định “Ưu tiên ngân hàng, AI bổ sung”; hai lựa chọn còn lại là “Chỉ lấy từ ngân hàng” và “Tạo mới bằng AI”. Trước sinh AI, hiển thị số câu lấy được/phần thiếu và thông tin chi phí dự kiến khi có, giáo viên xác nhận. Không tự gọi AI âm thầm; phân bố câu vẫn theo phạm vi/mức độ và quyền đã chọn. Điều này thay thế trạng thái chưa duyệt về chiến lược lấy câu ghi bên dưới.
- Đồng ý tách điều khiển kiểm tra: “Ngừng nhận người mới” không thu bài các học sinh đang làm; “Kết thúc và thu bài ngay” có xác nhận, nêu số học sinh còn đang làm, thu theo đáp án đã lưu. Điều này chốt cách hiểu nút đóng còn mở ở ghi chú trước. Không tự công bố điểm/đáp án sau thu bài; giữ quyền công bố của giáo viên. Chi tiết xử lý mất kết nối/đáp án chưa đồng bộ, mở lại và ưu tiên lịch vẫn cần thiết kế; không mặc định có thể mở lại bài đã kết thúc.

- Ngân hàng bộ môn: người dùng đồng ý câu mới ở kho riêng, muốn đóng góp vào ngân hàng chung thì gửi tổ trưởng duyệt. Chi tiết quyền/scope và state machine sẽ thiết kế sau, chưa triển khai.
- Bộ đề là tài sản tái sử dụng lâu dài, không bắt tạo lại theo năm. Có Dùng lại nguyên bộ / Tạo bản sao để chỉnh sửa. Khi cần giáo viên có thể dùng bộ đề cho ôn tập hoặc kiểm tra ngay, không bắt lên lịch trước nhiều ngày. Từng lần dùng/giao vẫn thuộc lớp và năm học cụ thể, giữ phiên bản câu/đáp án cùng lịch sử bài làm; không đổi loại của lần sử dụng đã có bài làm.
- Người dùng yêu cầu có điều khiển thủ công mở ngay/đóng ngay, không phụ thuộc hoàn toàn lịch. Ngữ nghĩa đóng nhận lượt mới khác kết thúc bài đang làm; xử lý học sinh đang làm, ưu tiên lịch so với lệnh thủ công và điều kiện mở lại còn cần chốt. Năm đã kết thúc vẫn readonly, không dùng điều khiển thủ công để vượt khóa năm hoặc phân quyền.
- Người dùng hỏi đề xuất cách lấy ngân hàng/AI; chưa chọn chính sách. Đề xuất: UI chọn nguồn rõ từ đầu, mặc định ưu tiên ngân hàng + AI bổ sung, hiển thị số câu có sẵn/thiếu và ước tính chi phí trước xác nhận. Có lựa chọn chỉ ngân hàng hoặc tạo mới AI; không tự coi đây là quyết định được duyệt.

- Hiệu chỉnh luồng tạo đề: môn học do hệ thống xác định từ phân công giáo viên/ngữ cảnh giảng dạy, hiển thị chỉ đọc, không cho sửa hoặc chọn môn tùy ý trong trình soạn. Khối chỉ được chọn trong phạm vi phân công của môn đó; nếu tạo từ lớp thì có thể lấy khối của lớp làm ngữ cảnh. UI không thay thế kiểm tra quyền phía server. Cách chuyển ngữ cảnh đối với tài khoản có nhiều môn được phân công chưa chốt, không tự giới hạn tài khoản chỉ có một môn.

- Admin chủ động kết thúc năm học. Năm đã kết thúc chỉ xem lại, không thao tác học vụ; tài khoản/mã học sinh và liên kết phụ huynh giữ xuyên suốt cấp THCS. Quyền xem lịch sử cụ thể và quy trình sửa sai/mở lại năm chưa chốt.
- Chuyển năm có bước đề xuất cả lớp (6A1 → 7A1), điều chỉnh ngoại lệ, xem trước và xác nhận; không tự động chuyển học sinh khi đóng năm. Quy tắc ngoại lệ lưu ban/rời trường và trạng thái xác nhận cần phân tích tiếp.
- Một trải nghiệm soạn bộ câu hỏi cho kiểm tra và ôn tập. Kiểm tra phát hành thành phòng có mã join và quy tắc thi; ôn tập được học thoải mái với AI hỗ trợ. Thời điểm chọn loại phát hành, chuyển đổi loại và giới hạn lượt cụ thể chưa chốt.
- Giáo viên tạo mới, đặt tên và soạn bằng: (1) Word theo mẫu chuẩn, hệ thống đọc/map và AI hỗ trợ review; (2) AI sinh từ phạm vi kho tri thức môn, số câu và phân bố mức độ; (3) lập yêu cầu theo từng bài với số câu/mức độ rồi tạo tổng hợp trong cùng UI. Có tạo câu thủ công. Giáo viên review kết quả/đáp án trước sử dụng; AI review không thay phê duyệt của giáo viên.
- Có ngân hàng câu hỏi bộ môn để tái sử dụng, giảm tạo trùng: giáo viên có thể chủ động chọn từ ngân hàng hoặc hệ thống tự lấy thông minh. Chi tiết quyền sở hữu/chia sẻ/phê duyệt, chiến lược tự lấy và nhận diện trùng vẫn mở. Không mặc định ngân hàng toàn hệ thống liên trường.
- Bộ đề soạn xong lưu trong tài khoản giáo viên, sau đó mới giao cho các lớp được chọn và được phép dạy. Ràng buộc khối: đề khối 6 không giao khối 7/8/9 và ngược lại; đồng thời kiểm tra môn/phân công/năm hoạt động. Bộ đề tái sử dụng qua nhiều năm học.

### Đề xuất thiết kế cần cùng review

- Tách bộ đề tái sử dụng khỏi đợt giao cho lớp/năm học. Lần giao dùng phiên bản cố định để sửa bộ đề sau này không làm thay đổi kết quả cũ. Phù hợp nguyên tắc snapshot hiện có; chưa quyết định schema mới.
- Một trình soạn chứa danh sách câu hỏi; các cách Word/AI/theo bài/ngân hàng/thủ công là cách bổ sung câu, có thể kết hợp. Cách 2 là cấu hình nhanh theo phạm vi; cách 3 là cấu hình chi tiết từng bài. Cần xác nhận cách hiểu này với người dùng.
- Tự lấy ngân hàng có thể ưu tiên câu đủ điều kiện, đề xuất sinh thêm phần thiếu và yêu cầu giáo viên xác nhận trước gọi AI. Không âm thầm phát sinh chi phí hoặc hứa loại bỏ mọi câu gần trùng.
- Ngân hàng chung của môn khác với bộ đề riêng của giáo viên. Soạn câu mới không đồng nghĩa tự động đưa vào kho chung; quyền gửi duyệt/đóng góp cần chốt.
- Tái sử dụng đề cũ cần xem lại phạm vi chương trình/phiên bản nguồn và đáp án trước phát hành năm mới. Không biến hồ sơ năm đã đóng thành màn có thể sửa.

Chưa sửa source/BE/schema hoặc thay đổi năm học đang chạy; đây là cập nhật nghiệp vụ trong giai đoạn brainstorm. Các điểm còn mở ở docs/14 và 19 chỉ được thay thế khi có xác nhận rõ tương ứng.
