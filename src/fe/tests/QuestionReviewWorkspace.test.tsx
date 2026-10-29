import { QuestionKnowledgeFields } from "../src/shared/quiz/QuestionKnowledgeFields";
import { QuestionDraftFields } from "../src/shared/quiz/QuestionDraftFields";
import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  QuestionReviewWorkspace,
  QuestionGroupNavigation,
  questionNeedsReview,
} from "../src/shared/quiz/QuestionReviewWorkspace";
import {
  applyDeckStructure,
  DeckStructureSettings,
} from "../src/features/practice/DeckStructureSettings";

const questions = [
  {
    id: "one",
    stem: "Một byte gồm bao nhiêu bit?",
    choices: ["8", "10"],
    correct: 0,
    weight: 1,
    explanation: "Lời giải chỉ dùng trong ôn luyện",
  },
  {
    id: "multi",
    stem: "Chọn thiết bị nhập",
    choices: ["Bàn phím", "Chuột", "Loa"],
    correct: 0,
    correctAnswers: [0, 1],
    weight: 2,
  },
  {
    id: "two",
    stem: "Chọn đơn vị dung lượng",
    choices: ["Byte", "Mét"],
    correct: 0,
    weight: 3,
  },
];
it("groups questions without reordering their identity and marks exclusions and missing keys", () => {
  const html = renderToStaticMarkup(
    <QuestionGroupNavigation
      questions={[
        ...questions,
        {
          id: "missing",
          stem: "Câu thiếu đáp án",
          choices: ["A", "B"],
          correct: -1,
        },
      ]}
      index={2}
      onChange={() => {}}
      excluded={new Set(["one"])}
    />,
  );
  expect(html).toContain("Trắc nghiệm một đáp án · Câu 1 · Đã loại");
  expect(html).toContain("Trắc nghiệm một đáp án · Câu 2");
  expect(html).toContain("Trắc nghiệm một đáp án · Câu 3 · Cần kiểm tra");
  expect(html).toContain("Trắc nghiệm nhiều đáp án · Câu 1");
  expect(questions.map((q) => q.id)).toEqual(["one", "multi", "two"]);
});
it("keeps exam preview free of explanations and supports editing/excluding without student controls", () => {
  const html = renderToStaticMarkup(
    <QuestionReviewWorkspace
      questions={questions}
      allowEssay
      update={() => {}}
      onToggle={() => {}}
    />,
  );
  expect(html).not.toContain("Lời giải chỉ dùng");
  expect(html).not.toContain("Kiến thức trong bài");
  expect(html).toContain("Chỉnh sửa trực tiếp");
  expect(html).toContain("Loại khỏi đề");
  expect(html).toContain("Đáp án đúng");
  expect(html).not.toContain("Nộp bài");
  const practice = renderToStaticMarkup(
    <QuestionReviewWorkspace questions={questions} showExplanation />,
  );
  expect(practice).toContain("Lời giải chỉ dùng trong ôn luyện");
});
it("requires handling essay questions explicitly in practice", () => {
  const essay = {
    id: "essay",
    stem: "Giải thích xử lí thông tin",
    kind: "ESSAY",
    choices: [],
    rubric: "",
  };
  expect(questionNeedsReview(essay, false)).toBe(true);
  expect(questionNeedsReview(essay, true)).toBe(false);
  expect(questionNeedsReview({ ...questions[0], correct: -1 }, true)).toBe(
    true,
  );
});
it("requires the exact removed questions before reducing a group and preserves remaining points", () => {
  const counts = { SINGLE: 1, MULTIPLE: 1 };
  expect(() =>
    applyDeckStructure(questions, counts, new Set(), true, "unit"),
  ).toThrow("chọn đủ");
  expect(() =>
    applyDeckStructure(
      questions,
      counts,
      new Set(["one", "two"]),
      true,
      "unit",
    ),
  ).toThrow("chọn đủ");
  const result = applyDeckStructure(
    questions,
    counts,
    new Set(["one"]),
    true,
    "unit",
  );
  expect(result).toEqual([questions[1], questions[2]]);
  expect(result[1].weight).toBe(3);
  expect(questions).toHaveLength(3);
});
it("adds the requested typed placeholders and rejects invalid totals", () => {
  const result = applyDeckStructure(
    questions,
    { SINGLE: 2, MULTIPLE: 1, MATCHING: 3 },
    new Set(),
    false,
    "unit",
  );
  expect(result).toHaveLength(6);
  expect(
    result.slice(3).every((q) => q.kind === "MATCHING" && q.unitId === "unit"),
  ).toBe(true);
  expect(new Set(result.map((q) => q.id)).size).toBe(6);
  expect(() =>
    applyDeckStructure(
      [],
      { SINGLE: 50, MATCHING: 1 },
      new Set(),
      false,
      "unit",
    ),
  ).toThrow("tối đa 50");
  expect(() =>
    applyDeckStructure([], { SINGLE: 1.5 }, new Set(), false, "unit"),
  ).toThrow();
});
it("changes only an explicitly edited group budget, preserving exact decimal totals", () => {
  const result = applyDeckStructure(
    questions,
    { SINGLE: 2, MULTIPLE: 1 },
    new Set(),
    true,
    "unit",
    { SINGLE: 1.0001 },
  );
  expect(result.filter((q) => q.id !== "multi").map((q) => q.weight)).toEqual([
    0.5001, 0.5,
  ]);
  expect(result.find((q) => q.id === "multi")?.weight).toBe(2);
  expect(questions[0].weight).toBe(1);
  for (const points of [NaN, -1, 11, 0.0001, 1.00001])
    expect(() =>
      applyDeckStructure(
        questions,
        { SINGLE: 2, MULTIPLE: 1 },
        new Set(),
        true,
        "unit",
        { SINGLE: points },
      ),
    ).toThrow("Điểm nhóm");
});
it("shows points only for exams and keeps practice focused on question counts", () => {
  const render = (allowEssay: boolean) =>
    renderToStaticMarkup(
      <DeckStructureSettings
        questions={questions}
        allowEssay={allowEssay}
        unitId="unit"
        close={() => {}}
        apply={() => {}}
      />,
    );
  expect(render(true)).toContain("Số điểm Trắc nghiệm một đáp án");
  expect(render(true)).toContain("Tổng cộng");
  expect(render(false)).not.toContain("Số điểm");
  expect(render(false)).not.toContain("thang 10");
  expect(render(false)).toContain("Số câu Trắc nghiệm một đáp án");
});

it("removes a complete question type only through explicit IDs and keeps other groups", () => {
  const result = applyDeckStructure(
    questions,
    { SINGLE: 0, MULTIPLE: 1 },
    new Set(["one", "two"]),
    true,
    "unit",
  );
  expect(result.map((q) => q.id)).toEqual(["multi"]);
  expect(result[0].weight).toBe(2);
  const html = renderToStaticMarkup(
    <DeckStructureSettings
      questions={questions}
      allowEssay
      unitId="unit"
      close={() => {}}
      apply={() => {}}
    />,
  );
  expect(html).toContain("Xóa dạng Trắc nghiệm một đáp án");
});

it("opens answer editing with question context and accessible section tabs", () => {
  const html = renderToStaticMarkup(
    <QuestionDraftFields
      tab="answers"
      setTab={() => {}}
      question={questions[0]}
      update={() => {}}
      settings={<p>Thiết lập riêng</p>}
    />,
  );
  expect(html).toContain('role="tablist"');
  expect(html).toContain('id="draft-one-answers"');
  expect(html).toContain('aria-labelledby="draft-one-answers"');
  expect(html).toContain(questions[0].stem);
  expect(html).not.toContain("Thiết lập riêng");
});

it("renders the workspace-selected settings tab for each question", () => {
  for (const question of questions) {
    const html = renderToStaticMarkup(
      <QuestionDraftFields
        question={question}
        update={() => {}}
        tab="settings"
        setTab={() => {}}
        settings={<p>Thiết lập của {question.id}</p>}
      />,
    );
    expect(html).toContain(`aria-labelledby="draft-${question.id}-settings"`);
    expect(html).toContain(`Thiết lập của ${question.id}`);
    expect(html).not.toContain('class="question-draft-context"');
  }
});

it("derives the lesson from the existing unit and lists only its contents", () => {
  const lessons = [
    { id: "l1", title: "Bài một" },
    { id: "l2", title: "Bài hai" },
  ];
  for (const key of ["lesson_id", "lessonId"]) {
    const html = renderToStaticMarkup(
      <QuestionKnowledgeFields
        unitId="u2"
        lessons={lessons}
        units={[
          { id: "u1", title: "Nội dung bài một", [key]: "l1" },
          { id: "u2", title: "Nội dung bài hai", [key]: "l2" },
        ]}
        change={() => {}}
      />,
    );
    expect(html).toContain('value="l2" selected=""');
    expect(html).toContain('value="u2" selected=""');
    expect(html).not.toContain("Nội dung bài một");
  }
  const empty = renderToStaticMarkup(
    <QuestionKnowledgeFields
      unitId=""
      lessons={lessons}
      units={[]}
      change={() => {}}
    />,
  );
  expect(empty).toContain("Chọn bài học");
  expect(empty).toContain("disabled");
});
