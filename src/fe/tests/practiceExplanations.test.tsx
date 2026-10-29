import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createPrototype } from "../src/preview/prototype";
import type { Row } from "../src/shared/api/api";
import { PracticeExplanationPanel } from "../src/features/practice/PracticeExplanationPanel";
import { TeacherExplanationEditor } from "../src/features/practice/TeacherExplanationEditor";

it("starts practice with an explanation button, without opening chat or requiring teacher text", () => {
  const question = {
    id: "q",
    stem: "Question",
    choices: ["A", "B"],
    correct: 0,
    unitId: "p1",
    explanation: "",
  };
  const student = renderToStaticMarkup(
    <PracticeExplanationPanel
      runId="run"
      deliveryId="delivery"
      question={question}
      number={1}
    />,
  );
  expect(student).toContain("AI giải thích");
  expect(student).not.toContain("<textarea");
  expect(student).not.toContain("Gửi tin nhắn");
  const teacher = renderToStaticMarkup(
    <TeacherExplanationEditor question={question} onChange={() => {}} />,
  );
  expect(teacher).toContain("Không bắt buộc");
  expect(teacher).toContain("Nhờ AI gợi ý giải thích");
  expect(teacher).not.toContain("required=");
});

it("opens follow-up only after explanation and keeps fallback distinct from teacher drafts", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const q: Row = { ...p.question(1), explanation: "" };
  const deck = await p.request("/decks", "POST", {
    title: "Explanation flow fixture",
    subject: "TIN6",
    grade: 6,
    intendedUse: "PRACTICE",
    reviewed: true,
    questions: [q],
  });
  const draft = await p.request("/question-explanations/draft", "POST", {
    question: q,
  });
  expect(draft.draft).toBe(true);
  expect(
    (await p.request("/decks")).find((d: any) => d.id === deck.id).questions[0]
      .explanation,
  ).toBe("");
  await p.request("/deliveries", "POST", {
    deckId: deck.id,
    type: "PRACTICE",
    classIds: ["preview-6a"],
  });
  const delivery = (await p.request("/deliveries")).at(-1);
  p.role("STUDENT");
  const run = await p.request("/practice-runs", "POST", {
    deliveryId: delivery.id,
    requestId: "explanation-flow",
    mode: "STUDY",
  });
  const chat = {
    deliveryId: delivery.id,
    questionId: q.id,
    message: "Em chưa hiểu",
  };
  await expect(p.request("/assistant", "POST", chat)).rejects.toThrow(
    "mở giải thích",
  );
  const first = await p.request(
    `/practice-runs/${run.id}/explanation`,
    "POST",
    { questionId: q.id },
  );
  expect(first.source).toBe("AI");
  expect(first.cached).toBe(false);
  const second = await p.request(
    `/practice-runs/${run.id}/explanation`,
    "POST",
    { questionId: q.id },
  );
  expect(second.cached).toBe(true);
  expect((await p.request("/assistant", "POST", chat)).answer).toBeTruthy();
  await p.request(`/practice-runs/${run.id}/abandon`, "POST", {});
  const self = await p.request("/practice-runs", "POST", {
    deliveryId: delivery.id,
    requestId: "self-explanation",
    mode: "SELF_TEST",
  });
  await expect(
    p.request(`/practice-runs/${self.id}/explanation`, "POST", {
      questionId: q.id,
    }),
  ).rejects.toThrow();
  const submitted = await p.request("/quiz-attempts", "POST", {
    deliveryId: delivery.id,
    runId: self.id,
    requestId: "self-explanation",
    answers: {},
  });
  expect(submitted.runId).toBe(self.id);
  await expect(
    p.request("/assistant", "POST", { ...chat, runId: self.id }),
  ).rejects.toThrow("mở giải thích");
  await p.request(`/practice-runs/${self.id}/explanation`, "POST", {
    questionId: q.id,
  });
  expect(
    (await p.request("/assistant", "POST", { ...chat, runId: self.id })).answer,
  ).toBeTruthy();
  const current = await p.request("/practice-runs", "POST", {
    deliveryId: delivery.id,
    requestId: "next-study-explanation",
    mode: "STUDY",
  });
  await expect(p.request("/assistant", "POST", chat)).rejects.toThrow(
    "mở giải thích",
  );
  expect(
    (await p.request("/assistant", "POST", { ...chat, runId: self.id })).answer,
  ).toBeTruthy();
  await expect(
    p.request("/assistant", "POST", { ...chat, runId: "foreign" }),
  ).rejects.toThrow();
  await p.request(`/practice-runs/${current.id}/abandon`, "POST", {});
});
