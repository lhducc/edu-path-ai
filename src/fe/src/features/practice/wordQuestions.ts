import type { StructuredQuestion } from "../../shared/quiz/questionResponses";
import { structuredWordQuestion } from "./structuredWordQuestions";
export type WordRun = { text: string; underline?: boolean };
export type WordQuestion = {
  stem: string;
  choices: string[];
  correct: number;
  correctAnswers?: number[];
  multiple?: boolean;
  kind?: StructuredQuestion["kind"];
  statements?: StructuredQuestion["statements"];
  left?: StructuredQuestion["left"];
  acceptedAnswers?: string[];
  correctMatches?: Record<string, number>;
  weight?: number;
  rubric?: string;
};

// Formatting spans are kept across Word runs: a choice letter may be its own run.
export function parseWordParagraphs(paragraphs: WordRun[][]): WordQuestion[] {
  let text = "";
  const marked: boolean[] = [];
  for (const runs of paragraphs) {
    for (const run of runs) {
      text += run.text;
      for (let n = 0; n < run.text.length; n++) marked.push(!!run.underline);
    }
    text += "\n";
    marked.push(false);
  }
  let starts = [...text.matchAll(/(?:^|\n)[ \t]*(?:Câu\s+)?\d+\s*[.:)]\s*/gi)];
  if (starts.some((start) => /Câu\s+\d+/iu.test(start[0]))) {
    if (!/Câu\s+\d+/iu.test(starts[0][0]))
      throw Error("Đánh số các câu nhất quán bằng Câu 1, Câu 2 theo file mẫu.");
    starts = starts.filter((start) => /Câu\s+\d+/iu.test(start[0]));
  }
  if (!starts.length || starts.length > 20)
    throw Error(
      "Cần 1–20 câu dạng ‘Câu 1:’, mỗi câu có 2–26 phương án A. B. … và gạch chân đáp án đúng.",
    );
  return starts.map((start, index) => {
    let offset = start.index! + start[0].length;
    let body = text.slice(offset, starts[index + 1]?.index ?? text.length);
    const points = body.match(/^\[Điểm:\s*(\d+(?:[.,]\d{1,4})?)\]\s*/iu);
    const weight = points ? Number(points[1].replace(",", ".")) : undefined;
    if (points) {
      if (!weight || weight > 100)
        throw Error(`Câu ${index + 1}: điểm phải lớn hơn0 và không quá100.`);
      offset += points[0].length;
      body = body.slice(points[0].length);
    }
    const structured = structuredWordQuestion(body, index + 1);
    if (structured)
      return { ...structured, ...(weight === undefined ? {} : { weight }) };
    const options = [...body.matchAll(/(?:^|\s)([A-Z])[.)]\s*/g)];
    if (
      options.length < 2 ||
      options.length > 26 ||
      options.some((m, i) => m[1] !== String.fromCharCode(65 + i))
    )
      throw Error(
        `Câu ${index + 1}: cần 2–26 nhãn liên tiếp từ A, không trùng hoặc thiếu nhãn. Hãy kiểm tra định dạng Word.`,
      );
    const answers: number[] = [];
    const choices = options.map((m, i) => {
      const label = m.index! + m[0].indexOf(m[1]);
      const from = m.index! + m[0].length,
        to = options[i + 1]?.index ?? body.length;
      const content = body.slice(from, to);
      const allContentMarked =
        content.trim().length > 0 &&
        content
          .split("")
          .every((c, n) => /\s/.test(c) || marked[offset + from + n]);
      if (marked[offset + label] || allContentMarked) answers.push(i);
      return content.trim().replace(/\s+/g, " ");
    });
    return {
      stem: body.slice(0, options[0].index).trim().replace(/\s+/g, " "),
      choices,
      correct: answers[0] ?? -1,
      ...(weight === undefined ? {} : { weight }),
      ...(answers.length > 1
        ? { correctAnswers: answers, multiple: true }
        : {}),
    };
  });
}

export async function docxDocumentXml(buffer: ArrayBuffer): Promise<string> {
  if (buffer.byteLength > 10 * 1024 * 1024 || buffer.byteLength < 22)
    throw Error("Chọn file .docx hợp lệ, tối đa 10 MB.");
  const view = new DataView(buffer),
    bytes = new Uint8Array(buffer);
  let end = buffer.byteLength - 22;
  while (
    end >= Math.max(0, buffer.byteLength - 65557) &&
    view.getUint32(end, true) !== 0x06054b50
  )
    end--;
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50)
    throw Error("Không đọc được cấu trúc Word. Hãy lưu lại dưới dạng .docx.");
  const entries = view.getUint16(end + 10, true);
  let cursor = view.getUint32(end + 16, true);
  if (entries > 500) throw Error("File Word có quá nhiều thành phần.");
  for (let i = 0; i < entries; i++) {
    if (cursor + 46 > end || view.getUint32(cursor, true) !== 0x02014b50) break;
    const size = view.getUint32(cursor + 20, true),
      expanded = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true),
      extra = view.getUint16(cursor + 30, true),
      comment = view.getUint16(cursor + 32, true);
    const name = new TextDecoder().decode(
      bytes.slice(cursor + 46, cursor + 46 + nameLength),
    );
    if (name === "word/document.xml") {
      const method = view.getUint16(cursor + 10, true),
        local = view.getUint32(cursor + 42, true);
      if (
        view.getUint16(cursor + 8, true) & 1 ||
        expanded > 4 * 1024 * 1024 ||
        local + 30 > buffer.byteLength ||
        view.getUint32(local, true) !== 0x04034b50
      )
        throw Error("File Word mã hóa hoặc vượt giới hạn nội dung.");
      const from =
        local +
        30 +
        view.getUint16(local + 26, true) +
        view.getUint16(local + 28, true);
      if (from + size > buffer.byteLength || ![0, 8].includes(method))
        throw Error("File Word có định dạng nén chưa hỗ trợ.");
      const stream = new Blob([buffer.slice(from, from + size)]).stream();
      const reader = (
        method === 8
          ? stream.pipeThrough(new DecompressionStream("deflate-raw"))
          : stream
      ).getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          total += chunk.value.length;
          if (total > 4 * 1024 * 1024) {
            await reader.cancel();
            throw Error("Nội dung Word quá lớn.");
          }
          chunks.push(chunk.value);
        }
      } finally {
        reader.releaseLock();
      }
      if (total !== expanded) throw Error("Nội dung Word bị hỏng.");
      const xml = new Uint8Array(total);
      let at = 0;
      for (const chunk of chunks) {
        xml.set(chunk, at);
        at += chunk.length;
      }
      return new TextDecoder().decode(xml);
    }
    cursor += 46 + nameLength + extra + comment;
  }
  throw Error(
    "Không tìm thấy nội dung Word. Hãy dùng file .docx, không dùng .doc hoặc PDF.",
  );
}

export async function readWordQuestions(file: File): Promise<WordQuestion[]> {
  if (!file.name.toLowerCase().endsWith(".docx"))
    throw Error("Hãy lưu tài liệu thành .docx trước khi nhập.");
  const xml = await docxDocumentXml(await file.arrayBuffer());
  if (/<!DOCTYPE|<!ENTITY/i.test(xml))
    throw Error("Không hỗ trợ khai báo thực thể trong Word.");
  const doc = new DOMParser().parseFromString(xml, "application/xml"),
    ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  if (doc.getElementsByTagName("parsererror").length)
    throw Error("Nội dung Word không hợp lệ.");
  for (const tag of ["drawing", "pict", "object", "oMath", "del", "ins"])
    if (doc.getElementsByTagNameNS("*", tag).length)
      throw Error(
        "File có hình, công thức hoặc thay đổi chưa chấp nhận. Hãy chuyển câu hỏi thành văn bản đầy đủ và chấp nhận thay đổi trước khi nhập.",
      );
  return parseWordParagraphs(
    Array.from(doc.getElementsByTagNameNS(ns, "p")).map((p) =>
      Array.from(p.getElementsByTagNameNS(ns, "r")).map((r) => {
        const underline = r.getElementsByTagNameNS(ns, "u")[0];
        return {
          underline:
            !!underline &&
            !["none", "0", "false"].includes(
              underline.getAttributeNS(ns, "val") || "single",
            ),
          text: Array.from(r.children)
            .map((n) =>
              n.localName === "t"
                ? n.textContent || ""
                : ["br", "tab", "cr"].includes(n.localName)
                  ? "\n"
                  : "",
            )
            .join(""),
        };
      }),
    ),
  );
}
