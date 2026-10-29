# Kiểm tra — quyết định và phạm vi FE first, 20/10/2026

**Cập nhật26/10 theo owner/docs73–74:** thay quy tắc chỉ ghi bằng chứng bằng tuỳ chọn tự thu sau3/5lần rời màn hình cho phiên mới, mặc định tắt. Thông báo học sinh trước khi bắt đầu, gộp blur/visibility cùng một lần rời, dùng đáp án đã lưu và audit; không kết luận gian lận hoặc tự cho0. Thu cá nhân/nhóm giữ phiên cho các em khác. Các mô tả FE first bên dưới là lịch sử; đọc docs74 để biết trạng thái triển khai/QA hiện hành.

UI follow-up cùng ngày: [30_HEADING_AND_SPACING_AUDIT.md](30_HEADING_AND_SPACING_AUDIT.md). Bỏ heading/mô tả thừa, stepper có trạng thái nổi bật, review thay dropdown câu bằng lưới + trước/sau; gán mã tay thay danh sách dropdown bằng modal checkbox gán theo nhóm. `ASSIGN_MANY` là thao tác adapter FE, API thật cần validation/transaction/audit/authorization server. 61 tests và build pass; phạm vi QA mới ghi ở docs30.

## Quyết định được người dùng xác nhận

- Soạn nội dung ở bộ câu hỏi/quiz, sau đó sử dụng tại workspace Kiểm tra riêng.
- Assessment tiếp tục là nội dung tái sử dụng. Bổ sung hồ sơ bài kiểm tra gom nhiều Test Session, mỗi phiên cho một lớp. Không đổi ý nghĩa Assessment hoặc Test Session cũ.
- Ba cách chuẩn bị: một đề chung; sinh trước 2–8 mã từ bộ nguồn theo phân bổ KnowledgeUnit/mức độ; giáo viên chuẩn bị từng mã. Ví dụ bộ nguồn 100 câu, rút 20 câu, 15 phút.
- Các mã cần cùng số câu, tổng trọng số và phân bổ kiến thức/mức độ. Cùng phân bổ chưa đảm bảo độ khó tương đương tuyệt đối.
- Giáo viên xem và duyệt mã trước khi tạo. Hồ sơ giữ bản chụp câu hỏi, đáp án, trọng số, giải thích, liên kết kiến thức. Sửa nguồn không thay lịch sử.
- Phân mã ngẫu nhiên cân bằng trong từng lớp hoặc gán tay trong phòng chờ. Đảo câu/đảo phương án là lựa chọn riêng, không có nghĩa khác nội dung.
- Một lớp một phiên trong hồ sơ MVP; thi lại tạo hồ sơ riêng. Không nhận vào muộn, đồng hồ chung từ lúc giáo viên bắt đầu. Kết nối lại phải phục hồi mã/thứ tự/đáp án cũ.
- Card học sinh dùng hình thẻ nếu có, fallback icon user khi thiếu/ảnh lỗi. Trạng thái nộp, kết nối và sự kiện độc lập. Không gán nhãn gian lận.
- FE first, dữ liệu tổng hợp, không nối backend hoặc ghi sổ điểm chính thức.

## Xung đột với luồng cũ và cách xử lý

Prototype trước đây có lựa chọn “Kiểm tra · Mở phòng chờ ngay” trong AssignQuiz: tạo Assessment, publish và mở ngay một phiên. Đường đi này trong prototype được thay bằng chuẩn bị hồ sơ nhiều lớp và duyệt mã đề. API Go và màn Teacher/Exam cũ giữ nguyên, chưa coi là đã hỗ trợ hồ sơ/mã đề mới. Navigation mới chỉ xuất hiện ở prototype, role Teacher.

## Phạm vi giao diện

- Sidebar: Soạn bộ câu hỏi / Kiểm tra. Soạn có nhãn mục đích và tùy chọn cho phép đảo phương án từng câu.
- Tạo hồ sơ 4 bước: chuẩn bị → duyệt mã → chọn lớp/phân mã → xác nhận.
- Mã soạn tay: đặt mã, chọn bộ đã duyệt làm nguồn riêng cho mã; chọn lại tập câu qua QuestionBrowser. Biên tập nội dung câu tại composer hiện có; chưa nhân đôi composer bên trong mã đề.
- Rút câu: kiểm tra đủ từng nhóm, không bù khác nhóm, không lặp câu trong mã. Các mã sinh tự động phải khác tập câu; vẫn có thể chia sẻ một số câu giữa các mã.
- Giữ thứ tự câu có groupId: chặn đảo câu cho đề có nhóm. Chỉ đảo phương án câu shuffleSafe, không thuộc nhóm; đáp án đúng được ánh xạ lại.
- Xem từng mã, chọn câu để xem đáp án/giải thích, xác nhận duyệt trước tạo. Đây là tự xác nhận của giáo viên, không chứng minh đã đọc mọi câu.
- Hồ sơ có card từng lớp, trạng thái, báo cáo chung, xem lại snapshot mã đề.
- Dashboard: mở phòng, học sinh vào, gán mã nếu cần, bắt đầu, timer, kết thúc/thu bài, hủy trước bắt đầu. Lớp chưa có học sinh được hiển thị rỗng, không tự thêm người.
- Công cụ demo: vào từng em/cả lớp, tăng đáp án đã lưu, rời/quay lại màn hình, mất/kết nối lại, thoát/vào lại fullscreen, nộp bài; kịch bản chạy/tạm dừng. Danh sách 40 em/lớp là lựa chọn rõ ràng tại bước chọn lớp, tách khỏi hồ sơ trường.
- Cảnh báo viền cam phát sáng ngắn, sau đó nhãn/icon còn giữ; lịch sử không bị xóa khi quay lại. Không đổi vị trí card. Reduced motion tắt animation.
- Dashboard dùng focus-shell toàn viewport, ẩn điều hướng chung; quay về hồ sơ khôi phục shell. Không yêu cầu Fullscreen API/khóa phím cho giáo viên.
- Chế độ trình chiếu ẩn cảnh báo, mã đề và tiến độ cá nhân; giữ trạng thái tham gia/nộp và thông tin chung. Chưa có cửa sổ chiếu độc lập.
- Kết quả: tổng hợp theo bài nộp của các lớp COMPLETED, không tính lớp chưa thi/học sinh chưa vào là điểm 0. Xem lớp, bài từng em, mẫu số lượt nhận thực tế theo câu. Điểm thang 10 từ trọng số và đáp án đã lưu. Không ghi mastery hoặc gradebook.
- Lịch sử sự kiện vẫn xem được từ bài làm sau khi thu bài. Có đặt lại riêng phiên dùng danh sách tổng hợp để chạy lại demo; đây không phải thao tác học vụ áp dụng cho bài thật.
- Công bố chỉ điểm trong mô phỏng; chưa phát hành đáp án sang tài khoản học sinh/phụ huynh.
- Không thay QuizTakingTemplate hoặc dựng thêm layout làm bài. Exam hiện tại tiếp tục dùng template và khóa AI; dashboard mới chưa nối màn học sinh Exam cũ.
- State FE giữ trong adapter cùng tab, điều hướng đi/về vẫn còn; refresh/reset prototype xóa. Không lưu hồ sơ hoặc dữ liệu nhạy cảm vào localStorage.

## Công việc backend bắt buộc trước tích hợp thật

1. **Persistence/migration:** hồ sơ đợt kiểm tra, immutable version/snapshot, mã đề và provenance nguồn, KnowledgeUnit mapping, liên kết session/lớp; ràng buộc scope trường/môn/khối/năm, một phiên/lớp/hồ sơ; không phá dữ liệu Assessment/TestSession cũ.
2. **Authorization:** kiểm tra Teacher/TeachingAssignment ở server trên từng thao tác đọc/ghi/stream; code phòng không thay quyền; học sinh chỉ nhận đề đã gán của chính mình khi phiên bắt đầu, không nhận đáp án hoặc toàn bộ nguồn.
3. **Duyệt và sinh mã:** nguồn published/đã duyệt đúng TEST usage, phiên bản nguồn, phân bổ, số câu/trọng số/mã duy nhất; dedup nội dung; lưu seed/kết quả sinh và audit. Câu ngân hàng PRACTICE công khai cần dấu cảnh báo trước dùng chính thức. Chính sách nhận diện câu gần trùng và hỗ trợ nhóm ngữ liệu còn cần hoàn thiện.
4. **Phân mã:** lưu gán ngẫu nhiên cân bằng/gán tay và thứ tự câu/phương án đúng một lần bằng transaction; không rút lại khi reload/reconnect/đổi thiết bị. Kiểm tra mã hợp lệ, roster snapshot, trường hợp thay đổi phân công/xếp lớp sau tạo hồ sơ.
5. **Phiên:** thao tác atomic/idempotent mở/start/close/cancel/release; giờ server, deny late join, không bắt đầu hai lần; thu bài khi hết giờ dù giáo viên đóng dashboard. FE mô phỏng đóng trực tiếp COMPLETED không thay state machine thật CLOSED → GRADING → COMPLETED trong docs04/09.
6. **Đáp án:** autosave có acknowledgment/version, retry an toàn, reconnect và xung đột nhiều tab/thiết bị; không coi đáp án chỉ nằm client là đã lưu. Thu câu chưa trả lời đúng chính sách; chấm từ đúng snapshot và permutation.
7. **SSE/connection:** tiếp tục baseline SSE 2 giây + HTTP writes; heartbeat/last-seen/thời hạn đánh dấu mất mạng, dữ liệu stale của dashboard giáo viên, reconnect/backfill. Phân biệt mất mạng của giáo viên với của học sinh. FE demo không giả là đang nhận telemetry thật.
8. **SuspiciousEvent:** collect visibility/focus/fullscreen/session thực tế; client/server timestamps, sequence/idempotency, gom sự kiện cùng đợt và duration khi đo được. Không đếm blur/focus/visibility trùng như ba lần rời màn hình. Chỉ lưu bằng chứng, không tự phạt. FE chỉ dedup tín hiệu lặp cùng trạng thái, chưa có bộ gom cross-event thật.
9. **Audit:** tác giả/thời điểm tạo/duyệt/sinh mã/gán tay/start/close/cancel/release, xem xét sự kiện và sửa điểm/câu lỗi. UI mới chưa có quy trình chấm lại/hủy câu lỗi; không sửa âm thầm trong phiên.
10. **Kết quả:** tính tổng hợp bằng code/SQL, denominator theo lượt nhận, tri thức theo đúng mã; học sinh chưa tham gia và lớp chưa thi không thêm 0. Lưu kết quả trước công bố, teacher-controlled release. Đáp án nên giữ kín khi lớp khác còn chưa thi; UI hiện chỉ mô phỏng công bố điểm.
11. **Tích hợp học sinh:** join/wait/QuizTakingTemplate exam/reconnect/nộp, cấm AI server khi đang thi, không lộ câu trước start. Chưa coi flow mới end-to-end thật cho đến khi nối xong và kiểm thử âm tính.
12. **Avatar:** storage/URL có kiểm soát quyền, fallback, giới hạn dữ liệu gửi client, không dùng ảnh thật trong fixture. Subject Head/Admin không bắt buộc avatar theo yêu cầu.
13. **Giới hạn vận hành:** số mã/câu/thời lượng 2–8/1–100/1–180 phút hiện là giới hạn bản FE để review; cần thống nhất server contract. Mã phòng FE ngẫu nhiên 6 số chưa đảm bảo duy nhất/TTL/rate limit; backend phải cấp và kiểm soát. Không có hỗ trợ sơ đồ chỗ ngồi hoặc rút riêng theo từng học sinh.

## Kiểm chứng

- **59 tests / 12 files passed**; TypeScript + Vite build passed. Build còn cảnh báo JS chunk 563.68 kB (gzip 154.62 kB), chưa tách bundle trong phạm vi này.
- Tests mới: phân bổ/rút không lặp/không đủ nguồn/không đủ mã khác nội dung; mã soạn tay trùng hoặc lệch số câu/trọng số; lifecycle và deny late join; gán cân bằng/gán tay bắt buộc; ánh xạ đáp án khi đảo phương án và giữ nguyên câu chưa cho phép; chặn đảo câu có ngữ liệu nhóm; reconnect không thay snapshot/đáp án; dedup tín hiệu lặp; submit/thu bài không tự release; reset demo chỉ tác động một lớp; vai trò, nguồn đã duyệt, provenance và phạm vi lớp bị thu hồi. Adapter giữ test snapshot ngoài overview chung; các kiểm tra này không thay authorization server.
- Chrome: kiểm tra từ Soạn bộ câu hỏi → Dùng để kiểm tra; random 100 → 20 câu × 4 mã đúng 4 nhóm × 5 câu; mở đủ mã mới duyệt; tạo 2 lớp × 40 học sinh tổng hợp; gán tay thiếu mã chặn Start, gán hợp lệ mới bắt đầu.
- Chạy kịch bản tự động và sự kiện riêng: tiến độ tăng, rời màn hình/quay lại, mất mạng/kết nối lại, fullscreen exit/return, nộp bài. Kiểm tra 2 cảnh báo đồng thời có animation `test-event-pulse`; vị trí ngang của cả 40 card giữ nguyên. Lọc Cần chú ý giảm từ 1 xuống 0 khi quay lại; lịch sử còn giữ.
- Trình chiếu: DOM không có `.has-alert`, `.test-progress` hoặc `.test-student-signal`; trở lại giám sát vẫn giữ dữ liệu. Đây là cùng một viewport, chưa thử màn hình vật lý thứ hai.
- Desktop 1366×768 và 1280×720 không tràn ngang; dashboard thu gọn có grid.top khoảng 517.55, card đầu.bottom khoảng 712.85px trong một lượt đo. Kích thước có thể đổi theo font/title/scroll. Đã xem ảnh render. Mobile 390×844: body.scrollWidth = 390; dashboard tự cuộn, dialog học sinh rộng khoảng 352px; dialog chọn câu khoảng 358px, không tràn ngang nội bộ. Sửa label phân bổ từ flex-column kế thừa thành row; hàng khoảng 69.6px.
- Thu bài 40 em, xem đáp án đã lưu và lịch sử sau kiểm tra, công bố điểm trong mô phỏng. Tổng hợp chỉ tính lớp COMPLETED; lớp đang thi/chưa mở không thêm điểm 0. Đặt lại lớp 6A2 trả về CREATED và xóa dữ liệu mô phỏng riêng; lớp 6A1 vẫn IN_PROGRESS với tiến độ/sự kiện cũ.
- Proof: `screenshots/test-builder-source.jpg`, `test-dashboard-desktop.jpg`, `test-dashboard-low-desktop.jpg`, `test-dashboard-mobile.jpg`, `test-projection-desktop.jpg`, `test-report-desktop.jpg`.
- Chưa kiểm đủ mọi breakpoint/200% zoom, ảnh thẻ thật và ảnh lỗi qua network, reduced-motion ở browser, keyboard ảo, auto-expiry bằng đồng hồ browser và mọi trạng thái cũ ngoài vùng thay đổi. Các test model không chứng minh mất mạng/SSE/autosave hoặc nối học sinh thật.

Bản này không phải nghiệm thu backend, AI thật, telemetry thật hoặc lưu trữ học vụ. Không sửa Go/DB/migration, không gọi provider, không public deploy.
