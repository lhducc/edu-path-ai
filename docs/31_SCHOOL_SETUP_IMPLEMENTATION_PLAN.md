# Setup nhà trường từ dữ liệu trống — kế hoạch 20/10/2026

**Chốt format 23/10:** [51_PILOT_SCHOOL_SETUP.md](51_PILOT_SCHOOL_SETUP.md) thay các ví dụ K01/năm chữ số phía dưới bằng K1 + 001–999, username tên + viết tắt + mã. 68 tài khoản pilot đã chuẩn hóa, tài khoản giữ ID/enrollment; onboarding BE đầy đủ vẫn là công việc riêng.

## Phạm vi và trạng thái

Người dùng yêu cầu kế hoạch có đủ task FE/BE, thứ tự, nghiệm thu và edge case. Khi triển khai code: **FE-first**, dữ liệu tổng hợp, chưa làm BE/migration hoặc dùng dữ liệu học sinh thật. Tài liệu này là kế hoạch, không chứng nhận các chức năng đã hoàn thành.

**Checkpoint triển khai F0–F2:** xem phần cuối tài liệu về chức năng FE đã làm, kiểm chứng và giới hạn; các task khác vẫn là kế hoạch.

**Cập nhật F3–F8:** đã triển khai luồng FE và kiểm thử đại diện; xem [32_SCHOOL_SETUP_FE_HANDOFF.md](32_SCHOOL_SETUP_FE_HANDOFF.md) để chạy demo, xem bằng chứng và giới hạn nghiệm thu (đặc biệt PDF qua hộp thoại hệ điều hành). Các mục BE vẫn chưa làm. Checkpoint F0–F2 bên dưới là lịch sử, phần “F3–F8 vẫn là kế hoạch” ở đó đã được thay thế bởi cập nhật này.

Đọc cùng docs25 và docs28. Yêu cầu mới bên dưới thay các mô tả cũ xung đột về thời điểm cấp tài khoản, phân công giáo viên và giới hạn chủ nhiệm. Không tự chuyển đổi tài khoản/dữ liệu hiện hữu.

## Yêu cầu người dùng đã xác định

- Seed dữ liệu ít thay đổi: khối và chương trình mặc định. THCS6–9 là cấu hình demo, không hard-code phạm vi toàn sản phẩm.
- Cấu hình lớp mẫu theo khối trước khi sinh lớp theo năm. Tên do trường chọn:6A1/6A2 hoặc6A/6B…
- Năm học là ngữ cảnh vận hành; lớp, xếp lớp và phân công thuộc năm, có lịch sử khi năm kết thúc. Có dữ liệu dùng xuyên năm.
- Niên khóa đi theo học sinh xuyên suốt; hồ sơ cơ bản và gia đình nhập trước, mã tự sinh, trạng thái chưa xếp lớp.
- Cấp tài khoản lần đầu sau xếp lớp để bàn giao theo nhóm. Lên năm mới không cấp lại tài khoản.
- Khối6 lấy học sinh đủ điều kiện đầu vào và lưu ban; khối7–9 đề xuất từ khối nguồn năm trước. Không hiển thị lẫn học sinh ngoài phạm vi.
- Tạo giáo viên ghi môn chuyên môn trước; phân công lớp sau. GVCN đã có lớp trong cùng năm không chọn thêm; muốn đổi phải gỡ phân công trước. GVBM dạy nhiều lớp, hiện số lớp và các lớp đang dạy.
- Sơ đồ lớp: bên trái GVCN phía trên, danh sách học sinh phía dưới; bên phải GVBM theo môn. Có ảnh thẻ; thiếu ảnh dùng icon user.
- Mật khẩu chỉ xem ở lần cấp/reset mật khẩu tạm; không xem lại mật khẩu học sinh đã đổi. Reset là thao tác riêng.
- Quản lý tài khoản học sinh/gia đình tách khỏi giáo viên/cán bộ.

## Đề xuất cần phân biệt với quyết định đã chốt

Các lựa chọn sau được trình bày để review, chưa coi là chính sách BE đã duyệt:

| Điểm mở | Đề xuất FE để review | Điều kiện trước BE |
|---|---|---|
| Format mã/username | K01-0001; Nguyễn Minh Anh → anhnmk010001. Preview rõ trước cấp; giữ nguyên khi đổi tên/lớp. | Chốt độ dài, chuẩn hóa tên, phạm vi duy nhất, xử lý legacy. |
| Vòng đời năm | Chuẩn bị → Đang hoạt động → Đã kết thúc; chuẩn bị năm sau song song năm hiện tại. | Chốt quyền mở/đóng/mở lại và các thao tác bị khóa. |
| Demo thiếu giáo viên | Lưu lớp chưa đủ phân công, hiện Chưa phân công; chỉ cần Tin học cho mainflow. | Chốt mức chặn vận hành theo từng nghiệp vụ; không giả đủ nhân sự. |
| Quyền GVCN cấp/reset | FE thể hiện trạng thái và luồng Admin; chưa tự mở quyền reset cho GVCN. | Chốt ai cấp, tải phiếu và reset, phạm vi năm/lớp. |
| Phụ huynh | Cho review phương án người giám hộ đại diện có username ph.<username HS>; liên kết ID tự tạo từ hồ sơ đã xác minh. | Chốt tên đăng nhập và xác minh; không triển khai tài khoản dùng chung nhiều người. |
| Lưu nháp setup | Bản nháp riêng, có Hủy/Xem thay đổi/Xác nhận; hiển thị phạm vi lưu trong phiên demo. | Chốt lưu nháp server và xử lý xung đột. |

SĐT trùng chỉ là tín hiệu đối chiếu, không tự chứng minh quan hệ hoặc tự gộp tài khoản. Phụ huynh có tài khoản và nhiều con cần dùng lại đúng người đã xác minh. Không tự coi thảo luận này là chấp thuận đăng nhập SĐT/OTP.

## Ranh giới dữ liệu

| Xuyên suốt | Theo năm học |
|---|---|
| Khối, danh mục môn, lớp mẫu | Lớp thực tế sinh từ mẫu |
| Hồ sơ học sinh, niên khóa, mã/username | Enrollment và lịch sử chuyển lớp |
| Nhân sự và môn chuyên môn | Phân công chủ nhiệm/bộ môn |
| Tài khoản, quan hệ gia đình | Bài kiểm tra/điểm và hoạt động có scope năm |
| Kho tri thức có phiên bản | Chương trình khối áp dụng trong năm |

Lớp kế thừa chương trình khối/năm, không tick môn riêng cho từng học sinh. Môn hợp lệ không đồng nghĩa đã có giáo viên hoặc học liệu. Sửa mẫu không thay lớp đã sinh; chuyển năm không sao chép tài khoản hoặc upload lại sách.

## Thứ tự triển khai FE

Tái sử dụng SchoolSetup, ClassSetup, StudentRegistry, setupExport và adapter prototype hiện có; tách phần vừa đủ để tránh nhân đôi workflow. Không thay framework hoặc xây thêm hệ thống form tổng quát.

| Task | Phụ thuộc | Công việc FE | Tiêu chí nghiệm thu |
|---|---|---|---|
| F0 — Dữ liệu trống | — | Thêm kịch bản trường mới chỉ có Admin và dữ liệu nền; tách khỏi demo đã có40 em; empty state dẫn đúng bước tiếp theo. | Không tự xuất hiện học sinh/lớp/năm/kết quả; vẫn mở được quản trị. Reset chỉ ảnh hưởng kịch bản demo. |
| F1 — Nền và mẫu lớp | F0 | Xem/chỉnh khối, danh mục môn/chương trình mặc định, thêm mẫu lớp theo từng khối; tên tự do. | 6A1/6A2 và6A/6B đều dùng được; báo tên rỗng/trùng trong khối; sửa mẫu không đổi lớp đã tạo. |
| F2 — Năm học | F1 | Tạo năm, xem trước lớp sinh từ mẫu, điều chỉnh danh sách; context năm rõ, năm cũ chỉ đọc theo trạng thái mô phỏng. | Hủy preview không sinh lớp; gửi lặp không tạo trùng; cùng tên lớp ở hai năm giữ ID và danh sách riêng; thiếu mẫu có hướng thêm. |
| F3 — Khóa và hồ sơ | F0; F2 cho bước xếp lớp | Tạo khóa, nhập đơn/hàng loạt, preview lỗi theo dòng, thông tin gia đình; preview mã/username; danh sách có lọc/tìm kiếm/phân trang. | Hồ sơ lưu được khi chưa có lớp/tài khoản; tên tiếng Việt và trùng tên vẫn phân biệt bằng mã; chọn qua trang không mất; hồ sơ sai không âm thầm ghi một phần. |
| F4 — Nhân sự trước phân công | F0 | Tạo giáo viên/cán bộ; chọn một/nhiều môn chuyên môn; chưa bắt có lớp. | Giáo viên chưa phân công vẫn có hồ sơ; metadata môn không tự mở lớp; tài khoản cán bộ tách khỏi học sinh/gia đình. |
| F5 — Xếp lớp | F2,F3 | Group lớp theo khối; drawer chọn HS, lọc đúng nguồn; đề xuất từ lớp năm trước; bản nháp, số chọn, xem thay đổi, xác nhận. | Gợi ý và danh sách đã lưu phân biệt rõ; chọn nhiều qua lọc/trang; hủy giữ dữ liệu; học sinh đã ở lớp khác có nhãn và không thêm trùng; nguồn năm/khối đúng. |
| F6 — Phân công và sơ đồ | F4,F5 | Chọn GVCN; chọn GVBM theo môn; khóa ứng viên chủ nhiệm đã có lớp, hiển thị workload; sơ đồ theo wireframe. | Cùng giáo viên có thể vừa chủ nhiệm vừa dạy bộ môn; không chủ nhiệm2 lớp cùng năm; GVBM dạy nhiều lớp; thiếu ảnh dùng icon; danh sách đông vẫn tìm/cuộn được. |
| F7 — Tài khoản và bàn giao | F5; tích hợp F6 | Cấp hàng loạt chỉ em chưa có account; phiếu ban đầu, xuất/in PDF, trạng thái đã cấp/đã kích hoạt; reset cá nhân riêng, preview gia đình. | Chưa xếp lớp không cấp lần đầu; cấp lại danh sách không reset em đã có; mật khẩu đã đổi không xem được; đóng phiếu không tái hiện bí mật; thiếu cha mẹ không chặn account HS. |
| F8 — Nghiệm thu FE | F0–F7 | Chạy demo đầu-cuối, năm kế tiếp và các trạng thái lỗi; cập nhật handoff/BE gaps. | Hoàn thành demo trường trống → lớp có HS/giáo viên → phiếu tài khoản; có fixture tiến cấp/lưu ban; browser desktop/mobile đạt docs28. |

F3 và F4 có thể chuẩn bị độc lập; không bắt làm xong mọi ngoại lệ chuyển năm trước khi review luồng nhập học đầu tiên. Mỗi task review được riêng; chưa triển khai BE trong đợt này.

## Quy tắc tương tác xếp lớp

1. Mở lớp của đúng năm/khối. Danh sách đã lưu là trạng thái thật trong adapter; checkbox chỉ thuộc drawer/bản nháp đang sửa.
2. Khối6: lấy hồ sơ có điều kiện vào6 đã xác định; không suy ra mọi hồ sơ mới đều là học sinh6. Hỗ trợ nhập dữ liệu khối7–9 khi trường lần đầu dùng hệ thống.
3. Khối7–9: chọn lớp nguồn năm trước; có thể gợi ý6A1→7A1 nhưng người dùng xác nhận mapping, không đoán theo hậu tố. Nêu rõ Đề xuất N em — chưa lưu.
4. Kết quả lên lớp/chuyển đến/lưu ban là dữ liệu được nhà trường xác nhận. Chưa rõ thì đưa Cần xử lý, không tự chuyển học sinh hoặc coi năm mới là bằng chứng lên lớp.
5. Cho bỏ/chọn thêm, xem số thêm/bớt và xác nhận; giữ lựa chọn qua tìm kiếm/phân trang. Đổi lớp đích khi có nháp cần lựa chọn tiếp tục/hủy rõ ràng, không tự áp sang lớp khác.
6. Đã thuộc lớp khác cùng năm: nêu lớp hiện tại; chuyển lớp đi bằng thao tác riêng, giữ lịch sử. Không đưa lại vào nguồn chưa xếp lớp chỉ vì đổi bộ lọc.

Màn sơ đồ desktop: khoảng2/3 cho GVCN + HS,1/3 cho GVBM. Drawer chọn đối tượng tránh nhồi cả danh sách nguồn và danh sách đích vào một màn. Mobile stack, không tràn ngang; thanh hành động không che checkbox/focus. Giữ toolbar ngắn, không thêm heading/mô tả khẩu hiệu; thao tác nhạy cảm vẫn có hậu quả rõ.

## Backlog BE — chỉ lập kế hoạch

Tên task là nhóm công việc, chưa cam kết URL/schema mới. Khi thực hiện phải đối chiếu API/migration đã có và docs08/09; không tạo endpoint trùng chỉ để khớp prototype.

| Task | Phụ thuộc | Công việc | Tiêu chí nghiệm thu server |
|---|---|---|---|
| B0 — Hợp đồng và tương thích | Kết quả review F0–F7 | Đối chiếu Go/API/DB hiện hữu; tách profile/enrollment/account; hợp đồng lỗi, phân trang, revision và chuyển dữ liệu cũ. | Có bản đồ field/API cũ→mới, migration an toàn, không đổi username/mã/học vụ cũ âm thầm. |
| B1 — Nền/năm/chương trình | B0 | Seed lặp an toàn, mẫu lớp, sinh lớp năm, snapshot chương trình khối/năm, vòng đời năm sau khi chốt. | Tạo trùng/gửi lại không nhân đôi; unique theo trường/năm; năm trước không bị sửa bởi mẫu mới; chỉ Admin đúng trường được ghi. |
| B2 — Hồ sơ/mã/khóa | B0 | Hồ sơ độc lập account, khóa, import preview/confirm, sequence cấp mã và pagination server. | Cấp đồng thời không trùng mã; không tái sử dụng; tên đặc biệt được chuẩn hóa theo quy ước đã duyệt; import lại không reset/upsert nhầm. |
| B3 — Enrollment/nháp/xếp lớp | B1,B2 | Lọc nguồn đủ điều kiện, lưu/xác nhận xếp lớp bằng transaction, revision, chuyển lớp và lịch sử. | Hai Admin chọn cùng em chỉ một commit hợp lệ; không ghi một phần; không tự promotion; lỗi trả về em xung đột để UI sửa; chặn thay đổi khi phòng thi còn hoạt động. |
| B4 — Nhân sự/phân công/quyền | B1,B0 | Chuyên môn khác quyền; chủ nhiệm theo năm, bộ môn nhiều lớp; projection quyền và audit. | Không truy cập lớp nhờ metadata; không chủ nhiệm2 lớp cùng năm; assignment ngoài trường/môn không hợp lệ bị chặn; gỡ phân công cập nhật quyền/phiên. |
| B5 — Identity/gia đình/bàn giao | B2,B3; B4 cho quyền cán bộ | Cấp account sau xếp lớp, liên kết gia đình có xác minh, mật khẩu tạm, đổi lần đầu/reset/thu hồi phiên, phạm vi tải phiếu. | Không trả mật khẩu đã đổi; credential tạm chỉ tại lần cấp/reset; không lưu plaintext trong log/audit; lặp cấp không reset; không tự liên kết theo SĐT. |
| B6 — Nối thật và vận hành | B1–B5 | FE gọi API thật, kiểm tra permission/state, log có mục đích, backup/restore, tải theo quy mô lớp, kiểm chứng file bàn giao. | Happy path và negative cases chạy API+UI; dữ liệu demo tách dữ liệu pilot; lịch sử giữ nguyên sau chuyển năm; hết lỗi chặn trước pilot. |

## Ma trận edge case bắt buộc

| Nhóm | Trường hợp cần mô phỏng FE | Kiểm chứng BE khi nối thật |
|---|---|---|
| Trường/năm | Trống; chưa có mẫu; trùng tên lớp; đổi mẫu; năm mới chưa hoạt động; năm cũ | Seed/idempotency, phạm vi trường, transaction tạo năm, trạng thái khóa |
| Hồ sơ | Trùng tên; tên một từ/nhiều dấu; mã đã dùng; thiếu gia đình; nhập sai/trùng dòng; học sinh vào giữa năm/khối7–9 | Unique mã/username, import đồng thời, không ghi một phần, không ghép người theo tên |
| Nguồn xếp lớp | Lưu ban; chưa xác nhận lên lớp; chuyển đến/đi; tốt nghiệp9; lớp nguồn tách/gộp/đổi tên | Eligibility từ dữ liệu xác nhận, không suy ra khối từ cohort, không enrollment trùng |
| Lựa chọn | Đổi filter/page; chọn trang khác chọn mọi kết quả; bỏ chọn; đổi lớp/năm khi có nháp | Xác thực lại tập chọn khi confirm; stale revision không ghi đè |
| Phân công | GVCN đã có lớp; cùng người GVCN/GVBM; nhiều môn/lớp; thiếu giáo viên; người ngừng hoạt động | Unique chủ nhiệm theo năm, quyền theo assignment, audit gỡ/đổi |
| Account | Chưa có lớp; đã cấp; đã đổi mật khẩu; mất phiếu ban đầu; reset cá nhân; cấp lặp | One-time credential, revoke session, không lộ secret trong lịch sử/log; quyền reset |
| Gia đình | Hai con; hai người giám hộ; trùng/đổi SĐT; đã có account; thiếu SĐT | Xác minh người và liên kết ID; không gộp tự động; bảo toàn quyền khi đổi contact |
| Hiển thị/export |40–50 em; tên dài; thiếu ảnh; mobile; PDF nhiều trang; không có điểm/học liệu | File đúng scope năm/lớp, không xuất secret cũ hoặc hồ sơ ngoài quyền |

## Nghiệm thu và giới hạn

- FE: kiểm thử logic adapter có ý nghĩa (lọc nguồn, nháp/hủy, chọn qua trang, cấp lặp, chủ nhiệm trùng); không viết test chỉ để kiểm class CSS. Browser1366×768,1280×720,390×844; xem cả trạng thái rỗng/đang chọn/lỗi và lưu screenshot đại diện. Build không thay nghiệm thu thị giác.
- FE: file bàn giao dùng dữ liệu tổng hợp; kiểm preview in/PDF có phân trang và đúng năm/lớp. Không coi lệnh mở hộp in là đã tải thành công PDF.
- BE: khi triển khai mới cần migration, authorization server, transaction, audit và negative tests. Adapter FE không chứng minh bảo mật hoặc đồng thời thật.
- Hoàn tất FE demo không đồng nghĩa sẵn sàng pilot. B6 và kiểm chứng môi trường thật vẫn là điều kiện trước dùng học sinh thật.
- Chưa nằm trong đợt code FE: BE/migration, OTP/SMS, AI, lịch học/số tiết và chính sách tự lên lớp. Theo dõi riêng thay vì tự thêm vào UI setup.

## Checkpoint FE F0–F2 — 20/10/2026

**Đợt F3–F8 được người dùng cho phép:** triển khai đầy đủ FE theo plan. Thay quy tắc prototype cũ cấp credential trước enrollment bằng cấp sau xếp lớp; chuyên môn giáo viên không cấp quyền lớp; GVCN một lớp/năm. Mã demo tiếp tục dùng format hiện hữu K01 +5 chữ số, được ghi rõ là mẫu chưa chốt (không âm thầm đổi các mã cũ). Kết quả lên lớp/lưu ban do Admin xác nhận trong kịch bản tổng hợp; không tự quyết định theo năm hoặc khóa. Các lựa chọn về quyền reset GVCN/OTP/đăng nhập PH bằng SĐT chưa triển khai.

### Đã triển khai

- Menu Bản xem thiết kế → Bắt đầu trường trống: reset riêng adapter tab về Admin, khối6–9 và danh mục/chương trình môn nền. Không có năm, mẫu lớp, học sinh, nhân sự giảng dạy, bài kiểm tra hoặc học liệu. Đặt lại dữ liệu mẫu khôi phục demo đầy đủ; không gọi BE.
- Trường trống chưa có các vai trò khác để chuyển xem; các lựa chọn đó bị vô hiệu hóa trong menu demo. Đây là giới hạn kịch bản demo, không phải cơ chế authorization thật.
- Màn Năm học & mẫu lớp có hướng dẫn bắt đầu, mẫu group theo khối, thêm tên tự do và đổi tên mẫu. Đổi tên mẫu không sửa lớp đã sinh. Lớp học khi chưa có năm dẫn về setup.
- Chuẩn bị năm học có bước nhập và xem trước; tick lớp cần sinh, sửa tên từng lớp trong preview, quay lại/hủy hoặc xác nhận. Nhóm không có mẫu không chiếm panel rỗng. Không cho tạo danh sách rỗng.
- Adapter kiểm tra toàn danh sách trước mutation; chặn tên/mẫu trùng, template không tồn tại, năm trùng kể cả khác khoảng trắng/dấu gạch. Chỉ sinh lớp được chọn, kế thừa môn của khối, không tự enrollment hoặc cấp account.
- Sau tạo, điều hướng tới lớp của đúng năm mới qua initialYear; nút Mở lớp học ở từng năm truyền đúng ID năm. Đã đối chiếu wiring trong source; xem giới hạn browser bên dưới.

### Kiểm chứng

-63 tests/13 files và TypeScript/Vite build pass. Hai test mới bao quát trường trống tách biệt, reset demo, không ghi một phần với payload lỗi, chọn/đổi tên lớp, chống tạo lặp và giữ lớp năm cũ khi đổi mẫu/tạo năm sau. Bundle warning trên500kB vẫn tồn tại.
- Browser đã thử trường trống → tạo6A/6B → preview năm2026–2027 → bỏ6B/đổi6A thành6A1 → Hủy: vẫn chưa có năm và mẫu vẫn6A/6B. Xem preview ở1366×768,1280×720 và390×844; footer tiếp cận được, mobile không tràn ngang.
- Screenshot: `screenshots/setup-year-preview-desktop.jpg` và `screenshots/setup-year-preview-mobile.jpg`. Ảnh mobile lưu trước chỉnh nhỏ xóa thông báo thao tác cũ; cấu trúc chọn lớp giữ nguyên.
- Sau gián đoạn phiên, Chrome QA không còn trong inventory; trình duyệt in-app không nối được localhost dù đã khởi động lại dev server. Chưa kiểm tra lại trên browser bước click Xác nhận → chuyển đúng năm mới, thông báo lỗi tạo trùng và focus bàn phím/zoom200%. Tạo năm/atomicity/giữ lịch sử đã qua test adapter, không được coi là nghiệm thu browser đầy đủ cho các trạng thái này.

### Còn lại

- F1 hiện cho xem chương trình nền qua màn Môn học, chưa bổ sung editor chương trình khối/năm. Chưa có xóa mẫu hoặc vòng đời đóng/mở năm; không coi các chính sách đề xuất đã triển khai.
- Dữ liệu chỉ trong bộ nhớ tab, reload về demo mặc định; không có lưu nháp server hoặc persistence. Bắt đầu trường trống thay dữ liệu mô phỏng trong tab đang dùng; không ảnh hưởng DB hoặc tab khác.
- F3–F8 và B0–B6 giữ trạng thái kế hoạch. Chưa đổi cấp mã/tài khoản/phụ huynh, quy tắc tiến cấp hoặc quyền reset ngoài scope F0–F2.


## Điều chỉnh nghiệp vụ 21/10/2026

Luồng mẫu lớp/năm học trong tài liệu này được cập nhật bởi [35_YEAR_WORKSPACE_AND_CLASS_FLOW.md](35_YEAR_WORKSPACE_AND_CLASS_FLOW.md): mẫu thuộc Cài đặt trường; năm học có workspace vận hành, mapping nguồn theo năm và tổng kết; chọn người trong sơ đồ lớp dùng Side Sheet. Quản lý học sinh/gia đình, khóa tiếp nhận và nhân sự theo [34_SCHOOL_MANAGEMENT_REFINEMENT.md](34_SCHOOL_MANAGEMENT_REFINEMENT.md). Các mục BE vẫn là backlog, chưa được coi là API đã có.
