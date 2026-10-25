import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  StudentExamResult,
  type ExamResult,
} from "../src/features/assessments/StudentExamResult";

const result: ExamResult = {
  total: 3,
  correct_count: 1,
  incorrect_count: 1,
  unanswered_count: 1,
  questions: [
    { id: "q3", position: 0, stem: "Câu giao đầu", outcome: "CORRECT" },
    { id: "q1", position: 1, stem: "Câu giao thứ hai", outcome: "INCORRECT" },
    { id: "q2", position: 2, stem: "Câu bỏ trống", outcome: "UNANSWERED" },
  ],
};

it("shows server grading statuses in delivered order, distinct blanks and weighted points", () => {
  const html = renderToStaticMarkup(
    <StudentExamResult
      session={{ title: "QA kết quả", score: 5, max_score: 10, result }}
      onBack={() => {}}
    />,
  );
  expect(html).toContain("Điểm gốc: 5/10");
  expect(html).toContain("Đúng");
  expect(html).toContain("Sai");
  expect(html).toContain("Chưa trả lời");
  expect(html.indexOf("Câu giao đầu")).toBeLessThan(
    html.indexOf("Câu giao thứ hai"),
  );
  expect(html.indexOf("Câu giao thứ hai")).toBeLessThan(
    html.indexOf("Câu bỏ trống"),
  );
  expect(html).toContain("Tiến bộ của em");
});

it("does not render answer keys, explanations, choices or an AI chat", () => {
  const html = renderToStaticMarkup(
    <StudentExamResult
      session={{
        title: "QA",
        score: 1,
        max_score: 3,
        questions: [
          {
            choices: ["SECRET_CHOICE"],
            correct: 0,
            explanation: "SECRET_EXPLANATION",
          },
        ],
        result,
      }}
      onBack={() => {}}
    />,
  );
  expect(html).not.toContain("SECRET_CHOICE");
  expect(html).not.toContain("SECRET_EXPLANATION");
  expect(html).not.toContain("textarea");
  expect(html).toContain("3,33");
});

it("handles an empty result without dividing by zero", () => {
  const html = renderToStaticMarkup(
    <StudentExamResult
      session={{
        title: "QA trống",
        score: 0,
        max_score: 0,
        result: {
          total: 0,
          correct_count: 0,
          incorrect_count: 0,
          unanswered_count: 0,
          questions: [],
        },
      }}
      onBack={() => {}}
    />,
  );
  expect(html).not.toMatch(/NaN|Infinity/);
  expect(html).toContain("0 câu hỏi");
});
