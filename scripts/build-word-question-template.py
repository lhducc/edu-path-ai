"""Build the public, synthetic Word import example; run with python-docx installed."""
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor

root = Path(__file__).resolve().parents[1]
target = root / "src/fe/public/templates/mau-cau-hoi-edupath.docx"
doc = Document()
section = doc.sections[0]
section.page_width, section.page_height = Inches(8.5), Inches(11)
section.top_margin = section.bottom_margin = Inches(0.7)
section.left_margin = section.right_margin = Inches(0.8)
normal = doc.styles["Normal"]
normal.font.name, normal.font.size = "Arial", Pt(11)
normal.paragraph_format.space_after = Pt(6)
normal.paragraph_format.line_spacing = 1.1
title = doc.styles["Title"]
title.font.name, title.font.size, title.font.color.rgb = "Arial", Pt(20), RGBColor(0, 0, 0)
for border in doc.styles.element.xpath(".//w:pBdr"):
    border.getparent().remove(border)
doc.add_paragraph("Mẫu nhập câu hỏi EduPath", "Title")
doc.add_paragraph("Thay nội dung các câu mẫu bằng câu hỏi của thầy cô. Đánh số liên tiếp từ Câu 1. Câu trắc nghiệm dùng từ 2 đến 26 phương án, có nhãn liên tiếp A. B. C. và các chữ tiếp theo.")
doc.add_paragraph("Gạch chân nhãn hoặc toàn bộ phương án đúng. Một phương án được gạch chân là câu một đáp án; nhiều phương án được gạch chân là câu nhiều đáp án. Không gạch chân nội dung khác để đánh dấu đáp án. Xem lại toàn bộ câu và đáp án sau khi tải lên EduPath.")
doc.add_paragraph("Các dạng khác dùng nhãn trong ngoặc vuông như các câu mẫu ở trang sau. Giữ nhãn Đúng hoặc Sai, Đáp án và Ghép để EduPath đọc đúng. Điểm từng câu có thể ghi bằng dấu phẩy hoặc dấu chấm, tối đa 4 chữ số thập phân. Sáu câu mẫu có tổng 10 điểm.")

examples = [
    ("Một byte gồm bao nhiêu bit?", ["8 bit", "10 bit"], [0]),
    ("Chọn các thiết bị thường dùng để nhập dữ liệu.", ["Bàn phím", "Chuột", "Màn hình"], [0, 1]),
    ("Mục nào không phải đơn vị đo dung lượng thông tin?", ["Bit", "Byte", "Kilobyte", "Megabyte", "Mét"], [4]),
]
for number, (stem, choices, correct) in enumerate(examples, 1):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.keep_with_next = True
    points = ["0,25", "0,75", "1"][number - 1]
    p.add_run(f"Câu {number}: [Điểm: {points}] {stem}").bold = True
    for index, choice in enumerate(choices):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.16)
        p.paragraph_format.keep_with_next = index < len(choices) - 1
        label = p.add_run(f"{chr(65 + index)}.")
        label.underline = index in correct
        p.add_run(" " + choice)

doc.add_page_break()
structured = [
    ("Câu 4: [Điểm: 3] [Đúng/Sai] Xác định các nhận định về thiết bị.", [
        "a) Bàn phím là thiết bị nhập dữ liệu. [Đúng]",
        "b) Loa là thiết bị nhập dữ liệu. [Sai]",
        "c) Màn hình là thiết bị xuất dữ liệu. [Đúng]",
    ]),
    ("Câu 5: [Điểm: 1] [Trả lời ngắn] Thiết bị nào thường dùng để nhập văn bản?", [
        "Đáp án: Bàn phím || Keyboard",
    ]),
    ("Câu 6: [Điểm: 4] [Ghép nối] Ghép thiết bị với chức năng phù hợp.", [
        "a) Bàn phím", "b) Loa", "A. Nhập dữ liệu", "B. Xuất dữ liệu", "C. Lưu trữ",
        "Ghép: a-A; b-B",
    ]),
]
for heading, rows in structured:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.keep_with_next = True
    p.add_run(heading).bold = True
    for index, row in enumerate(rows):
        p = doc.add_paragraph(row)
        p.paragraph_format.left_indent = Inches(0.16)
        p.paragraph_format.keep_with_next = index < len(rows) - 1

doc.core_properties.title = "Mẫu nhập câu hỏi EduPath"
doc.core_properties.author = "EduPath AI"
doc.core_properties.subject = "Mẫu trắc nghiệm đúng sai trả lời ngắn ghép nối và điểm từng câu"
target.parent.mkdir(parents=True, exist_ok=True)
doc.save(target)
print(target)

# The practice sample stays self-graded; the test sample also covers teacher grading.
for paragraph in doc.paragraphs:
    for run in paragraph.runs:
        replacement = run.text.replace("Sáu câu mẫu có tổng 10 điểm.", "Bảy câu mẫu có tổng 10 điểm. Câu tự luận dùng nhãn [Tự luận]; hướng dẫn chấm là phần riêng, không bắt buộc khi chấm tay.").replace("Câu 6: [Điểm: 4]", "Câu 6: [Điểm: 3]")
        if replacement != run.text:
            run.text = replacement
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(12)
p.paragraph_format.keep_with_next = True
p.add_run("Câu 7: [Điểm: 1] [Tự luận] Giải thích quá trình tính tổng hai số.").bold = True
for text in ["Nêu rõ dữ liệu đầu vào, thao tác xử lí và kết quả đầu ra.", "Hướng dẫn chấm: Hai số là dữ liệu đầu vào.", "Phép cộng là thao tác xử lí; tổng là kết quả đầu ra."]:
    doc.add_paragraph(text)
test_target = target.with_name("mau-cau-hoi-kiem-tra-edupath.docx")
doc.core_properties.title = "Mẫu nhập câu hỏi kiểm tra EduPath"
doc.core_properties.subject = "Mẫu các dạng câu hỏi và tự luận có hướng dẫn chấm"
doc.save(test_target)
print(test_target)
