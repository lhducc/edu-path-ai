import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TestBuilder } from "../src/features/assessments/TestWorkspace";
import type { Context } from "../src/app/App";

const ctx = {
  prototype: false,
  data: { units: [], subject: { code: "TIN6", grade: 6 } },
  user: { id: "teacher" },
} as unknown as Context;
const decks = [
  {
    id: "approved",
    title: "Đề đã duyệt",
    reviewed: true,
    questions: [
      {
        id: "q",
        unitId: "unit",
        difficulty: "EASY",
        stem: "Câu hỏi",
        choices: ["A", "B"],
      },
    ],
  },
];
const render = (sourceId: string) =>
  renderToStaticMarkup(
    <TestBuilder
      ctx={ctx}
      decks={decks}
      classes={[]}
      sourceId={sourceId}
      close={() => {}}
      created={() => {}}
    />,
  );
it("opens session settings directly from a reviewed exam without asking to select/review source again", () => {
  const html = render("approved");
  expect(html).toContain("Tạo phiên kiểm tra");
  expect(html).toContain("Thời lượng (phút)");
  expect(html).not.toContain("Tự thu khi rời màn hình");
  expect(html).not.toContain("Tôi đã xem nội dung các mã");
  expect(html).not.toContain("Bộ câu hỏi đã duyệt");
});
it("does not silently replace a missing or no-longer-approved source", () => {
  const html = render("stale-source");
  expect(html).toContain("Đề này chưa sẵn sàng mở phiên");
  expect(html).not.toContain("Thời lượng (phút)");
});
