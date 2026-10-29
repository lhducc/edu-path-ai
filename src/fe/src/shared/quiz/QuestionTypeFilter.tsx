import { isMultipleChoice, type ChoiceQuestion } from "./choiceAnswers";
import { questionKindNames } from "./QuestionEditor";

export type ChoiceFilter =
  | "ALL"
  | "SINGLE"
  | "MULTIPLE"
  | "TRUE_FALSE"
  | "SHORT_ANSWER"
  | "MATCHING"
  | "ESSAY";
export const matchesQuestionType = (
  question: ChoiceQuestion & { kind?: string },
  filter: ChoiceFilter,
) =>
  filter === "ALL" ||
  (filter === "SINGLE" || filter === "MULTIPLE"
    ? (!question.kind || question.kind === "CHOICE") &&
      isMultipleChoice(question) === (filter === "MULTIPLE")
    : question.kind === filter);

export function QuestionTypeFilter({
  questions,
  value,
  onChange,
}: {
  questions: (ChoiceQuestion & { kind?: string })[];
  value: ChoiceFilter;
  onChange: (value: ChoiceFilter) => void;
}) {
  const count = (filter: ChoiceFilter) =>
    questions.filter((q) => matchesQuestionType(q, filter)).length;
  return (
    <div className="quiz-preview-filter">
      <label>
        Xem dạng câu hỏi
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as ChoiceFilter)}
        >
          <option value="ALL">Tất cả câu hỏi ({questions.length})</option>
          <option value="SINGLE">
            Trắc nghiệm một đáp án ({count("SINGLE")})
          </option>
          <option value="MULTIPLE">
            Trắc nghiệm nhiều đáp án ({count("MULTIPLE")})
          </option>
          {(["TRUE_FALSE", "SHORT_ANSWER", "MATCHING", "ESSAY"] as const).map(
            (kind) => (
              <option key={kind} value={kind}>
                {questionKindNames[kind]} ({count(kind)})
              </option>
            ),
          )}
        </select>
      </label>
      <p role="status">
        Đang xem {count(value)}/{questions.length} câu. Lưu áp dụng toàn bộ câu
        hỏi.
      </p>
      {!count(value) && <p>Chưa có câu hỏi thuộc nhóm này.</p>}
    </div>
  );
}
