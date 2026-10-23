# Môi trường setup mới và dữ liệu bàn giao — 23/10/2026

## Quyết định của chủ sản phẩm

Tạo môi trường mới hoàn toàn trước khi test tải. Chủ sản phẩm hướng dẫn setup từng bước. Dữ liệu sau setup/nghiệm thu là dữ liệu nguồn để bàn giao production, không seed lại dữ liệu minh họa hoặc xử lý lại học liệu bằng AI ở production chỉ vì đổi môi trường.

## Môi trường tách biệt

- Compose: `deploy/compose.pilot-setup.yml`, project `edupath-pilot-setup`.
- URL: **http://localhost:5180/**. Dùng hostname localhost để cookie không đè phiên của bản cũ http://127.0.0.1:5177/.
- Image: `edupath-app:pilot-setup`; database/uploads/network là tài nguyên riêng của project. Không dùng external/shared volume, không mở database ra host.
- Chạy bằng Windows PowerShell: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/pilot-setup-local.ps1 start`. `status` chỉ xem; `stop` dừng và giữ dữ liệu. Chạy lại `start` không reset hoặc seed.
- Credentials riêng trong ignored `data/pilot-setup-20261023/pilot.env` và phiếu admin cùng thư mục, ACL chỉ owner/SYSTEM/Administrators. Không đưa vào Git hay tài liệu chung.
- Chỉ bootstrap một admin `admin.thcscaidau` và tên trường tạm “Nhà trường mới” để đăng nhập. Không tạo sẵn môn, lớp, năm học, khóa, giáo viên, học sinh, bài học, đề hoặc sách.
- CLI `bootstrap-empty` giữ ràng buộc chỉ được chạy khi installation không có user; hash mật khẩu, tạo school role ADMIN, ghi `INSTALLATION_BOOTSTRAPPED`. Lệnh bootstrap cũ vẫn giữ hành vi tương thích.
- Không có service seed/worker trong Compose này. DeepSeek/Gemini key trống và hạn mức AI bằng 0. Chỉ bật gọi trả phí khi chủ sản phẩm cho phép riêng; tải PDF không tự gọi AI.
- Môi trường cũ 5177 được giữ nguyên, không copy dữ liệu hay tắt ngoại lệ first-login của nó sang môi trường mới.

## Trình tự bàn giao dữ liệu

Trước khi chốt snapshot production, thực hiện yêu cầu vệ sinh nội dung tại docs53: bỏ câu “Đáp án theo dấu gạch chân trong tài liệu được chủ sản phẩm cung cấp.” khỏi giải thích hiển thị, giữ nguyên đáp án và nội dung kiến thức; rà cả bản sao trong bộ câu hỏi nháp và helper nhập liệu. Đây là task bắt buộc trước bàn giao, chưa được coi là đã thực hiện chỉ vì ghi checklist.

1. Chủ sản phẩm hướng dẫn cấu hình trường, năm học, tài khoản, lớp, chương trình và nguồn sách trên môi trường mới. Không tự nhập lại roster thật trước khi được hướng dẫn.
2. Xử lý và đối chiếu học liệu tại môi trường chuẩn bị; duyệt/xuất bản theo quyền đã chốt. Chỉ gọi AI khi có yêu cầu và hạn mức được duyệt. Nội dung, metadata, embedding nếu đã có, đề đã duyệt và kết quả xử lý đã lưu sẽ đi cùng database.
3. Khi chủ sản phẩm chốt bộ dữ liệu, tạm dừng thao tác ghi để chụp **database + toàn bộ uploads**, lưu image digest/schema version và checksums. Không đóng gói env/key API hoặc phiếu mật khẩu rõ vào gói chuyển dữ liệu. Chưa chụp bản dữ liệu nghiệm thu khi setup chưa xong.
4. Khôi phục bản chụp sang môi trường kiểm thử riêng, xác minh login/quyền, PDF, mapping chương–bài–phần và nội dung đã xuất bản trước khi chạy tải. Synthetic users/attempts dùng cho test tải chỉ ở bản sao này. Không reset điểm hay xóa lịch sử thật trên môi trường nguồn để dọn test.
5. Production khôi phục bản dữ liệu đã chốt và thư mục uploads cùng phiên bản ứng dụng; không chạy seed và không tự OCR/embedding lại. Secret hạ tầng/JWT/API do môi trường production cấp riêng. Đối chiếu counts/checksums và thử khôi phục trước khi coi việc chuyển dữ liệu hoàn tất.

Giảm việc gọi AI không có nghĩa mọi tính năng AI chạy miễn phí/offline. Chat mới, sinh đề mới hoặc phân tích AI mới vẫn có thể gọi provider nếu được bật; chỉ các kết quả được lưu và tái sử dụng đúng ngữ cảnh mới tránh gọi lại. Hạn mức tiền là cấu hình/ledger cần đối chiếu khi chuyển, không tự cấp lại ngân sách đã dùng bằng cách đổi môi trường.

## Giới hạn hiện tại

Kiểm chứng khởi tạo: Docker build và health check qua; kiểm thử `TestBootstrapEmptyHasNoSampleDataAndCannotResetInstallation` chạy trên database test riêng đã qua. Database mới có 1 school placeholder, 1 admin; subjects/years/classes/students/lessons/documents/assessments đều 0, đúng một audit bootstrap-empty. Đã đăng nhập bằng UI và xác nhận dashboard rỗng. Ảnh riêng: `data/pilot-setup-20261023/empty-school.png`. Phiếu admin và env đều được Git ignore; bản review cũ 5177 vẫn healthy.

Mới khởi tạo local; chưa chạy test tải, chưa chốt snapshot nghiệm thu và chưa chuyển production. Luồng onboarding FE-first/BE legacy còn các giới hạn đã ghi ở docs31/51; không coi môi trường trống là bằng chứng mọi thao tác setup đã nối backend. Không sửa dữ liệu bằng SQL để che các lỗi phát hiện khi chủ sản phẩm thao tác; ghi nhận và sửa gốc để quy trình có thể lặp lại.


## Sidebar parity correction — 23/10

Owner confirmed preview navigation is the approved menu, while newer knowledge changes must remain. Admin now uses one shared `adminNavigation` regardless of preview/authentication: Quản lý học sinh, Khóa học sinh, Cán bộ nhà trường and Học liệu & chương trình. Real staff account/permission and assignment operations remain reachable as tabs inside staff; legacy assignment links highlight the staff entry. Real cohort management is separated from the student intake table, using existing API handlers without copying prototype data. No school data, grants, published sources or AI configuration was changed. Only the pilot-setup API image at 5180 was rebuilt/recreated; old 5177 remains untouched.

Validation: production FE and Docker builds passed; 110 FE tests passed. Browser verified real staff tabs, cohort/student entries, the new KnowledgeWorkspace empty curriculum, Admin preview menu, and mobile drawer selection/close behavior. Desktop1366×768 and mobile390×844 screenshots: ignored `data/pilot-setup-20261023/navigation-desktop.png` and `navigation-mobile.png`; temporary viewport reset. No paid AI or academic/administrative write was exercised.

Remaining: authenticated student intake and school-year/class/staff screens still have older backend-connected workflows. Preview profile-first intake, separate bulk account handover, year-template setup and richer class/staff views are not certified as fully integrated by this menu fix. They require separate implementation/acceptance from docs31–32 before claiming complete preview/production parity. No automatic migration or synthetic setup in the owner database.
