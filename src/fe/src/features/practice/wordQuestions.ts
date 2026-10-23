export type WordRun = { text: string; underline?: boolean };
export type WordQuestion = { stem: string; choices: string[]; correct: number };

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
  const starts = [
    ...text.matchAll(/(?:^|\n)[ \t]*(?:Câu\s+)?\d+\s*[.:)]\s*/gi),
  ];
  if (!starts.length || starts.length > 20)
    throw Error(
      "Cần 1–20 câu dạng ‘Câu 1:’, mỗi câu có A. B. C. D. và gạch chân nhãn đáp án đúng.",
    );
  return starts.map((start, index) => {
    const offset = start.index! + start[0].length;
    const body = text.slice(offset, starts[index + 1]?.index ?? text.length);
    const options = [...body.matchAll(/(?:^|\s)([A-D])[.)]\s*/g)];
    if (options.length !== 4 || options.some((m, i) => m[1] !== "ABCD"[i]))
      throw Error(
        `Câu ${index + 1}: chưa nhận đủ bốn nhãn A–D theo thứ tự. Hãy kiểm tra định dạng Word.`,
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
      correct: answers.length === 1 ? answers[0] : -1,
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
