import { expect, it } from "vitest";
import {
  practiceCounts,
  practiceCountLabel,
} from "../src/features/practice/practiceCounts";
import { renderToStaticMarkup } from "react-dom/server";
import { PracticeHistory } from "../src/features/practice/PracticeHistory";

it("counts whole questions without using their weights or awarding partial points", () => {
  const attempt = {
    questions: [
      {
        id: "a",
        kind: "TRUE_FALSE",
        weight: 9,
        choices: [],
        statements: [
          { id: "yes", text: "yes", correct: true },
          { id: "no", text: "no", correct: false },
        ],
      },
      { id: "b", weight: 0.25, choices: ["a", "b"], correct: 0 },
      { id: "c", weight: 80, choices: ["a", "b"], correct: 0 },
    ],
    responses: { a: { statements: { yes: true, no: true } } },
    answers: { b: 0 },
  };
  expect(practiceCounts(attempt)).toEqual({
    correctCount: 1,
    wrongCount: 1,
    unansweredCount: 1,
  });
  expect(practiceCountLabel(attempt)).toBe("1 đúng · 1 sai · 1 chưa trả lời");
  const html = renderToStaticMarkup(
    <PracticeHistory
      attempts={[
        {
          ...attempt,
          id: "attempt",
          submittedAt: "2026-10-28T00:00:00Z",
          total: 3,
          score: 1,
          partialCount: 1,
        },
      ]}
      deliveries={[]}
      review={() => {}}
    />,
  );
  expect(html).toContain("1 đúng · 1 sai · 1 chưa trả lời");
  expect(html).not.toContain("đúng một phần");
});
it("uses server counts even when question keys are hidden and preserves legacy count records", () => {
  expect(
    practiceCounts({ correctCount: 2, wrongCount: 1, unansweredCount: 3 }),
  ).toEqual({ correctCount: 2, wrongCount: 1, unansweredCount: 3 });
  expect(practiceCounts({ score: 2, total: 5 })).toEqual({
    correctCount: 2,
    wrongCount: 3,
    unansweredCount: 0,
  });
});
