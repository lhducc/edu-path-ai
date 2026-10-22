# Ghi chú tiếp tục phiên làm việc — 19/10/2026

> Historical session notes. Current handoff: [42_REPOSITORY_AND_AGENT_HANDOFF.md](42_REPOSITORY_AND_AGENT_HANDOFF.md). The FE-only/BE-pending statements below describe earlier phases, not current completion. Do not use old process IDs or ports to start another server.

## Checkpoint mới20/10 — setup F3–F8 FE-first

Người dùng đã cho phép triển khai nghiệp vụ setup FE theo docs31. Đã làm nhập/preview hồ sơ, chuyên môn nhân sự trước phân công, xếp lớp đúng khối, xác nhận kết quả lên lớp/lưu ban, sơ đồ lớp, tài khoản và liên kết gia đình. Xem [32_SCHOOL_SETUP_FE_HANDOFF.md](32_SCHOOL_SETUP_FE_HANDOFF.md) để tiếp tục: có hướng dẫn trường trống và fixture40 em (38 lên7,2 lưu6), bằng chứng browser và giới hạn PDF. BE B0–B6 chưa triển khai. Mục “chưa đổi nghiệp vụ” phía dưới là lịch sử trước đợt được cho phép này.

## Yêu cầu mới20/10 — ưu tiên UI, giữ nghiệp vụ để bàn lại

Người dùng không hài lòng UI đợt1; nay chỉ yêu cầu sửa hiển thị, chưa đổi nghiệp vụ/tên menu/checkbox flow. Đã sửa inputCSS gây checkbox46px+padding, kiểm tra20×20; bảng hồ sơ flex có vùng cuộn riêng, phân trang luôn hiện desktop; sidebar chữ/icon lớn, bỏ mô tả nhóm, giữ heading/menu; font/chip/action lớn hơn; chi tiết học sinh có nhãn/ngày dễ đọc. Gradient hồng tím bị từ chối ngay; đã thay trắng/xanh lam–cyan nhẹ. Chi tiết/QA/proof xem đầu doc27.41tests+build passed; BE/DB/provider giữ nguyên, các nhận xét nghiệp vụ cũ không được coi đã nghiệm thu. Các dòng “giữ mô tả sidebar” lịch sử đã bị thay thế bởi yêu cầu bỏ mô tả20/10.

## Đợt1 đã triển khai trên FE — đọc mục này trước lịch sử bên dưới

Người dùng cho triển khai đợt1 rồi yêu cầu tiếp tục tinh chỉnh vì bản đang làm còn sạn. Chi tiết hiện trạng/kiểm chứng/giới hạn tại [27_STAGE_ONE_FRONTEND.md](27_STAGE_ONE_FRONTEND.md). Code mới SchoolSetup/setupModel/setupExport/QuestionBrowser/StageOne.css và tests; prototype-only setup4bước, khóa/profile/account, nhân sự Head riêng/scope khối, ngân hàng filter, composer một câu/preview/reorder/multiline, kết quả trực quan và sổ điểm. Rà browser sửa card bị giãn do CSS cũ, sidebar màn thấp, đổi khối và cuộn kết quả. **41tests + TS/Vite build passed**, BE/schema/provider không đổi. Dev5173 exec21284. Chưa nghiệm thu fullproduction/đợt2; các hạn chế như bulk import/điều chuyển sau xác nhận/quyền chủ nhiệm/công thức điểm giữ mở. Không lặp lại kiểm thử khi chưa có thay đổi/rủi ro mới.

**Xác nhận mới nhất:** người dùng chốt hướng các plan vừa bàn (23/25/26), chưa yêu cầu code lại. Riêng RAG cần giải thích tại sao upload PDF vào ChatGPT có vẻ tự đọc/tìm được; trải nghiệm mong muốn upload một lần rồi tự tra cứu, không thao tác chunk thủ công. Chưa quyết định thay provider hoặc gửi toàn SGK mỗi request; các chi tiết còn mở vẫn giữ mở. Doc26 có mục xác nhận để không nhầm phương án đề xuất với quyết định đã chốt.

## Mainflow brainstorm mới — doc26

Chỉ tài liệu, chưa code: lưu7nhóm feedback tại26_MAINFLOW_DISCOVERY.md; liên kết đầu doc23. Cần giải thích rủi ro chunking/PDF có hình không đồng nghĩa text RAG hiểu hình; bài tự học độc lập, chặng nhỏ/mini quiz+AI đúng nguồn; ngân hàng/chip/filter; editor một câu+lưới+preview và đáp án multiline; thống kê ôn luyện/công nhận nỗ lực tách đánh giá chính thức; kiểm tra thật→cảnh báo có bằng chứng→teacher duyệt lộ trình→đánh giá lại; workspace nhận xét theo lớp không nhiều tab. Các chi tiết là đề xuất chưa tự chốt threshold/chính sách/quyền chủ nhiệm. Doc25 thêm hiệu chỉnh setup khối/lớp cấu hình đa cấp, không hard-code THCS.

## Brainstorm quản trị trường tiếp theo — chưa code

**Bổ sung đã xác nhận:** cho xuất tài khoản+mật khẩu tạm cả lớp để giáo viên bàn giao qua nhóm, không bắt gửi riêng từng em. Không đăng nhập được thì liên hệ giáo viên hỗ trợ reset. Giữ đổi mật khẩu lần đầu; ví dụ mật khẩu chung là bối cảnh, chưa yêu cầu đổi cách sinh mật khẩu. Quyền giáo viên trực tiếp reset chưa chốt, không tự mở quyền. Mục “bàn giao mật khẩu cả lớp chưa chốt” trong đoạn trước đây bên dưới đã được thay thế bằng xác nhận này; xem doc25.

Đã ghi doc25 và liên kết doc23; đánh dấu chênh lệch docs19/20. Yêu cầu: phân trang/search học sinh; khóa riêng; nhập hồ sơ rồi khóa rồi tick xếp lớp; mã và username tự sinh ổn định, onboarding một lần khóa mới; tạo lớp năm mới theo mẫu, gợi ý lớp nguồn có duyệt; card học sinh/chủ nhiệm/bộ môn và PDF lớp; cấp account gia đình tách cán bộ; nhiều phụ huynh/con qua số liên hệ nhưng vẫn xác minh ID/quan hệ; đủ môn theo chương trình khối, chưa có học liệu vẫn hiện. Mẫu mã, bàn giao mật khẩu cả lớp, ngoại lệ lên lớp, số lớp chủ nhiệm và quyền xem liên hệ chưa chốt. Không sửa source/DB/API, không chạy test.

## Feedback mới nhất — chỉ plan

Người dùng yêu cầu lưu kế hoạch, chưa code thêm: sổ điểm ĐGTX/GK/CK/TBM, điểm số thang10 không ghi/10; bỏ ghi chú thiết kế thừa và rà tương tự toàn UI; tái bố cục kết quả ôn luyện; sidebar tham khảo ảnh nhưng giữ grouping/mô tả EduPath. Head dùng tài khoản riêng với giáo viên, scope môn×khối (toàn6–9 hoặc khối được cấp), kho môn→khối. Đã đánh dấu doc20 bị thay thế phần scope; hiện form phân công còn cho chọn tài khoản và Head chỉ có môn. Nội dung đầy đủ ở đầu doc23. Chưa chốt công thức điểm hoặc chuyển đổi tài khoản nhiều role; tách feature Head còn chờ brainstorm. Chỉ tài liệu thay đổi, không test lại/source/DB/API.

## Mới nhất: frontend tương tác đã triển khai local

Kiểm chứng cuối: 35 FE tests + TS/Vite build passed sau sửa HTML method-note (details không nằm trong p), lọc lộ trình theo đúng học sinh/duyệt và đơn giản hóa class detail. Parent mở lại không có console error mới, năm cũ không lẫn nhận xét hiện tại; tên lớp hiện tại đúng. Viewport reset, Student preview tab4 giữ deliverable. Ảnh update-report.png bổ sung. Không cập nhật Docker image; dev Vite5173 vẫn là bản review mới.

Người dùng đã yêu cầu bắt đầu code ngày19/10. Đã triển khai đợt FE-first, chi tiết `docs/24_INTERACTIVE_FRONTEND.md`. Các đoạn “chưa code/chờ prompt” phía dưới là lịch sử brainstorm. Không BE/schema/migration mới, không Go/security-policy changes hay API DeepSeek/Gemini thật. 35 FE tests + TS/Vite build passed; Docker build không chạy được do engine chưa bật, không cập nhật8080/không HTTP smoke.

Dev server **localhost5173**, URL **http://localhost:5173/?preview=1**; login mẫu thêm `&screen=login`. Vite chạy loopback, exec session86967 có thể còn chạy; kiểm tra trước khi tạo tiến trình mới. Prototype transport trong bộ nhớ, cùng tab đổi role giữ dữ liệu; reload/reset xóa mẫu. API chưa mô phỏng báo lỗi không fall-through fetch; SSE trong prototype đổi polling local. Không cần đăng nhập thật hoặc BE.

Source mới: `prototype.ts`, `prototype.test.ts`, `QuizWorkspace.tsx`, `Refinement.css`; api.ts có local transport, main.tsx bật theo query. App dùng cùng shell cho prototype/live; thêm lớp bộ môn, quiz/catalog/composer/giao lớp, parent report, budget mẫu; các route live cũ giữ backend hiện có. Components thêm SearchSelect, School/LMS có tìm tên/mã; Workspace thêm confirm thu bài và ctx.prototype polling; Exam tương tự. Login/viewport/theme/căn hàng đã chỉnh; asset mới `edupath-robot-cutout.png` nền alpha sinh qua Imagegen, original giữ nguyên, prompt sibling lưu provenance.

Browser đã thử quiz→nộp→teacher lượt tăng, soạn từ bank→review/lưu→mở phòng ngay, nhập mã/chờ/start/trở lại/nộp và chưa tự release; tạo lớp/chương trình, tìm phân công, teacher lớp→roster, Head nguồn, Parent report. Login1280×720/1366×768 vừa body; StudentHome và nhập mã1280×720 không cuộn thừa; quiz390px sửa tràn radio và AI helper gọn. Proof update-* trong docs/screenshots. Bản này chưa parser/AI thật hoặc mainflow production hoàn tất; mastery fixture chưa tự cập nhật theo phiên prototype, reassessment còn thiếu. Quyền chủ nhiệm/nhóm điểm/chuyển năm theo backlog; không tự quyết định thêm.

Khi tiếp tục: lấy feedback UI/flow và hoàn thiện thiếu sót trước nối BE cho setup+mainflow thật; không coi mock là nghiệm thu AI/permission backend. Không test/build lặp khi source không đổi. Không Git init/commit, agents/automation/goal.

## Feedback mới: chỉ lập kế hoạch, chưa triển khai

Feedback tiếp: đồng bộ theme blue/cyan, gỡ xanh lá trang trí còn sót ở badge số bài/icon lộ trình/progress khi không mang ý nghĩa trạng thái. Giữ màu trạng thái có nghĩa. Ý tưởng optional trang trí theo môn (ký hiệu/dụng cụ, chuyển động nhẹ nếu hợp lý) đã ghi doc23; không làm rối/overflow hoặc chặn setup/mainflow. Chưa code/asset/animation.

Feedback UI mới: căn tiêu đề ngang cấp và mép trên card cùng hàng (ảnh StudentHome Bài học/Theo dõi đang lệch), spacing/padding/icon nhất quán. Cân thị giác hai cột nhưng không ép chiều cao hay lấp khoảng trống bằng nội dung thừa. Checklist bổ sung doc23, áp dụng toàn role trong đợt UI/viewport sau; hiện chỉ lưu, không code.

Viewport đã được người dùng xác nhận: trang ngắn phải vừa khung thực tế, hết cuộn dọc thừa; bảng cuộn vùng dữ liệu khi phù hợp, nội dung dài/mobile/zoom vẫn cuộn cần thiết, không giấu overflow để cắt nội dung. Khi người dùng prompt sau khi hạn mức phục hồi, rà soát **toàn bộ UI các role**, login/sidebar/modal/editor/thi và desktop thấp/mobile theo checklist doc23. Không tự chạy khi limit reset. Hiện chỉ lưu tài liệu, chưa code/QA mới.

**Hiệu chỉnh ưu tiên mới nhất:** setup trước mainflow chỉ là chuẩn bị trường/năm/lớp/chương trình/tài khoản/phân công/nguồn SGK cần cho kịch bản thật. Không đồng nghĩa hoàn thiện mọi CRUD nền. Soạn/thi/phân tích/lộ trình/AI/đánh giá lại là mainflow; bộ đề tái sử dụng nhiều năm là ví dụ luồng phụ có thể khai thác sau. Các yêu cầu lâu dài vẫn lưu nhưng không chặn demo nếu chưa cần. Mục này thay thế diễn giải “nền” rộng phía dưới; doc23 đã sửa. Chưa triển khai.

Ưu tiên mới nhất: làm nền nghiệp vụ/CRUD mượt đủ hỗ trợ mainflow, rồi hoàn thành mainflow thật để đi thi, tối ưu technical sâu sau. Tạm hoãn brainstorm deep technical, không mở rộng nền vô hạn hoặc coi mock là mainflow hoàn tất. Vòng giá trị vẫn SGK duyệt → tự học/đánh giá → phân tích → lộ trình giáo viên duyệt → AI hỗ trợ → đánh giá lại/tiến bộ. Không hoãn quyền/bảo mật/AI grounded/budget. Đã ghi đầu doc23; chưa có deadline thi, chưa prompt triển khai mới.

Xác nhận mới nhất đã ghi doc23: chọn nguồn câu với mặc định ngân hàng + AI bổ sung (có chỉ ngân hàng/tạo mới AI), xem phần thiếu và xác nhận trước gọi AI. Tách “Ngừng nhận người mới” (người đang làm tiếp tục) và “Kết thúc và thu bài ngay” (xác nhận, báo số đang làm, thu đáp án đã lưu). Không tự công bố điểm. Ghi chú chưa chốt hai điểm này ở các đoạn dưới là lịch sử; các chi tiết reconnect/mở lại/ưu tiên lịch vẫn mở. Chưa code.

Brainstorm tiếp: đã đồng ý câu mới riêng giáo viên → gửi tổ trưởng duyệt để vào ngân hàng bộ môn; bộ đề lâu dài dùng lại/copy, chọn ôn tập/kiểm tra khi sử dụng, mở ngay không bắt đặt lịch trước. Yêu cầu điều khiển mở/đóng thủ công. Đóng nhận mới và kết thúc bài đang làm chưa chốt; cần hỏi rõ, không ghi mặc định auto-submit/hủy bài. Cách lấy ngân hàng+AI đang đề xuất, chưa được duyệt. Chi tiết cuối doc23; chỉ tài liệu, không code.

Hiệu chỉnh mới nhất: tạo đề không chọn môn tùy ý. Hệ thống lấy môn từ phân công/ngữ cảnh giáo viên, hiển thị readonly; khối trong phạm vi được dạy. Đã ghi doc23; chưa sửa code. Trường hợp giáo viên nhiều môn chưa tự chốt cơ chế chuyển ngữ cảnh.

Cập nhật brainstorm mới nhất tại cuối doc23: đã chốt Admin kết thúc năm, chuyển năm đề xuất lớp đích rồi điều chỉnh/xem trước/xác nhận. Soạn đề dùng chung kiểm tra/ôn tập với Word chuẩn + AI review, AI theo phạm vi/phân bố mức độ, cấu hình từng bài, ngân hàng và thủ công. Bộ đề riêng giáo viên tái sử dụng nhiều năm, giao lớp sau, bắt buộc cùng khối/môn/phân công. Ngân hàng bộ môn được yêu cầu, nhưng quyền chia sẻ/duyệt và chiến lược tự lấy chưa chốt. Chưa triển khai; tiếp tục hỏi làm rõ các điểm này.

Đã cập nhật thông tin vào dự án theo yêu cầu tiếp theo của người dùng: doc23 lưu toàn bộ feedback/kế hoạch/điểm mở, README bổ sung chỉ mục docs18–23 và trạng thái planning. Bước kế tiếp là cùng người dùng brainstorm, không tự triển khai hoặc coi hạn mức reset là lệnh chạy.

Người dùng còn 13% hạn mức, muốn brainstorm trước và chỉ triển khai khi prompt sau. Feedback/đề xuất/lộ trình ở `docs/23_FRONTEND_DISCOVERY_PLAN.md`. Ưu tiên prototype FE tương tác độc lập BE, thống nhất quiz ôn luyện do giáo viên phát hành, phân biệt lớp chủ nhiệm/bộ môn, học sinh nằm trong lớp, sổ liên lạc nhiều môn và import Word/Excel dễ dùng. Login/shell/asset/viewport cần tinh chỉnh. Chưa ngắt container BE, sửa source, sinh asset hoặc gọi AI. Các đề xuất role sau login/quyền chủ nhiệm/chính sách quiz/cột điểm chưa tự coi là được duyệt. Chờ trao đổi hoặc prompt triển khai mới, không tự chạy khi hạn mức reset.

## Đã tiếp tục và hoàn tất đợt task-first UX local — 17/10

Người dùng đã prompt tiếp tục. Đợt FE ở docs/22 đã kiểm tra và bàn giao local; phần TẠM DỪNG bên dưới là lịch sử. 26 FE tests, TypeScript/Vite, Docker build và HTTP smoke cuối passed; API/DB/worker healthy. Source cuối sửa nhãn bảng JSX Fragment, cách nút bảng lớp mobile, tiêu đề modal lặp, mô tả curriculum. Không BE/schema/API mới, không dữ liệu học vụ mới, không AI live/public deploy.

Browser preview đã kiểm tra các màn chính Student/Teacher/Head/Parent/Admin, gồm mobile390px, bảng lớp có nhãn, hai thao tác parent và modal, Admin Vận hành thu/mở/compact, Teacher page editor, Head curriculum/upload/review/archive confirm hủy, Parent công thức mở xem. Proof task-first-* trong docs/screenshots; viewport reset và Student preview giữ làm deliverable. Không coi là QA mọi workflow. Giới hạn còn lại: điện thoại thật, multi-child API thật, SGK/provider thật, autosave chung; FamilyContext chưa có danh mục môn enrollment đầy đủ. Quyết định học vụ chưa chốt giữ mở. Chi tiết docs/22.

Lần sau bắt đầu từ phản hồi UI mới của người dùng hoặc công việc họ chọn; không tự chạy lại test rộng/build khi source không đổi và không có lỗi mới.

## TẠM DỪNG THEO YÊU CẦU NGƯỜI DÙNG — 17/10, đợt task-first UX đang dở

Người dùng đi ăn và yêu cầu **chỉ tiếp tục khi họ prompt lại**. Không tự chạy tiếp, không automation. Đợt đang làm áp dụng tám nhận xét UX đã được duyệt; quyết định ở `docs/22_TASK_FIRST_UX.md`. Chỉ FE; BE/schema/API/quyền không đổi.

Đã sửa source: StudentHome ưu tiên lộ trình ASSIGNED/IN_PROGRESS/REASSESSMENT hoặc bài có học liệu; bỏ banner/shortcut lặp, bottom nav có Lộ trình. StaffOverview bỏ slogan/banner, lấy knowledge thật cho Head để hiện việc chờ review/lỗi, Teacher có phòng đang mở/đề nháp và đường vào học sinh; Admin bỏ welcome lớn. Sidebar nhóm không giãn đều; Teacher một điểm vào Học liệu, Head có route curriculum riêng; Admin Học sinh & gia đình (StudentRegistry) gom Intake và parent linking. Bộ lọc grade Student/Teacher một khối thành text. Parent có FamilyContext chọn con liên kết, đọc enrollment/gradebook qua API có sẵn; môn lựa chọn dựa kết quả đã công bố, không danh mục trường; không giả bộ lọc năm cho profile. ParentHome ưu tiên kết quả/lời nhắn, formula chuyển vào details. Profile có guard response cũ khi đổi học sinh. Soạn đề/review nguồn dùng WorkEditor dạng trang, upload là nút; archive có xác nhận và giữ modal nếu lỗi. Font/bóng secondary giảm, bảng mobile dạng bản ghi có nhãn; minh họa lặp đã bỏ khỏi home/map, login giữ asset gốc và feather edge.

Files mới: `FamilyContext.tsx`, `StudentRegistry.tsx`, `TaskWorkspace.css`, `TaskWorkspace.test.tsx`, doc22. Components thêm ResponsiveTable/WorkEditor. Cần chú ý **không làm mất** hai thao tác phụ huynh: cấp tài khoản mới và liên kết tài khoản đã có; bản source cuối có cả hai trong registry, cấp mới trong modal có busy guard. Navgroup Vận hành của Admin đang đổi thành details thu/mở, có icon khi sidebar compact; media chiều cao thấp giảm spacing.

Kiểm chứng đến lúc pause: **26 FE tests passed** (lần cuối 11:39; bổ sung test fragment trong table và giữ các thao tác parent). Các build trước đã pass; npm build và Docker build mới nhất được khởi động trước pause, trạng thái cuối xem output phiên khi tiếp tục, không tự coi image đã cập nhật. Hai exec session khi pause: 98910 (npm test/build), 11425 (Docker build); đã gửi Ctrl+C khi dừng, nếu đã hoàn tất thì tool trả output kết thúc. Không còn yêu cầu chạy chúng tiếp.

Local **đang phục vụ image trung gian**, từ lần build trước các sửa cuối. Browser preview tab5 localhost8080/?preview=1. Đã xem Student desktop sạch hơn; Head overview/curriculum; Parent overview; Teacher tạo đề dạng trang. Đã kiểm tra bảng lớp ở 390px không tràn ngang nhưng **phát hiện nhãn bị mất** do JSX Fragment trong td/th. Source đã sửa ResponsiveTable flatten Fragment và test nested fragment pass; **chưa kiểm tra lại fix trên browser/image cuối**. Viewport browser hiện có thể vẫn override390x844; cần reset khi xong QA. Chưa ghi ảnh bàn giao mới của đợt này; ảnh education-* hiện là mốc cũ.

Khi được prompt tiếp tục: đọc doc22/source hiện tại, xác nhận build image cuối; chỉ build lại nếu chưa xong hoặc source đổi. Up API/worker local bằng image cuối. QA ưu tiên: mobile table có đúng data-label khi dùng Fragment và các nút còn truy cập; Student mobile lộ trình/khối text; Admin nav Vận hành và registry cả hai parent actions; Head curriculum/upload/archive confirmation; Teacher page editor; Parent context/formula details. Sau đó smoke-local, cập nhật doc22/16 và checkpoint, chụp ảnh proof. Không chạy lại Go suite khi BE không đổi. Không mutate dữ liệu lớp thật, gọi AI live hoặc public deploy. Chưa thêm art variants/asset mới; chưa có autosave draft chung.

Không coi toàn bộ đợt UI hoàn tất ở mốc này. Chính sách học vụ chưa chốt vẫn mở. Chờ prompt mới của người dùng.

## Mốc mới nhất: typography / preview / sidebar / 2D

Đã thực hiện nhận xét tiếp theo: bỏ dải preview, chuyển đổi role trong disclosure trên topbar (mobile icon); sidebar nhóm theo actor kèm mô tả; font Nunito self-host có OFL; CTA cyan bo13px bóng4px theo computed style Học Lực. Artwork robot và học sinh chuyển soft 2D, dùng `edupath-robot-soft-2d.png`, không cú, không anime nét cứng. Login/home/map dùng cùng asset; palette navy/cyan/sky và sửa chữ trắng trên nền sáng. Modal chương trình lớp thành lưới desktop/một cột mobile. Không BE/schema/API mới.

20 FE tests + TS/Vite + Docker build passed. Browser localhost8080 hoạt động lại sau reload: xem Student desktop, menu role→Admin, lớp→curriculum dialog, drawer/Student390px không overflow ngang, login desktop. Các bằng chứng mới và giới hạn tại đầu docs/21. Không suy ra toàn bộ sản phẩm đã QA; còn điện thoại thật, toàn bộ role/workflow và sách/provider thật. Mốc browser bị chặn ở phần dưới là lịch sử.

## Đợt frontend mới — 17/10

Người dùng chuyển ưu tiên sang frontend first: sidebar dễ dùng, viewport gọn, quản lý bằng bảng + modal, artwork giáo dục và **robot AI riêng**, không sao chép cú của Học Lực. Đã triển khai shell/style `Workspace.css`, Modal/FormLauncher/FeedbackContext dùng chung, chuyển các form và danh sách chính. Chi tiết phạm vi và QA còn thiếu ở `docs/21_FRONTEND_WORKSPACE_REVISION.md`. Backend/schema không đổi.

17 FE tests, TS/Vite build và Docker build cuối passed. Image local đã chứa artwork robot `src/fe/public/assets/edupath-robot-team.png`; các bản cú thử đã gỡ. Docker registry timeout lần đầu, build lại thành công. Vite tạm đã tắt. Browser gặp timeout rồi policy chặn trang lỗi khi mở dev server; chưa xác nhận trực quan bản UI mới sau build. Không dùng ảnh cũ làm bằng chứng. Ưu tiên tiếp theo: browser QA desktop/mobile, modal/focus/Escape/overflow và sửa lỗi thực tế nếu có; không mở rộng backend trước khi chốt giao diện.

## Cập nhật mới nhất: nhập học theo lớp, tổ trưởng theo môn

Hiệu chỉnh theo yêu cầu người dùng: hệ thống phục vụ toàn trường; khối 6/Tin học chỉ là cấu hình demo. Quyết định và hướng dẫn vận hành ở `docs/20_CLASS_CURRICULUM_AND_STAFF_SCOPE.md`, thay thế phần chọn môn khi nhập học/chuyển lớp ở tài liệu 19.

Migration **010 đã áp dụng local ngày 16/10**. Học sinh nhận môn từ enrollment hiện tại × chương trình lớp; chuyển lớp nhận chương trình lớp đích. Admin cấu hình tại **Lớp học → Chương trình môn học**. Tổ trưởng là phạm vi môn toàn trường, Admin/Parent là vai trò trường; không cần lớp/môn giả. Quyền được đọc thống nhất qua `effective_assignments`, có audit và thu hồi JWT khi thay đổi. Không sửa migration đã áp dụng. Backup trước 010: `data/backups/pre-class-scope-6b06450600734e599da190dd0fc36795/database.dump` (99.307 bytes, chưa restore rehearsal).

UI nhập học/chuyển lớp đã bỏ chọn môn. Tổ trưởng chỉ có Tổng quan, Quản lý tri thức, Chương trình học; một môn hiển thị tên cố định, nhiều môn chỉ chọn môn được giao, giữ bộ lọc khối. Không hiển thị danh mục khám phá môn hoặc tiến độ cá nhân của học sinh. Form nhân sự: giáo viên lớp+môn, tổ trưởng chỉ môn, Admin không có scope học vụ; học sinh/phụ huynh cấp qua luồng riêng.

Kiểm thử bản sửa ngày **16/10**: **37 top-level Go tests**, **15 FE tests**, Go vet, TS/Vite build và Docker build passed. Có negative cases về quyền lớp/môn rỗng, liên trường, tổ trưởng, thay chương trình và chuyển lớp. 40 save/submit đồng thời qua service passed 0,6302361 giây; không phải benchmark HTTP/production. HTTP smoke sau migration 010 passed. Preview desktop đã kiểm tra tổ trưởng, nhập học không chọn môn và danh sách lớp; ảnh `docs/screenshots/subject-head-scope.jpg`, `docs/screenshots/intake-class-only.jpg`.

Tiếp tục ngày **17/10**: đã khởi động lại Compose local bằng image hiện có; API/DB/worker báo healthy. HTTP smoke chạy lại passed health, Admin login/overview, HttpOnly JWT, admin/intake collections, billing validation, bảo vệ file riêng và logout. Không thay source code hoặc chạy lại toàn bộ tests khi chưa có thay đổi. Không AI live, public deploy hay dữ liệu học sinh mới.

QA còn thiếu của đợt hiệu chỉnh: mở dialog chương trình lớp, chuyển vai trò trong form nhân sự và xem responsive các form vừa sửa. Browser policy chặn truy cập tab khi tiếp tục 17/10; đã dừng thao tác browser, không tìm cách vượt chặn. Không ghi nhận các mục đó là đã kiểm tra. Khi browser cho phép truy cập lại, tiếp tục QA các mục này; chỉ sửa và chạy kiểm tra liên quan nếu phát hiện lỗi. Ảnh `lms-onboarding.jpg` cũ có trường chọn môn, không dùng làm bằng chứng giao diện hiện tại.

Các phần sau là lịch sử; mốc migration/test mới nhất là phần này. Những chính sách học vụ chưa chốt vẫn giữ mở.

## Cập nhật mới nhất: luồng LMS xuyên suốt

Người dùng đã xác nhận triển khai nội dung trao đổi BA: khóa/mã học sinh/tài khoản bền vững, mật khẩu tạm riêng bắt đổi lần đầu, Admin xác minh phụ huynh, sổ điểm công bố có kiểm soát, ngân hàng câu hỏi phục vụ ôn luyện và kiểm tra, UI giáo viên chỉ có môn được giao. Chi tiết quyết định và cách dùng ở `docs/19_LIFELONG_LMS_WORKFLOWS.md`.

Đã thêm migrations **008–009**, áp dụng local sau backup `data/backups/pre-lms-8c5001af296f4baf949877035d82f7f5/database.dump` (73.142 bytes, chưa restore rehearsal). Domain/API mới: cohorts, student_profiles, enrollment history/transfer, first-password gate/reset, parent provisioning, immutable question bank versions, practice snapshots/history, gradebook drafts/publication/revisions, atomic score import. Student username mới `hs.<khóa>.<mã>`, bảo toàn số 0 đầu; credentials chỉ trả về lần cấp/reset. Existing accounts không bị ép đổi hồi tố hoặc tự gán khóa.

FE mới trong `src/fe/src/features/learning/LMS.tsx`, kết nối App/School/Teacher: Khóa & nhập học, cấp phụ huynh, đổi mật khẩu, ngân hàng, ôn luyện, sổ điểm/liên lạc. Học sinh có Ôn luyện và Kiểm tra trên thanh mobile chính; giáo viên một môn không có dropdown môn; gia đình xem sổ liên lạc xuyên năm không dùng header môn/khối hiện tại để gây nhầm scope.

Kiểm chứng cuối: **34 Go tests**, **11 FE tests**, Go vet, TS/Vite build, Docker build passed. HTTP first-login boundary dùng DB test riêng; test helper chuẩn bị pgvector ở public trước các package song song. HTTP smoke trên app thật passed gồm GET admin/intake. API/DB healthy, worker chạy. Preview desktop mới và parent mobile390px được rà soát; không nhập học thật hoặc sinh điểm giả trong app DB. Không AI live/public deploy/dependency mới.

Giới hạn rõ ràng: ngân hàng upload một câu JSON vào bản xem trước (chưa bulk/Word/PDF); bảng điểm TSV/TXT hoặc paste tab với preview/atomic confirm; practice chưa autosave đáp án trước nộp; legacy student profile chưa có công cụ bulk bổ sung mã/khóa; điểm nhập ngoài chưa vào AI parent summary. Chưa tự chốt công thức điểm học kỳ, chấm lại/vắng thi, promotion, teacher historical access hay parent self-pairing. Cần dữ liệu SGK/provider và mobile thật để nghiệm thu. Không chạy lại test rộng nếu không có thay đổi hoặc lỗi mới.

Các phần bên dưới lưu lại mốc hoàn thành trước mở rộng LMS; số migration/test mới nhất là ở phần cập nhật này.

## Phạm vi đã chốt

- Tiếp tục bằng tiếng Việt. Chỉ phát triển và kiểm thử **local/dev**; không public deploy, mua hosting hoặc gọi API có phí.
- Xây EduPath như sản phẩm trường học theo đặc tả, bảo mật/phân quyền/database/API nghiêm túc. Khối 6 môn Tin học là phạm vi cấu hình và nội dung demo, không phải giới hạn cứng của ứng dụng.
- Go, PostgreSQL/pgvector; React + TypeScript + Vite là web responsive, không React Native. Source tại src/be và src/fe.
- SGK Tin học 6 — Kết nối tri thức với cuộc sống. Chưa nhận PDF/edition chính thức; không bịa sách hoặc học lực thật.
- Gemini embeddings, DeepSeek generation qua abstraction; cùng model embedding cho nguồn và truy vấn. Ngân sách AI 100.000đ/đợt demo, hosting riêng; trần nội bộ mặc định USD 2.50, không tự refill/reset.
- JWT HttpOnly, tài khoản Admin cấp, liên kết phụ huynh rõ ràng. Không vào thi muộn; giáo viên bắt đầu/công bố kết quả; AI chặn trong bài thi đang làm.
- Mastery deterministic earned/possible theo KnowledgeUnit, có số bằng chứng và phiên bản công thức; ngưỡng yếu/mạnh chưa chốt.

## Đã hoàn thiện trong đợt này

- Dashboard Admin thực: tổng quan, năm học, lớp khối 6–9, danh mục môn, tài khoản/tìm kiếm/phân trang/chi tiết, đổi tên/khóa mở, phân công, liên kết phụ huynh, tên trường, trạng thái học liệu, ngân sách và audit.
- Tách bố cục theo vai trò. Giáo viên có overview riêng, đề/phòng kiểm tra riêng, danh sách học sinh có tìm kiếm/lọc lớp/phân trang → chi tiết hỗ trợ. Tổ trưởng có overview và các khu vực nguồn/tải lên/chương trình. Phụ huynh có một tiêu đề trang và dữ liệu theo con liên kết. Học sinh có danh mục môn và bài thi tập trung trên mobile.
- Chuyển vai trò theo phân công thật; môn/khối đang chọn truyền qua HTTP/SSE. Context không thay thế authorization.
- Môn là danh mục dùng chung trong trường; khối gắn lớp, chương trình, nguồn, snapshot đề, hồ sơ/lộ trình/nhận xét/AI. Không thêm grade vào bảng subjects. Tổ trưởng sở hữu toàn bộ khối của môn được giao.
- Luồng tri thức/RAG/đánh giá/hồ sơ/lộ trình/AI tách theo môn/khối. Metadata được sửa trước xuất bản, không sửa ngầm nguồn đã publish/đang process. Analytics theo câu lấy từ attempts đã chấm.
- Ràng buộc FK cùng trường cho phân công, phụ huynh, lớp/năm học, tác giả/nguồn/lộ trình; bảo vệ lịch sử lớp và thu hồi JWT khi quyền thay đổi. Migrations 006–007 đã áp dụng local, không sửa migration đã áp dụng.
- Worker hết giờ thi là thao tác system có audit, vẫn chấm khi giáo viên bị khóa, không tự công bố điểm/đáp án. Job tài liệu mất quyền chuyển failed có audit; retry ghi nhận người yêu cầu mới.
- Local Compose vẫn bind loopback, có memory/PID/CPU limits. Không dùng production override.

## Kiểm chứng cuối — 16/10/2026

- 28 top-level Go tests passed, gồm PostgreSQL integration schemas tạm; full value-loop có subtest TIN6/khối6, TOAN6/khối6, TIN6/khối7. Các dữ liệu này chỉ là fixtures trong test DB, không seed sang DB ứng dụng.
- 40 học sinh save+submit đồng thời qua service passed 0.491 giây; không phải benchmark HTTP/Internet hay cam kết chịu tải production.
- go vet passed; 7 FE tests passed; TypeScript/Vite build và Docker build passed. Không đổi dependency, không chạy audit mới ở đợt này.
- Backup DB trước migration: data/backups/pre-subject-0ed4718fc076441aa1a638e7b8037c92/database.dump (60.764 byte). Chưa rehearsal restore.
- HTTP smoke thật passed: health, Admin login/HttpOnly, school overview/admin collections, billing validation, không lộ file riêng, logout/revocation. Smoke đăng xuất bootstrap Admin và thu hồi JWT khác của tài khoản đó.
- UI preview desktop: Admin search/detail, dashboard, teacher lọc lớp → hỗ trợ cá nhân, Head governance, Parent không lặp h1. Student 390px/exam360px không tràn ngang trang, chọn đáp án và xác nhận nộp hoạt động. Screenshots trong docs/screenshots là dữ liệu tổng hợp minh họa.
- API/DB healthy, worker chạy; không thấy lỗi ở log khởi động. Không gọi AI live, nhập sách thật hay public deploy.

## Local khi bàn giao

- E:\EduPath; chưa có Git repository, không tự init/commit/PR.
- Docker Compose dùng edupath-app:local, http://localhost:8080, preview http://localhost:8080/?preview=1.
- PostgreSQL/pgvector app DB edupath, test DB edupath_test; volumes edupath_postgres và edupath_uploads. Không chạy down -v.
- .env riêng chứa secrets local; không in vào tool output/chat. API keys còn trống. Không seed tài khoản học sinh/số liệu giả vào DB ứng dụng để làm đẹp dashboard.
- Browser preview được giữ làm deliverable; viewport override reset sau QA. Kiểm tra tab/container trước khi tạo tiến trình mới.
- Không subagent, automation hay goal được tạo.

## Việc còn cần làm để nghiệm thu sản phẩm

1. Nhập đúng PDF/edition, xử lý/map bài/KnowledgeUnit, tổ trưởng kiểm tra và publish. Kiểm chứng bảng/hình, tiếng Việt, retrieval/citation trên sách thật; OCR nâng cao vẫn chưa quyết định.
2. Khi được cho phép, cấu hình provider keys riêng, kiểm chứng chất lượng AI và hóa đơn trong hạn mức. Adapter/fake integration không thay thế kiểm chứng API live.
3. Nghiệm thu liên vai trò trên dữ liệu lớp thật, Android Chrome/iOS Safari thật và mạng chập chờn với bài nhiều câu. Không offline exam; đáp án chưa ACK không đảm bảo sống qua OS kill/reload.
4. Rà soát coverage theo đặc tả trước khi gọi toàn bộ MVP hoàn tất. Không tự mở rộng sang ERP/timetable, notifications, automatic promotion hoặc bịa ngưỡng mastery.
5. Hosting/HTTPS/backup ngoài máy/restore vận hành chỉ thực hiện khi người dùng mở lại phạm vi triển khai; hiện tại dừng ở local.

Tài liệu quyết định: docs/14_OPEN_DECISIONS.md, docs/15_IMPLEMENTATION_DECISIONS.md, docs/18_UX_AND_SCHOOL_SCOPE.md. Bằng chứng kiểm thử: docs/16_DEPLOYMENT_AND_VERIFICATION.md. Không chạy lại toàn bộ test nếu không có thay đổi/lỗi mới.
# Bổ sung UI ôn luyện20/10

Chốt mới nhất: tất cả UI làm quiz phải dùng QuizTakingTemplate; hiện đã nối prototype practice, Exam, Practice API cũ. Module mini/path/self-study có biến thể template sẵn, chưa tạo workflow mới. Exam chỉ mascot + lời động viên cố định + AI locked, không mount chat; server ai.go vốn có ACTIVE_ASSESSMENT guard.50FE tests/11files + build passed. Proof ui-shared-exam-ai-locked.png. Mini quiz thật, RAG chat thật, API Go clear answer và native F11 vẫn chưa được nghiệm thu.

Mới nhất: chat Trợ lí AI với robot SVG, xưng mình–bạn, context từng câu, chat scroll cố định. Focus viewport/fullscreen có fallback; Keyboard Lock chỉ yêu cầu F11 khi được hỗ trợ/cấp quyền, Esc vẫn dùng được, chưa thử native trong IAB. Mobile câu hỏi trước/chat sau, lưới ẩn mở bằng nút Lưới câu; icon clear/flag44×44. Bỏ chọn giữ cờ, ô lưới hiện cờ; desktop cap60 sau đó scroll. Hai card/footer/input+send đã đo thẳng hàng.47tests passed/build đạt. Prototype đầy đủ; clear Exam trên API Go thật chưa có contract nên chưa bật. Xem docs27/28 và proof mobile/chat mới.

Quy tắc thị giác bền vững: docs28_UI_VISUAL_RULES.md được dẫn chiếu bắt buộc trong AGENTS/docs12. Modal thoát/nộp gọn480px, nhóm nút căn phải theo thứ tự secondary→primary. Header bỏ dòng phụ, căn giữa với mũi tên. Xác nhận nộp có Quay lại làm bài, browser kiểm tra giữ2/2 đáp án; screenshot ui-practice-submit-confirm.png. Build đạt; chưa mở rộng chặn thoát sang sidebar/đóng tab.

Ôn luyện mỗi màn một câu, lưới nhảy câu/trước/sau giữ đáp án, AI mẫu hiển thị câu đang mở và reset hint khi chuyển. Exam đã có lưới/một câu, không mở AI trong kiểm tra. Header ôn gọn, desktop không cuộn trang làm bài; câu dài/AI cuộn nội bộ, nút nộp luôn hiện; mobile cuộn tự nhiên. Kết quả tổng kết bên phải desktop. Search/card cách24px desktop/16px mobile. Xem docs27 và screenshot ui-practice-one-question.png. Chưa nối AI thật hoặc đổi nghiệp vụ.

