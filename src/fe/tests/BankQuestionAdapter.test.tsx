import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  bankQuestionForBrowser,
  filterQuestions,
  QuestionBrowser,
} from "../src/features/practice/QuestionBrowser";

it("lets the real nested bank response be searched, viewed and selected for composition", () => {
  const row = {
    id: "item",
    version_id: "version",
    status: "READY",
    body: {
      id: "version",
      stem: "Bit là gì?",
      unitId: "bit",
      choices: ["0 hoặc 1", "Hai byte", "Một tệp", "Một ổ đĩa"],
      correct: 0,
      difficulty: "EASY",
    },
  };
  const adapted = bankQuestionForBrowser(row, [
    { id: "bit", lesson_title: "Bài 3" },
  ]);
  expect(adapted.id).toBe("version");
  expect(adapted.bankVersionId).toBe("version");
  expect(filterQuestions([adapted], "bit", "bit", "EASY")).toHaveLength(1);
  expect(
    filterQuestions([{ ...adapted, status: "DRAFT" }], "", "", ""),
  ).toHaveLength(0);
  const html = renderToStaticMarkup(
    <QuestionBrowser items={[adapted]} add={() => {}} />,
  );
  expect(html).toContain("Bit là gì?");
  expect(html).toContain("Bài 3");
  expect(row.body.stem).toBe("Bit là gì?");
});

it("preserves the flat preview question contract", () => {
  const preview = { id: "preview", stem: "Bit là gì?", status: "READY" };
  expect(bankQuestionForBrowser(preview)).toBe(preview);
});

it("groups different knowledge units under one lesson filter", () => {
  const question = {
    id: "item",
    version_id: "version",
    status: "READY",
    body: {
      stem: "Bit là gì?",
      unitId: "bit",
      choices: ["A", "B", "C", "D"],
      correct: 0,
      difficulty: "EASY",
    },
  };
  const first = bankQuestionForBrowser(question, [
    { id: "bit", lesson_id: "lesson3", lesson_title: "Bài 3" },
  ]);
  const second = {
    ...first,
    id: "version2",
    unitId: "byte",
    stem: "Byte là gì?",
  };
  expect(filterQuestions([first, second], "", "lesson3", "")).toHaveLength(2);
  const html = renderToStaticMarkup(
    <QuestionBrowser items={[first, second]} />,
  );
  expect(html.match(/<option value="lesson3">/g)).toHaveLength(1);
});
