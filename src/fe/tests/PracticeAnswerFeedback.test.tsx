import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PracticeAnswerFeedback } from "../src/features/practice/PracticeAnswerFeedback";
import { QuizTakingTemplate } from "../src/shared/quiz/QuizTakingTemplate";

it("announces pending and failed checks without claiming a wrong answer", () => {
  const pending = renderToStaticMarkup(<PracticeAnswerFeedback loading />);
  expect(pending).toContain('role="status"');
  expect(pending).toContain("Đang kiểm tra");
  expect(pending).not.toContain("Thử lại nhé");
  const error = renderToStaticMarkup(
    <PracticeAnswerFeedback error="Mất kết nối" />,
  );
  expect(error).toContain("Mất kết nối");
  expect(error).not.toContain("Lựa chọn chưa khớp");
});

it("keeps correctness effects out of official exams and self-test callers", () => {
  const props = {
    questions: [{ id: "q", stem: "Q", choices: ["A", "B"] }],
    index: 0,
    answers: { q: 0 },
    flags: {},
    onQuestionChange: () => {},
    onAnswer: () => {},
    onFlag: () => {},
    summary: "",
    submitAction: null,
    answerState: "correct" as const,
    answerFeedback: <PracticeAnswerFeedback correct />,
  };
  const study = renderToStaticMarkup(
    <QuizTakingTemplate {...props} kind="practice" />,
  );
  expect(study).toContain('data-answer-state="correct"');
  expect(study).toContain("Chính xác!");
  for (const mode of [
    { kind: "exam" as const, assistantAvailable: true },
    { kind: "practice" as const, assistantAvailable: false },
  ]) {
    const hidden = renderToStaticMarkup(
      <QuizTakingTemplate {...props} {...mode} />,
    );
    expect(hidden).not.toContain("data-answer-state");
    expect(hidden).not.toContain("Chính xác!");
  }
});

it("explains incomplete correctness without awarding points", () => {
 const html = renderToStaticMarkup(<PracticeAnswerFeedback partial />);
 expect(html).toContain("Chưa đúng hết");
 expect(html).not.toContain("điểm");
});
