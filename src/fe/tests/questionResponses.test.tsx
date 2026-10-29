import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  answeredQuestions,
  normalizeShortAnswer,
  responseComplete,
  responseOutcome,
  type StructuredQuestion,
} from "../src/shared/quiz/questionResponses";
import { QuizTakingTemplate } from "../src/shared/quiz/QuizTakingTemplate";
import { StudentExamResult } from "../src/features/assessments/StudentExamResult";
import { createPrototype } from "../src/preview/prototype";

const tf: StructuredQuestion = {
  id: "tf",
  stem: "Xét các ý",
  choices: [],
  kind: "TRUE_FALSE",
  statements: [
    { id: "a", text: "Bàn phím nhập", correct: true },
    { id: "b", text: "Loa nhập", correct: false },
  ],
};
it("counts false as an answer, requires every part before guided submission, and keeps partial distinct", () => {
  expect(
    answeredQuestions(
      {},
      {},
      { tf: { statements: { a: false } }, empty: { text: " " } },
    ),
  ).toEqual({ tf: 0 });
  expect(responseComplete(tf, { statements: { a: false } })).toBe(false);
  expect(responseComplete(tf, { statements: { a: false, b: false } })).toBe(
    true,
  );
  expect(
    responseOutcome(tf, undefined, [], { statements: { a: false, b: false } }),
  ).toBe("PARTIAL");
  expect(responseOutcome(tf)).toBe("UNANSWERED");
});
it("matches Unicode/case/whitespace while retaining Vietnamese accents and punctuation", () => {
  const q: StructuredQuestion = {
    id: "short",
    stem: "Tên thiết bị",
    kind: "SHORT_ANSWER",
    choices: [],
    acceptedAnswers: ["Bàn phím"],
  };
  expect(responseOutcome(q, undefined, [], { text: " BÀN   PHÍM " })).toBe(
    "CORRECT",
  );
  for (const text of ["ban phim", "Bàn phím."])
    expect(responseOutcome(q, undefined, [], { text })).toBe("INCORRECT");
  expect(normalizeShortAnswer(" BÀN   PHÍM ")).toBe("bàn phím");
});
it("grades matching per pair and does not give missing selections credit", () => {
  const q: StructuredQuestion = {
    id: "match",
    stem: "Ghép nối",
    kind: "MATCHING",
    choices: ["Nhập", "Xuất"],
    left: [
      { id: "a", text: "Bàn phím" },
      { id: "b", text: "Loa" },
    ],
    correctMatches: { a: 0, b: 1 },
  };
  expect(responseOutcome(q, undefined, [], { matches: { a: 0 } })).toBe(
    "PARTIAL",
  );
  expect(responseComplete(q, { matches: { a: 0 } })).toBe(false);
  expect(responseOutcome(q, undefined, [], { matches: { a: 0, b: 1 } })).toBe(
    "CORRECT",
  );
});
it("renders typed controls in the shared exam layout without keys or chat", () => {
  const publicTf = {
    ...tf,
    statements: tf.statements?.map(({ id, text }) => ({ id, text })),
  };
  const html = renderToStaticMarkup(
    <QuizTakingTemplate
      kind="exam"
      questions={[publicTf]}
      index={0}
      answers={{}}
      responses={{ tf: { statements: { a: false } } }}
      flags={{}}
      onQuestionChange={() => {}}
      onAnswer={() => {}}
      onFlag={() => {}}
      summary="Đã trả lời 1/1"
      submitAction={<button>Nộp bài</button>}
    />,
  );
  expect((html.match(/type="radio"/g) || []).length).toBe(4);
  expect((html.match(/checked=""/g) || []).length).toBe(1);
  expect(html).not.toContain("correct");
  expect(html).not.toContain("<textarea");
  expect(html).toContain("Trợ lí AI đã khóa");
});
it("shows aggregate partial count but no question detail before teacher review", () => {
  const html = renderToStaticMarkup(
    <StudentExamResult
      session={{
        title: "Kiểm tra",
        score: 6,
        max_score: 10,
        result: {
          total: 3,
          correct_count: 1,
          incorrect_count: 0,
          unanswered_count: 0,
          partial_count: 2,
          questions: [
            { id: "tf", position: 0, stem: "KEY_PRIVATE", outcome: "PARTIAL" },
          ],
        },
      }}
    />,
  );
  expect(html).toContain("Đúng một phần");
  expect(html).not.toContain("KEY_PRIVATE");
});
it("preview preserves typed public controls, hides keys and records partial submitted history", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const data = p.overview();
  const deck = await p.request("/decks", "POST", {
    title: "Typed fixture",
    subject: "TIN6",
    grade: 6,
    intendedUse: "PRACTICE",
    reviewed: true,
    questions: [
      { ...tf, unitId: data.units[0].id, weight: 1, difficulty: "EASY" },
    ],
  });
  await p.request("/deliveries", "POST", {
    deckId: deck.id,
    classIds: ["preview-6a"],
    type: "PRACTICE",
  });
  p.role("STUDENT");
  const delivery = (await p.request("/deliveries")).find(
    (d: any) => d.title === "Typed fixture",
  );
  expect(delivery.questions[0].kind).toBe("TRUE_FALSE");
  expect(delivery.questions[0].statements).toEqual(
    tf.statements?.map(({ id, text }) => ({ id, text })),
  );
  expect(JSON.stringify(delivery.questions)).not.toContain('"correct"');
  const run = await p.request("/practice-runs", "POST", {
    deliveryId: delivery.id,
    requestId: "typed-self",
    mode: "SELF_TEST",
  });
  const result = await p.request("/quiz-attempts", "POST", {
    deliveryId: delivery.id,
    runId: run.id,
    requestId: run.requestId,
    answers: {},
    selections: {},
    responses: { tf: { statements: { a: true } } },
  });
  expect(result.partialCount).toBe(1);
  expect(result.score).toBe(0);
  expect((await p.request("/quiz-attempts"))[0].responses.tf.statements.a).toBe(
    true,
  );
});
