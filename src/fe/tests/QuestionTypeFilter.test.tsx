import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  matchesQuestionType,
  QuestionTypeFilter,
} from "../src/shared/quiz/QuestionTypeFilter";

it("shows group counts and preserves the original question positions and full save data", () => {
  const questions = [
    { id: "one", correct: 0 },
    { id: "two", correct: 0, correctAnswers: [0, 2] },
    { id: "three", correct: 1 },
  ];
  expect(
    questions.flatMap((q, index) =>
      matchesQuestionType(q, "MULTIPLE") ? [index] : [],
    ),
  ).toEqual([1]);
  expect(questions.map((q) => q.id)).toEqual(["one", "two", "three"]);
  const html = renderToStaticMarkup(
    <QuestionTypeFilter
      questions={questions}
      value="MULTIPLE"
      onChange={() => {}}
    />,
  );
  expect(html).toContain("Trắc nghiệm một đáp án (2)");
  expect(html).toContain("Trắc nghiệm nhiều đáp án (1)");
  expect(html).toContain("Đang xem 1/3 câu");
  expect(html).toContain("Lưu áp dụng toàn bộ câu hỏi");
});
it("keeps an empty group distinct from an import failure", () => {
  const html = renderToStaticMarkup(
    <QuestionTypeFilter
      questions={[{ correct: 0 }]}
      value="MULTIPLE"
      onChange={() => {}}
    />,
  );
  expect(html).toContain("Chưa có câu hỏi thuộc nhóm này");
  expect(html).toContain("Đang xem 0/1 câu");
});
