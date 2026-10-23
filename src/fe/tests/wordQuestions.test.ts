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
it("does not guess absent or ambiguous underlining or mistake underlined stem text for an answer", () => {
  const r = runs(-1);
  r[0].underline = true;
  expect(parseWordParagraphs([r])[0].correct).toBe(-1);
  r[1].underline = true;
  r[3].underline = true;
  expect(parseWordParagraphs([r])[0].correct).toBe(-1);
});
it("fails visibly instead of silently dropping missing or duplicate choices", () => {
  expect(() =>
    parseWordParagraphs([[{ text: "Câu 1: Test\nA. One\nB. Two\nD. Four" }]]),
  ).toThrow("bốn nhãn");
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
