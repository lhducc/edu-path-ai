import { expect, it } from "vitest";
import {
  parseWordParagraphs,
  docxDocumentXml,
  type WordRun,
} from "../src/features/practice/wordQuestions";
import { createPrototype } from "../src/preview/prototype";
const runs = (answer: number): WordRun[] => [
  { text: "Câu 1: Một byte gồm bao nhiêu bit?\n" },
  ...["2 bit", "8 bit", "10 bit", "1024 bit"].flatMap((choice, i) => [
    { text: `${"ABCD"[i]}.`, underline: i === answer },
    { text: ` ${choice}\n` },
  ]),
];
it("keeps split Word runs and underlined labels as answer identity", () => {
  const q = parseWordParagraphs([runs(1)])[0];
  expect(q.correct).toBe(1);
  expect(q.choices).toEqual(["2 bit", "8 bit", "10 bit", "1024 bit"]);
  expect(q.stem).toBe("Một byte gồm bao nhiêu bit?");
});
it("keeps every underlined answer and does not mistake underlined stem text for an answer", () => {
  const r = runs(-1);
  r[0].underline = true;
  expect(parseWordParagraphs([r])[0].correct).toBe(-1);
  r[1].underline = true;
  r[3].underline = true;
  expect(parseWordParagraphs([r])[0].correctAnswers).toEqual([0, 1]);
});
it("fails visibly instead of silently dropping missing or duplicate choices", () => {
  expect(() =>
    parseWordParagraphs([[{ text: "Câu 1: Test\nA. One\nB. Two\nD. Four" }]]),
  ).toThrow("liên tiếp");
});
it("imports explicit structured formats and points without guessing or dropping answer keys", () => {
  const parsed = parseWordParagraphs([
    [
      {
        text: "Câu 1: [Điểm: 1,5] [Đúng/Sai] Nhận định về thiết bị\na) Bàn phím nhập dữ liệu [Đúng]\nb) Loa nhập dữ liệu [Sai]\nCâu 2: [Trả lời ngắn] Thiết bị nhập văn bản\nĐáp án: Bàn phím || Keyboard\nCâu 3: [Ghép nối] Ghép thiết bị\na) Bàn phím\nb) Loa\nA. Nhập dữ liệu\nB. Xuất dữ liệu\nC. Lưu trữ\nGhép: a-A; b-B",
      },
    ],
  ]);
  expect(parsed).toHaveLength(3);
  expect(parsed[0]).toMatchObject({
    kind: "TRUE_FALSE",
    weight: 1.5,
    statements: [
      { id: "a", correct: true },
      { id: "b", correct: false },
    ],
  });
  expect(parsed[1]).toMatchObject({
    kind: "SHORT_ANSWER",
    acceptedAnswers: ["Bàn phím", "Keyboard"],
  });
  expect(parsed[2]).toMatchObject({
    kind: "MATCHING",
    correctMatches: { a: 0, b: 1 },
    choices: ["Nhập dữ liệu", "Xuất dữ liệu", "Lưu trữ"],
  });
  for (const body of [
    "[Đúng/Sai] Xét các ý\na) Ý thứ nhất\nb) Ý thứ hai [Sai]",
    "[Ghép nối] Ghép dữ liệu\na) Một\nb) Hai\nA. Ba\nB. Bốn\nGhép: a-A; b-A",
    "[Trả lời ngắn] Thiết bị nhập\nĐáp án:",
    "[Tự luận] Câu hỏi\nHướng dẫn chấm: Một\nHướng dẫn chấm: Hai",
  ])
    expect(() => parseWordParagraphs([[{ text: `Câu 1: ${body}` }]])).toThrow();
});
it("keeps multiline essay prompts separate from optional teacher rubrics and ignores underline as an answer key", () => {
  const q = parseWordParagraphs([
    [
      {
        text: "Câu 1: [Điểm: 2,5] [Tự luận] Giải thích quá trình tính tổng.\nNêu rõ đầu vào và đầu ra.\nHướng dẫn chấm: Hai số là đầu vào.\nPhép cộng là xử lí; tổng là đầu ra.",
        underline: true,
      },
    ],
  ])[0];
  expect(q).toMatchObject({
    kind: "ESSAY",
    weight: 2.5,
    choices: [],
    stem: "Giải thích quá trình tính tổng.\nNêu rõ đầu vào và đầu ra.",
    rubric: "Hai số là đầu vào.\nPhép cộng là xử lí; tổng là đầu ra.",
  });
  expect(q.correctAnswers).toBeUndefined();
  expect(
    parseWordParagraphs([
      [{ text: "Câu 1: [Tự luận] Nêu một ví dụ.\nGiải thích ví dụ đó." }],
    ])[0],
  ).toMatchObject({ kind: "ESSAY", rubric: "" });
  expect(
    parseWordParagraphs([
      [
        {
          text: "Câu 1: [Tự luận] Nêu ví dụ.\nHướng dẫn chấm:\n1. Đầu vào\n2. Đầu ra\nCâu 2: [Tự luận] Giải thích thêm.",
        },
      ],
    ]).map((q) => q.rubric),
  ).toEqual(["1. Đầu vào\n2. Đầu ra", ""]);
  for (const body of [
    "[Tự luận] Nêu ví dụ.\nĐáp án: Nội dung không được trộn vào đề.",
    "[Tự luận] Nêu ví dụ.\nHướng dẫn chấm: " + "x".repeat(4001),
  ])
    expect(() => parseWordParagraphs([[{ text: `Câu 1: ${body}` }]])).toThrow();
});
it("preserves underlined keys when a points prefix precedes a choice question", () => {
  const r = runs(1);
  r[0].text = "Câu 1: [Điểm: 0,25] Một byte gồm bao nhiêu bit?\n";
  expect(parseWordParagraphs([r])[0]).toMatchObject({
    weight: 0.25,
    correct: 1,
  });
});
function storedZip(xml: string) {
  const name = new TextEncoder().encode("word/document.xml"),
    data = new TextEncoder().encode(xml);
  const central = 30 + name.length + data.length,
    end = central + 46 + name.length;
  const buffer = new ArrayBuffer(end + 22),
    v = new DataView(buffer),
    b = new Uint8Array(buffer);
  v.setUint32(0, 0x04034b50, true);
  v.setUint16(26, name.length, true);
  b.set(name, 30);
  b.set(data, 30 + name.length);
  v.setUint32(central, 0x02014b50, true);
  v.setUint32(central + 20, data.length, true);
  v.setUint32(central + 24, data.length, true);
  v.setUint16(central + 28, name.length, true);
  b.set(name, central + 46);
  v.setUint32(end, 0x06054b50, true);
  v.setUint16(end + 10, 1, true);
  v.setUint32(end + 16, central, true);
  return buffer;
}
it("reads only a bounded Word XML entry and rejects corrupt archives", async () => {
  await expect(docxDocumentXml(storedZip("<document/>"))).resolves.toBe(
    "<document/>",
  );
  await expect(docxDocumentXml(new ArrayBuffer(30))).rejects.toThrow(
    "cấu trúc Word",
  );
  const buffer = storedZip("x");
  const v = new DataView(buffer);
  const central = v.getUint32(buffer.byteLength - 6, true);
  v.setUint32(central + 24, 5 * 1024 * 1024, true);
  await expect(docxDocumentXml(buffer)).rejects.toThrow("giới hạn");
});
it("preview Word import saves drafts and retries without duplicate bank questions", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const d = p.overview();
  const u = d.units[0];
  const cls = d.classes[0];
  const input = {
    importId: "fixture-word-import-01",
    classId: cls.id,
    purpose: "TEST",
    questions: [
      {
        ...parseWordParagraphs([runs(1)])[0],
        unitId: u.id,
        weight: 1,
        difficulty: "EASY",
        explanation: "",
      },
    ],
  };
  const before = (await p.request("/bank")).length;
  await p.request("/bank/import-word", "POST", input);
  await p.request("/bank/import-word", "POST", input);
  const after = await p.request("/bank");
  expect(after).toHaveLength(before + 1);
  expect(after.at(-1).status).toBe("DRAFT");
});

it("keeps essays in the shared teacher bank but rejects them in practice decks", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const overview = await p.request("/overview");
  const essay = {
    id: "shared-essay",
    unitId: overview.units[0].id,
    stem: "Giải thích khái niệm thông tin",
    kind: "ESSAY",
    choices: [],
    weight: 3,
    difficulty: "EASY",
    rubric: "Thông tin là hiểu biết của con người.",
  };
  await p.request("/bank/import-word", "POST", {
    importId: "shared-essay-word-01",
    classId: "preview-6a",
    questions: [essay],
  });
  const rows = await p.request("/bank");
  expect(rows.find((q: any) => q.body.stem === essay.stem)?.purpose).toBe(
    "SHARED",
  );
  await expect(
    p.request("/decks", "POST", {
      title: "Không giao tự luận vào ôn",
      subject: "TIN6",
      grade: 6,
      intendedUse: "PRACTICE",
      questions: [essay],
    }),
  ).rejects.toThrow();
});
