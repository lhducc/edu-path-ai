import { expect, it } from "vitest";
import { hasUnsavedDeckChanges } from "../src/features/practice/QuizWorkspace";

it("only warns for changed or new unsaved decks", () => {
  const saved = {
    id: "deck-1",
    title: "Bài ôn",
    reviewed: true,
    questions: [{ id: "q-1", stem: "Câu hỏi", choices: ["A", "B"] }],
  };
  const draft = structuredClone(saved);
  expect(hasUnsavedDeckChanges(draft, saved)).toBe(false);
  draft.title = "Tên mới";
  expect(hasUnsavedDeckChanges(draft, saved)).toBe(true);
  draft.title = saved.title;
  expect(hasUnsavedDeckChanges(draft, saved)).toBe(false);
  draft.questions[0].choices[1] = "Đáp án mới";
  expect(hasUnsavedDeckChanges(draft, saved)).toBe(true);
  expect(saved.questions[0].choices[1]).toBe("B");
  expect(hasUnsavedDeckChanges(saved, null)).toBe(true);
});
