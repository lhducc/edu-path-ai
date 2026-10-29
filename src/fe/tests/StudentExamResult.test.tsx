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
it("shows the auto portion on its own denominator while essays wait, without exposing details", () => {
  const html = renderToStaticMarkup(
    <StudentExamResult
      session={{
        title: "Mixed",
        score: null,
        max_score: 10,
        auto_score: 7,
        auto_max_score: 7,
        pending_count: 1,
        result: { ...result, pending_count: 1 },
      }}
    />,
  );
  expect(html).toContain("Chờ giáo viên chấm");
  expect(html).toContain("7<small>/7</small>");
  expect(html).not.toContain("/10");
  expect(html).not.toContain("Câu giao đầu");
});
it("does not invent a zero score for an all-essay submission", () => {
  const html = renderToStaticMarkup(
    <StudentExamResult
      session={{
        title: "Essay",
        score: null,
        max_score: 10,
        auto_score: 0,
        auto_max_score: 0,
        pending_count: 2,
        result: { ...result, pending_count: 2 },
      }}
    />,
  );
  expect(html).toContain("Chờ giáo viên chấm");
  expect(html).toContain("<strong>—</strong>");
  expect(html).not.toMatch(/NaN|Infinity|\/10|\/0/);
});
it("keeps quarter-point scores visible without rounding them to a whole or tenth", () => {
  const html = renderToStaticMarkup(
    <StudentExamResult
      session={{ title: "Decimal fixture", score: 0.25, max_score: 10, result }}
    />,
  );
  expect(html).toContain("0,25");
});

it("shows server grading statuses in delivered order, distinct blanks and weighted points", () => {
  const html = renderToStaticMarkup(
    <StudentExamResult
      session={{
        title: "QA kết quả",
        score: 5,
        max_score: 10,
        review_released_at: "2026-10-26",
        result,
      }}
    />,
  );
  expect(html).toContain("/10");
  expect(html).toContain("Đúng");
  expect(html).toContain("Sai");
  expect(html).toContain("Chưa trả lời");
  expect(html.indexOf("Câu giao đầu")).toBeLessThan(
    html.indexOf("Câu giao thứ hai"),
  );
  expect(html.indexOf("Câu giao thứ hai")).toBeLessThan(
    html.indexOf("Câu bỏ trống"),
  );
  expect(html).not.toContain("Chi tiết từng câu và đáp án được giữ kín");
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
    />,
  );
  expect(html).not.toContain("SECRET_CHOICE");
  expect(html).not.toContain("SECRET_EXPLANATION");
  expect(html).not.toContain("Câu giao đầu");
  expect(html).toContain("Điểm phần tự chấm");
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
    />,
  );
  expect(html).not.toMatch(/NaN|Infinity/);
  expect(html).toContain("0 câu hỏi");
});
