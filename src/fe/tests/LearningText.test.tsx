import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LearningText } from "../src/features/assistant/LearningText";
import { PublishedLesson } from "../src/features/knowledge/PublishedLesson";
import { StudyBook } from "../src/features/knowledge/StudyBook";

it("does not duplicate section navigation inside the controlled book", () => {
 const html = renderToStaticMarkup(<PublishedLesson activeSectionId="part" lesson={{sections:[{id:"part",title:"Phần đang đọc"}]}} />);
 expect(html).toContain("Phần đang đọc");
 expect(html).not.toContain("Các phần học");
});

it("keeps textbook content mounted but collapsed on mobile, open on desktop", () => {
 for (const desktop of [false, true]) {
  vi.stubGlobal("window", {matchMedia: () => ({matches: desktop})});
  const html = renderToStaticMarkup(<StudyBook><p>SGK</p></StudyBook>);
  expect(html).toContain("<p>SGK</p>");
  expect(html.includes('open=""')).toBe(desktop);
 }
 vi.unstubAllGlobals();
});

it("renders readable steps while escaping active content", () => {
 const html=renderToStaticMarkup(<LearningText text={'**Quy tắc**\n\n1. Giữ `6 7`.\n2. Chọn bên trái.\n\n<script>alert(1)</script>'}/>);
 expect(html).toContain('<strong>Quy tắc</strong>');expect(html).toContain('<ol start="1">');
 expect(html).toContain('<code>6 7</code>');expect(html).not.toContain('<script>');expect(html).toContain('&lt;script&gt;');
});
it("student book view excludes extracted text and shared OCR",()=>{
 const html=renderToStaticMarkup(<PublishedLesson lesson={{chunks:[{id:'chunk',content:'PRIVATE EXTRACT'}],sharedSources:[{id:'glossary',content:'RAW OCR'}],sections:[{id:'part',title:'Biểu diễn thông tin'}]}}/>);
 expect(html).not.toContain('PRIVATE EXTRACT');expect(html).not.toContain('RAW OCR');expect(html).toContain('Biểu diễn thông tin');
});

import {formatExtractedText} from "../src/features/knowledge/extractedText";
it("separates long extraction paragraphs without changing words or numeric facts",()=>{
 const text="Bài 3. Thông tin trong máy tính. "+"Một dãy bit gồm các kí hiệu 0 và 1. ".repeat(9)+"Hình 1.3 mã hoá số 3 thành 011. Bảng số: 0→000; 1→001; 2→010.";
 const out=formatExtractedText(text);expect(out).toContain("Bài 3. Thông tin");expect(out).toContain("1→001;\n2→010");expect(out.replace(/\s+/g," ")).toBe(text.replace(/\s+/g," "));
});

it("keeps option labels with their text when reflowing a long source excerpt", () => {
 const text = "Thông tin được biểu diễn bằng dãy bit. ".repeat(8) + "Dãy bit là gì? A. Dãy kí hiệu 0 và 1; B. Âm thanh; C. Chữ số 2; D. Các chữ số 0 đến 9.";
 const out = formatExtractedText(text);
 expect(out).toContain("A. Dãy kí hiệu 0 và 1;");
 expect(out).toContain(";\n\nB. Âm thanh;");
 expect(out).not.toContain("A.\n");
 expect(out.replace(/\s+/g," ")).toBe(text.replace(/\s+/g," "));
});
