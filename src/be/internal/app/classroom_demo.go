package app

import (
	"context"
	"fmt"
	"strings"

	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
)

type demoQuestion struct {
	stem        string
	choices     []string
	correct     int
	explanation string
	unit        string
}

// ClassroomDemoQuestions are hand-authored fixtures, not AI output or official exam material.
func ClassroomDemoQuestions(test bool) []domain.Question {
	items := []demoQuestion{
		{"Thiết bị nào dùng để nhập văn bản vào máy tính?", []string{"Bàn phím", "Màn hình", "Loa", "Máy in"}, 0, "Bàn phím là thiết bị nhập, dùng để đưa kí tự vào máy tính.", "devices"},
		{"Thiết bị nào hiển thị kết quả xử lí của máy tính?", []string{"Chuột", "Bàn phím", "Màn hình", "Máy quét"}, 2, "Màn hình là thiết bị xuất thông tin.", "devices"},
		{"Chuột máy tính thường dùng để làm gì?", []string{"In tài liệu", "Điều khiển con trỏ và chọn đối tượng", "Phát âm thanh", "Cấp điện cho máy tính"}, 1, "Chuột giúp điều khiển con trỏ và thực hiện thao tác chọn.", "devices"},
		{"Máy in thuộc nhóm thiết bị nào?", []string{"Thiết bị nhập", "Thiết bị lưu trữ", "Thiết bị xuất", "Thiết bị mạng"}, 2, "Máy in đưa kết quả ra giấy nên là thiết bị xuất.", "devices"},
		{"Thiết bị nào thích hợp để lưu và mang tệp sang máy tính khác?", []string{"Loa", "Màn hình", "Chuột", "USB lưu trữ"}, 3, "USB lưu trữ có thể chứa tệp và kết nối với các máy tính khác.", "devices"},
		{"Một tệp ảnh thường chứa loại dữ liệu nào?", []string{"Hình ảnh", "Chỉ âm thanh", "Chỉ số điện thoại", "Luôn là chương trình máy tính"}, 0, "Ảnh là một dạng biểu diễn dữ liệu bằng hình ảnh.", "data"},
		{"Máy tính thực hiện việc nào khi tính tổng hai số?", []string{"Chỉ lưu trữ", "Xử lí dữ liệu", "Chỉ xuất âm thanh", "Không dùng dữ liệu"}, 1, "Tính toán là xử lí dữ liệu đầu vào để tạo kết quả.", "data"},
		{"Ví dụ nào là thao tác lưu trữ thông tin?", []string{"Nhìn lên bảng", "Nghe tiếng chuông", "Gõ phép tính chưa lưu", "Lưu bài viết thành tệp"}, 3, "Lưu tệp giúp giữ thông tin để sử dụng sau.", "data"},
		{"Thông tin dự báo trời mưa giúp em quyết định điều gì?", []string{"Mang áo mưa khi ra ngoài", "Xóa mọi tệp trong máy", "Chia sẻ mật khẩu", "Tắt tất cả thiết bị mạng"}, 0, "Thông tin có thể hỗ trợ con người ra quyết định phù hợp.", "data"},
		{"Trong thao tác nhập hai số rồi nhận tổng, hai số ban đầu là gì?", []string{"Thiết bị xuất", "Dữ liệu đầu vào", "Kết quả xử lí", "Đường truyền mạng"}, 1, "Dữ liệu đầu vào được máy tính xử lí thành kết quả.", "data"},
		{"Em nên xử lí thế nào khi người lạ xin mật khẩu tài khoản?", []string{"Gửi ngay", "Đăng lên nhóm lớp", "Giữ kín và báo người lớn khi cần", "Dùng mật khẩu của bạn khác"}, 2, "Mật khẩu cần được giữ bí mật để bảo vệ tài khoản.", "safety"},
		{"Mật khẩu nào sau đây khó đoán hơn?", []string{"12345678", "abcdefgh", "11111111", "MuaHe!26Hoc"}, 3, "Mật khẩu dài, phối hợp nhiều loại kí tự thường khó đoán hơn các chuỗi phổ biến.", "safety"},
		{"Sau khi dùng tài khoản trên máy tính dùng chung, em nên làm gì?", []string{"Đăng xuất", "Lưu mật khẩu cho mọi người dùng", "Để nguyên tài khoản", "Chia sẻ mã xác thực"}, 0, "Đăng xuất giúp người sử dụng sau không truy cập tài khoản của em.", "safety"},
		{"Khi nhận liên kết lạ kèm lời hứa nhận quà, em nên làm gì?", []string{"Nhập ngay mật khẩu", "Không vội mở, nhờ người lớn kiểm tra", "Gửi thông tin cá nhân", "Tắt mọi cảnh báo"}, 1, "Cần kiểm tra độ tin cậy của liên kết trước khi truy cập.", "safety"},
		{"Thông tin nào cần được bảo vệ khi sử dụng Internet?", []string{"Tên một môn học", "Tên thiết bị máy tính", "Mật khẩu tài khoản", "Tên một phần mềm phổ biến"}, 2, "Mật khẩu là thông tin xác thực riêng tư.", "safety"},
	}
	if test {
		items = []demoQuestion{
			{"Để nghe âm thanh từ máy tính, em sử dụng thiết bị nào?", []string{"Máy quét", "Loa", "Chuột", "Bàn phím"}, 1, "Loa là thiết bị xuất âm thanh.", "devices"},
			{"Thiết bị nào đưa hình ảnh trên giấy vào máy tính?", []string{"Máy in", "Loa", "Máy quét", "Màn hình"}, 2, "Máy quét số hóa hình ảnh trên giấy thành dữ liệu.", "devices"},
			{"Cặp thiết bị nào đều là thiết bị nhập?", []string{"Màn hình và loa", "Máy in và màn hình", "Loa và máy in", "Bàn phím và chuột"}, 3, "Bàn phím và chuột đưa dữ liệu hoặc lệnh vào máy tính.", "devices"},
			{"Để lưu bài làm và mở lại vào hôm sau, em cần làm gì?", []string{"Lưu tệp vào thiết bị lưu trữ", "Chỉ nhìn bài trên màn hình", "Rút điện ngay", "Đóng bài mà không lưu"}, 0, "Tệp đã lưu có thể được mở lại sau khi kết thúc phiên làm việc.", "devices"},
			{"Màn hình cảm ứng có đặc điểm nào?", []string{"Chỉ xuất âm thanh", "Chỉ lưu tệp", "Vừa hiển thị vừa nhận thao tác chạm", "Không nhận dữ liệu"}, 2, "Màn hình cảm ứng kết hợp chức năng nhập và xuất.", "devices"},
			{"Kết quả của việc máy tính sắp xếp danh sách theo tên là gì?", []string{"Danh sách theo thứ tự tên", "Một mật khẩu mới", "Một thiết bị nhập", "Một đường truyền mới"}, 0, "Sắp xếp dữ liệu tạo ra danh sách theo tiêu chí đã chọn.", "data"},
			{"Hoạt động nào là thu nhận thông tin?", []string{"Xóa một tệp", "Đọc thông báo lịch kiểm tra", "Đổi tên thư mục", "Tắt màn hình"}, 1, "Đọc thông báo giúp tiếp nhận thông tin về lịch kiểm tra.", "data"},
			{"Bản ghi âm giọng nói là dữ liệu dạng nào?", []string{"Chỉ văn bản", "Chỉ hình ảnh", "Âm thanh", "Thiết bị xuất"}, 2, "Bản ghi âm biểu diễn dữ liệu âm thanh.", "data"},
			{"Vì sao cần kiểm tra nguồn của một thông tin trên mạng?", []string{"Vì mọi thông tin đều đúng", "Để bỏ qua tác giả", "Để chia sẻ nhanh hơn bất kể nội dung", "Để đánh giá độ tin cậy trước khi sử dụng"}, 3, "Nguồn và bằng chứng giúp đánh giá độ tin cậy của thông tin.", "data"},
			{"Trong bài toán tính điểm trung bình, điểm trung bình là gì?", []string{"Kết quả xử lí", "Thiết bị nhập", "Mật khẩu", "Dữ liệu chưa nhập"}, 0, "Điểm trung bình được tính từ các điểm đầu vào.", "data"},
			{"Bạn nhắn xin mã xác thực vừa gửi đến điện thoại của em. Em nên làm gì?", []string{"Gửi mã ngay", "Giữ kín mã xác thực", "Đăng mã công khai", "Gửi mã cho cả lớp"}, 1, "Mã xác thực cũng cần được giữ bí mật như mật khẩu.", "safety"},
			{"Hành động nào giúp bảo vệ bài làm quan trọng?", []string{"Chỉ giữ một bản không lưu", "Chia sẻ mật khẩu", "Tạo bản sao lưu ở nơi phù hợp", "Xóa bản đã lưu"}, 2, "Sao lưu giúp giảm nguy cơ mất dữ liệu.", "safety"},
			{"Khi bị người lạ đe dọa trên mạng, em nên làm gì?", []string{"Gửi thêm thông tin riêng", "Gặp người đó một mình", "Im lặng và làm theo yêu cầu", "Giữ bằng chứng và báo người lớn tin cậy"}, 3, "Người lớn tin cậy có thể hỗ trợ xử lí tình huống an toàn.", "safety"},
			{"Thông tin nào không nên đăng công khai?", []string{"Địa chỉ nhà và số điện thoại riêng", "Tên một bài học", "Tên một loài cây", "Một phép tính đơn giản"}, 0, "Địa chỉ và số điện thoại riêng là thông tin cá nhân cần được bảo vệ.", "safety"},
			{"Khi tạo tài khoản mới, lựa chọn nào an toàn hơn?", []string{"Dùng mật khẩu của bạn", "Dùng mật khẩu riêng khó đoán", "Dùng ngày sinh công khai", "Dùng chuỗi 123456"}, 1, "Mật khẩu riêng giúp hạn chế rủi ro khi tài khoản khác bị lộ.", "safety"},
		}
	}
	out := make([]domain.Question, 0, len(items))
	prefix := "practice"
	if test {
		prefix = "test"
	}
	for i, q := range items {
		out = append(out, domain.Question{ID: fmt.Sprintf("demo-%s-q%02d", prefix, i+1), UnitID: "classroom-demo-" + q.unit, Stem: q.stem, Choices: q.choices, Correct: q.correct, Explanation: q.explanation, Weight: 1, Difficulty: "EASY", Origin: "MANUAL", SourceIDs: []string{}, Position: i})
	}
	return out
}

func (a *App) SeedClassroomDemo(ctx context.Context, password string) error {
	if a.Config.Production {
		return Fail(403, "LOCAL_ONLY", "Không tạo tài khoản demo trên production.")
	}
	if len(password) < 12 || len(password) > 72 {
		return Fail(400, "VALIDATION", "DEMO_PASSWORD phải có 12–72 kí tự.")
	}
	// Existing demo identities are never reset or overwritten by a repeat seed.
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	err = a.Change(ctx, domain.User{ID: "system:classroom-seed", SchoolID: "classroom-demo"}, "CLASSROOM_DEMO_SEEDED", "classroom-demo", func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(7261842)`); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `INSERT INTO schools VALUES('classroom-demo','THCS Thực hành') ON CONFLICT DO NOTHING;
   INSERT INTO subjects(school_id,code,name) VALUES('classroom-demo','TIN6','Tin học') ON CONFLICT DO NOTHING;
   INSERT INTO academic_years VALUES('classroom-demo-year','classroom-demo','2026–2027','2026-09-01','2027-05-31') ON CONFLICT DO NOTHING;
   INSERT INTO classes(id,school_id,name,grade,academic_year_id) VALUES('classroom-demo-6a1','classroom-demo','6A1',6,'classroom-demo-year') ON CONFLICT DO NOTHING;
   INSERT INTO class_subjects VALUES('classroom-demo-6a1','classroom-demo','TIN6') ON CONFLICT DO NOTHING;
   INSERT INTO lessons(id,school_id,chapter,title,position,subject,grade) VALUES('classroom-demo-lesson','classroom-demo','Tin học cơ bản','Thiết bị, thông tin và an toàn tài khoản',1,'TIN6',6) ON CONFLICT DO NOTHING;
   INSERT INTO curriculum_chapters(id,school_id,subject,grade,title,position) VALUES('classroom-demo-chapter','classroom-demo','TIN6',6,'Tin học cơ bản',1) ON CONFLICT DO NOTHING;
   UPDATE lessons SET chapter_id=(SELECT id FROM curriculum_chapters WHERE school_id='classroom-demo' AND subject='TIN6' AND grade=6 AND title='Tin học cơ bản') WHERE id='classroom-demo-lesson' AND chapter_id IS NULL;
   INSERT INTO knowledge_units VALUES('classroom-demo-devices','classroom-demo-lesson','Thiết bị máy tính'),('classroom-demo-data','classroom-demo-lesson','Thông tin và dữ liệu'),('classroom-demo-safety','classroom-demo-lesson','An toàn tài khoản') ON CONFLICT DO NOTHING`); err != nil {
			return err
		}
		for i := 0; i <= 10; i++ {
			id, name, username, role := "classroom-demo-teacher", "Giáo viên thực hành", "demo.gv", "TEACHER"
			if i > 0 {
				id = fmt.Sprintf("classroom-demo-student-%02d", i)
				name = fmt.Sprintf("Học sinh thực hành %02d", i)
				username = fmt.Sprintf("demo.hs%02d", i)
				role = "STUDENT"
			}
			tag, err := tx.Exec(ctx, `INSERT INTO users(id,school_id,username,name,password_hash) VALUES($1,'classroom-demo',$2,$3,$4) ON CONFLICT(id) DO NOTHING`, id, username, name, string(hash))
			if err != nil {
				return err
			}
			if tag.RowsAffected() == 0 {
				continue
			}
			if _, err = tx.Exec(ctx, `INSERT INTO assignments(user_id,role,subject,class_id,school_id) VALUES($1,$2,'TIN6','classroom-demo-6a1','classroom-demo')`, id, role); err != nil {
				return err
			}
			if i > 0 {
				if _, err = tx.Exec(ctx, `INSERT INTO enrollments(id,school_id,student_id,class_id) VALUES($1,'classroom-demo',$2,'classroom-demo-6a1')`, id+"-enrollment", id); err != nil {
					return err
				}
			}
		}
		return nil
	})
	if err != nil {
		return err
	}
	u, err := a.User(ctx, "classroom-demo-teacher")
	if err != nil {
		return err
	}
	for _, test := range []bool{false, true} {
		title, purpose := "Ôn tập Tin học 6 — 15 câu", "PRACTICE"
		if test {
			title = "Kiểm tra Tin học 6 — 15 câu"
			purpose = "TEST"
		}
		var exists bool
		if err = a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM quiz_decks WHERE teacher_id=$1 AND intended_use=$2)`, u.ID, purpose).Scan(&exists); err != nil {
			return err
		}
		if exists {
			continue
		}
		if _, err = a.SaveQuizDeck(ctx, u, QuizDeck{Subject: "TIN6", Grade: 6, Title: strings.TrimSpace(title), IntendedUse: purpose, Reviewed: true, Questions: ClassroomDemoQuestions(test)}); err != nil {
			return err
		}
	}
	return nil
}
