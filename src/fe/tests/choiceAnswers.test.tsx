import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  matchesChoices,
  answeredChoices,
  validChoiceQuestion,
} from "../src/shared/quiz/choiceAnswers";
import { QuizTakingTemplate } from "../src/shared/quiz/QuizTakingTemplate";
import { parseWordParagraphs } from "../src/features/practice/wordQuestions";

const q = {
  id: "q",
  stem: "Chọn thiết bị nhập",
  choices: ["Bàn phím", "Loa", "Chuột", "Máy in", "Micro"],
  correct: 0,
  correctAnswers: [0, 2, 4],
};
it("scores multi-choice as an exact unordered set and counts only actual answers", () => {
  expect(matchesChoices(q, undefined, [4, 0, 2])).toBe(true);
  for (const values of [[0, 2], [0, 2, 4, 1], [0, 0, 2], []])
    expect(matchesChoices(q, 0, values)).toBe(false);
  expect(answeredChoices({ a: 0 }, { b: [1], c: [] })).toEqual({ a: 0, b: 0 });
  expect(validChoiceQuestion(q)).toBe(true);
  expect(validChoiceQuestion({ ...q, correctAnswers: [0] })).toBe(false);
});
it("uses checkboxes for multi-choice in the shared official-test template without exposing the key", () => {
  const html = renderToStaticMarkup(
    <QuizTakingTemplate
      kind="exam"
      questions={[{ ...q, correctAnswers: undefined, multiple: true }]}
      index={0}
      answers={{}}
      selections={{ q: [2, 4] }}
      flags={{}}
      onQuestionChange={() => {}}
      onAnswer={() => {}}
      onSelections={() => {}}
      onFlag={() => {}}
      summary="Đã trả lời 1/1"
      submitAction={<button>Nộp bài</button>}
    />,
  );
  expect((html.match(/type="checkbox"/g) || []).length).toBe(5);
  expect((html.match(/checked=""/g) || []).length).toBe(2);
  expect(html).toContain("Chọn tất cả đáp án đúng");
  expect(html).not.toContain("Đáp án đúng");
  expect(html).not.toContain("<textarea");
});
it("imports two, three and five options without inserting or dropping any", () => {
  for (const n of [2, 3, 5]) {
    const rows = [
      { text: "Câu 1: Nội dung câu hỏi\n" },
      ...Array.from({ length: n }, (_, i) => ({
        text: `${String.fromCharCode(65 + i)}. Phương án ${i + 1}\n`,
        underline: i === n - 1,
      })),
    ];
    const parsed = parseWordParagraphs([rows])[0];
    expect(parsed.choices.length).toBe(n);
    expect(parsed.correct).toBe(n - 1);
  }
});
