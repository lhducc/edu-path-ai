# 69 — Nháp hỗ trợ học sinh và tiếp tục rà UI — 25/10/2026

## Owner feedback: đưa Các phần học ra nút quay lại ngoài khung sách — hoàn tất local

Trong một phần học, nút phía trên đổi từ “Bản đồ học tập” thành “Các phần học”, về danh sách trong cùng bài và reset cuộn cả sách/trang. Nút sticky trong viewport của màn học; bỏ nút trùng bên trong PublishedLesson có state được Lesson quản lý. Ở danh sách phần học, nút phía trên vẫn quay ra chương trình. PublishedLesson tự quản lý state vẫn giữ fallback navigation riêng. Không remount trợ lí, không gửi AI/ghi hoàn thành bài từ thao tác quay lại.

165 FE tests/37 files và build đạt; regression kiểm tra action đúng ngữ cảnh, reset hai vùng cuộn, assistant key/context và không trùng nút trong sách. Authenticated QA dùng IAB riêng để giữ nguyên phiên Chrome mà owner đang đăng nhập: Bài3, cuộn sách1250px desktop, nút44px vẫn ở y20; mobile390×844 cuộn main986px nút vẫn thấy, quay lại có4 phần/mainScroll0. Nháp chat không mất. Preview tạo một phần QA bằng UI quản trị trong dữ liệu tab-local rồi kiểm tra học sinh desktop/mobile: chỉ1 nút Các phần học, không có bản trùng trong sách, quay về đúng card/mainScroll0, không overflow. Preview không có PDF thật cho ca này; cuộn sách dài được kiểm tra authenticated. Không đổi dữ liệu pilot/production, không thay cookie đăng nhập Chrome của owner.

Image cuối `sha256:1539127f4d121c95ddaa7c0a060151a0db38834ab7f7a7bf6f274f806fb2551b`, FE `index-lcJJng9s.js` / `index-C-xM2yYp.css`, healthy5181. Ảnh `data/review/noted-refinements/section-back/`. Chưa push/deploy; bundle warning có sẵn vẫn còn. Các checkpoint image/test cũ bên dưới là lịch sử.

**Checkpoint sau phục hồi:** code và163 FE tests/37 files vẫn đạt sau Windows restart. QA image cuối `sha256:83bdc65378b020adcd6547f8ced20263a4c3d6d250e298fc2c02cb7cf61049c5`, FE `index-BdpinsUv.js` / `index-BW7euko4.css`, dịch vụ local khỏe. Đã kiểm tra Tiến bộ authenticated desktop1536/mobile390 và preview desktop/mobile; phụ huynh preview mobile cũng đạt. Việc giữ nháp qua chuyển màn đã QA authenticated/preview; **hộp thoại native beforeunload vẫn chưa QA được**, không đánh dấu phần đó hoàn tất. Rà UI toàn hệ thống vẫn còn, không push/deploy.

## Phạm vi và quyết định

Owner cho tiếp tục hai mục có thể làm độc lập: rà/sửa UI và giữ nội dung form hỗ trợ học sinh khi rời màn. Chỉ local/QA, không push/deploy, không gọi AI trả phí hoặc reset dữ liệu. Phần rà toàn hệ thống vẫn là công việc nhiều đợt; không coi một vài màn đã đạt là đã phủ hết các vai trò.

Chọn giữ nháp tạm trong bộ nhớ của **tab hiện tại**, thay vì chặn mỗi lần chuyển trang hoặc tự lưu dữ liệu học sinh vào localStorage/sessionStorage. Nháp tách theo trường, giáo viên, môn/khối và học sinh. Quay lại cùng học sinh khôi phục mục tiêu/bước lộ trình, nhận xét, phạm vi chia sẻ và artifact AI nếu đã có. Không tự ghi hồ sơ, gửi nhận xét, duyệt lộ trình hay mở rộng quyền server. Đổi danh tính/đăng xuất hoặc reset demo tạo/xóa kho nháp tương ứng; tải lại/đóng tab không khôi phục nháp. Một tab khác có kho riêng.

Lưu thành công chỉ xóa nháp đúng loại và chỉ khi nó chưa được sửa tiếp; lần lưu cũ không được xóa nháp mới hơn. Lưu nhận xét không xóa lộ trình chưa lưu và ngược lại. Lỗi API giữ nháp. Các trường lộ trình khóa trong lúc gửi; xử lý async cũ không đưa người dùng quay về học sinh đã rời. Khi có nháp, handler beforeunload yêu cầu cảnh báo chuẩn của browser; việc hiện hộp thoại thực tế phụ thuộc browser và user activation.

## Thay đổi và kiểm thử đã có

- Context có kho nháp trong bộ nhớ; Teacher/CommentForm dùng chung kho theo scope. Không API/migration mới. Toàn bộ authorization và audit của save hiện hữu giữ nguyên.
-163 FE tests/37 files đã đạt, build đạt. Test mới: scope, clone dữ liệu, nháp path/comment độc lập, giữ provenance/visibility, chống stale-save cleanup, yêu cầu beforeunload chỉ khi có nháp, khôi phục sau unmount/remount workspace.
- Browser QA authenticated: tài khoản giáo viên hiện có, lớp synthetic6QA50, chỉ gõ nháp QA; chuyển Tổng quan rồi quay lại vẫn giữ cả path/comment và PARENT_VISIBLE. Học sinh thứ hai có form trống/TEACHER_ONLY. Không submit nháp, không tạo academic write. Preview cùng ca chuyển màn cũng giữ cả hai nháp. Ảnh private `data/review/noted-refinements/support-session/`.
- Reload bằng extension xóa nháp như giới hạn đã nêu, nhưng không hiện hộp thoại; phím tải lại qua công cụ không thực hiện native reload. Thử đọc cửa sổ Chrome native bị timeout chờ cấp quyền, nên **chưa nghiệm thu được hộp thoại beforeunload bằng UI thật**; không gọi đây là ca browser đã đạt. Unit kiểm tra handler đã đạt.

## Rà thị giác

- Đã đóng ca còn thiếu ở65: bảng kết quả **preview desktop1366×768**,40 học sinh,16px cells, không tràn ngang; sort tăng/giảm và mở đúng bài có nhãn mô phỏng đạt. Dùng điều khiển mô phỏng có sẵn, không thêm kịch bản QR/backend. Ảnh `teacher-report/preview-desktop-closed.jpg`, `preview-desktop-modal-closed.jpg`.
- Màn Tiến bộ có bar-heading11px, evidence note9px, metric helper10px. Sửa scope profile thành16px heading/label,14px helper, màu#526b7b và summary vùng bấm44px. Preview desktop đã xác minh các kích thước mới, mở phần giải thích được. Mobile ban đầu sau tăng chữ cho thấy ba metric quá hẹp; đã sửa sang ba hàng có số bên phải. **Bản mobile sau sửa hàng và authenticated/parent còn chờ nghiệm thu cuối.**

**Nghiệm thu tiếp theo đã đạt:** authenticated học sinh QA có kết quả thật:1536px và390×844, heading16/helper14/summary44px, mở được lời giải thích tỷ lệ, không tràn ngang. Ba metric mobile rộng343px/cao84px, số bên phải; không còn chữ dồn trong ba cột109px. Preview học sinh mobile cùng kích thước đạt; phụ huynh preview giữ14/16px, không overflow và không có nút mở báo cáo riêng của học sinh. Không tạo nhận xét, lộ trình hoặc gọi AI mới. Ảnh `profile-readability/after-auth-*`, `after-preview-mobile-final.jpg`, `parent-preview-mobile.jpg`.

## Gián đoạn máy và checkpoint

Windows đã khởi động lại07:00 ngày25/10 và log cài thành công Windows11 26H2 lúc07:04. Không có lệnh shutdown/restart/Windows Update trong tác vụ agent. Nhật ký hai ngày không có41/6008; cập nhật là nguyên nhân có khả năng cao, chưa có1074 để khẳng định tác nhân restart. Source và build còn nguyên; Docker chưa chạy sau restart. Không thay chính sách Windows Update/nguồn điện.

Build cuối có `index-BdpinsUv.js` / `index-BW7euko4.css`, **chưa xác minh đã nạp vào QA**: lệnh refresh image bị gián đoạn khi host đóng stdout; runtime/web vẫn là build trước `index-CgE59CYN.js` / `index-BrjqK3zR.css`. Cần kiểm tra Docker khỏe rồi refresh QA và nghiệm thu mobile, không dựa vào build để báo hoàn tất. Không push/deploy production.

Đoạn trên là trạng thái lúc vừa restart. Sau đó Docker Desktop được mở lại (không đổi cấu hình), năm service local khỏe; image đã refresh và mobile đã nghiệm thu như checkpoint đầu tài liệu. Không đổi chính sách sleep/Windows Update. Cảnh báo bundle size có sẵn vẫn còn. Phần chưa hoàn tất: native unload dialog; rà UI các màn/vai trò khác; teacher-person name cực dài; authenticated phụ huynh chưa kiểm tra trong đợt CSS này. Không mở rộng sang QR hoặc nhập học liệu còn thiếu.
