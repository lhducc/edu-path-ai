import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QuizTakingTemplate, type QuizKind } from "../src/shared/quiz/QuizTakingTemplate";

const props = {
  questions: [
    { id: "q1", stem: "Câu hỏi chung", choices: ["A", "B", "C", "D"] },
  ],
  index: 0,
  answers: {},
  flags: { q1: true },
  onQuestionChange: () => {},
  onAnswer: () => {},
  onClear: () => {},
  onFlag: () => {},
  summary: "Đã trả lời 0/1",
  submitAction: <button>Nộp bài</button>,
};

it("never renders interactive AI chat in the exam variant", () => {
  const html = renderToStaticMarkup(
    <QuizTakingTemplate {...props} kind="exam" />,
  );
  expect(html).toContain("Tạm khóa trong bài kiểm tra");
  expect(html).toContain("Bạn cứ bình tĩnh");
  expect(html).not.toContain("<textarea");
  expect(html).not.toContain("Gửi tin nhắn");
  expect(html).not.toContain("Gợi ý từng bước");
});

it("uses the same question controls and map across all quiz kinds without creating academic workflows", () => {
  for (const kind of [
    "practice",
    "exam",
    "mini",
    "path",
    "self-study",
  ] as QuizKind[]) {
    const html = renderToStaticMarkup(
      <QuizTakingTemplate {...props} kind={kind} />,
    );
    expect(html).toContain(`data-quiz-kind="${kind}"`);
    expect(html).toContain("Câu hỏi chung");
    expect(html).toContain("Bỏ chọn đáp án");
    expect(html).toContain("đã đánh dấu");
    expect(html).toContain("mobile-study-jumps");
  }
});

it("does not show the local chat when a practice caller has no assistant connection", () => {
  const html = renderToStaticMarkup(
    <QuizTakingTemplate
      {...props}
      kind="practice"
      assistantAvailable={false}
    />,
  );
  expect(html).toContain("Trợ lí AI chưa được kết nối");
  expect(html).not.toContain("<textarea");
});

it('places persistence feedback outside question scrolling and keeps monitoring rules separate from AI',()=>{
 const html=renderToStaticMarkup(<QuizTakingTemplate {...props} kind="exam" monitoringEnabled saveStatus={<span>SAVE_FEEDBACK</span>}/>);
 expect(html.indexOf('SAVE_FEEDBACK')).toBeGreaterThan(html.indexOf('practice-question-map'));
 expect(html.indexOf('SAVE_FEEDBACK')).toBeLessThan(html.indexOf('Giám sát phòng kiểm tra'));
 expect(html.indexOf('Giám sát phòng kiểm tra')).toBeLessThan(html.indexOf('assistant-locked'));
 expect(html).not.toContain('assistant-session-status');
 expect(html).not.toContain('exam-warning');
 const preview=renderToStaticMarkup(<QuizTakingTemplate {...props} kind="exam"/>);
 expect(preview).not.toContain('Giám sát phòng kiểm tra');
});
