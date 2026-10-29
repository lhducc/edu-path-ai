import { QuestionDraftFields } from "./QuestionDraftFields";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Pencil,
  RotateCcw,
  CircleMinus,
} from "lucide-react";
import type { Row } from "../api/api";
import { QuestionDetail } from "../../features/practice/QuestionBrowser";
import { validQuestionContent } from "./QuestionEditor";
import { TeacherExplanationEditor } from "../../features/practice/TeacherExplanationEditor";
import { matchesQuestionType, type ChoiceFilter } from "./QuestionTypeFilter";
import "./QuestionReviewWorkspace.css";

export const questionGroups: { type: ChoiceFilter; title: string }[] = [
  { type: "SINGLE", title: "Trắc nghiệm một đáp án" },
  { type: "MULTIPLE", title: "Trắc nghiệm nhiều đáp án" },
  { type: "TRUE_FALSE", title: "Đúng / Sai nhiều ý" },
  { type: "SHORT_ANSWER", title: "Trả lời ngắn / Điền khuyết" },
  { type: "MATCHING", title: "Ghép nối" },
  { type: "ESSAY", title: "Tự luận" },
];

export function questionNeedsReview(q: Row, allowEssay: boolean) {
  return (
    !q.stem?.trim() ||
    q.stem.trim().length < 3 ||
    q.stem.length > 4000 ||
    !validQuestionContent(q) ||
    (!allowEssay && q.kind === "ESSAY")
  );
}

export function QuestionGroupNavigation({
  questions,
  index,
  onChange,
  excluded = new Set<string>(),
  allowEssay = true,
  action,
}: {
  questions: Row[];
  index: number;
  onChange: (index: number) => void;
  excluded?: Set<string>;
  allowEssay?: boolean;
  action?: ReactNode;
}) {
  return (
    <aside
      className="question-group-navigation"
      aria-label="Danh sách câu theo dạng"
      tabIndex={0}
    >
      <div className="question-group-heading">
        <h3>Danh sách câu</h3>
        {action}
      </div>
      {questionGroups.map((group) => {
        const rows = questions
          .map((q, i) => ({ q, i }))
          .filter(({ q }) => matchesQuestionType(q as any, group.type));
        if (!rows.length) return null;
        return (
          <section key={group.type}>
            <h4>
              {group.title} <span>({rows.length})</span>
            </h4>
            <div className="question-group-grid">
              {rows.map(({ q, i }, position) => {
                const removed = excluded.has(q.id),
                  invalid = questionNeedsReview(q, allowEssay);
                return (
                  <button
                    type="button"
                    key={q.id}
                    aria-label={`${group.title} · Câu ${position + 1}${removed ? " · Đã loại" : invalid ? " · Cần kiểm tra" : ""}`}
                    aria-current={i === index ? "step" : undefined}
                    className={`${i === index ? "active" : ""} ${removed ? "excluded" : invalid ? "needs-review" : ""}`}
                    onClick={() => onChange(i)}
                  >
                    {position + 1}
                    {removed ? (
                      <span aria-hidden="true">−</span>
                    ) : invalid ? (
                      <span aria-hidden="true">!</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </aside>
  );
}

export function QuestionReviewWorkspace({
  questions,
  allowEssay = false,
  showExplanation = false,
  excluded = new Set<string>(),
  onToggle,
  update,
  disabled = false,
  details,
}: {
  questions: Row[];
  allowEssay?: boolean;
  showExplanation?: boolean;
  excluded?: Set<string>;
  onToggle?: (id: string) => void;
  update?: (index: number, patch: Row) => void;
  disabled?: boolean;
  details?: (q: Row, index: number) => ReactNode;
}) {
  const [index, setIndex] = useState(0),
    [editing, setEditing] = useState(false);
  const [questionTab, setQuestionTab] = useState("answers");
  const q = questions[index];
  if (!q) return <p>Chưa có câu hỏi.</p>;
  const group = questionGroups.find((g) =>
    matchesQuestionType(q as any, g.type),
  );
  const position = questions
    .slice(0, index + 1)
    .filter((item) =>
      matchesQuestionType(item as any, group?.type || "ALL"),
    ).length;
  function change(next: number) {
    setIndex(next);
  }
  return (
    <div className="question-review-layout">
      <section className="question-review-panel" aria-label="Xem lại câu hỏi">
        <div className="question-review-scroll" key={q.id}>
          <div className="question-review-heading">
            <strong>
              {group?.title} · Câu {position}
            </strong>
            {excluded.has(q.id) && (
              <span className="review-excluded-label">Đã loại khỏi đề</span>
            )}
          </div>
          {questionNeedsReview(q, allowEssay) && (
            <p className="form-error" role="status">
              {q.kind === "ESSAY" && !allowEssay
                ? "Ôn luyện chưa hỗ trợ tự luận. Thầy cô đổi dạng câu hoặc loại câu này khỏi đề."
                : "Thầy cô kiểm tra nội dung và đáp án của câu này."}
            </p>
          )}
          {editing && update ? (
            <fieldset disabled={disabled} className="question-review-edit">
              <QuestionDraftFields
                tab={questionTab}
                setTab={setQuestionTab}
                key={q.id}
                question={q}
                allowEssay={allowEssay}
                update={(patch) => update(index, patch)}
                settings={
                  showExplanation || details ? (
                    <>
                      {showExplanation && (
                        <TeacherExplanationEditor
                          question={q}
                          onChange={(text, origin) =>
                            update(index, {
                              explanation: text,
                              explanationOrigin: origin,
                            })
                          }
                        />
                      )}
                      {details?.(q, index)}
                    </>
                  ) : undefined
                }
              />
            </fieldset>
          ) : (
            <QuestionDetail
              question={q}
              showExplanation={showExplanation}
              showMetadata={false}
            />
          )}
        </div>
        <div className="question-review-tools">
          <div>
            {update && (
              <button
                type="button"
                className="button secondary"
                disabled={disabled}
                onClick={() => setEditing(!editing)}
              >
                <Pencil size={17} />
                {editing ? "Xem lại câu" : "Chỉnh sửa trực tiếp"}
              </button>
            )}
            {onToggle && (
              <button
                type="button"
                className="button secondary"
                disabled={disabled}
                onClick={() => onToggle(q.id)}
              >
                {excluded.has(q.id) ? (
                  <RotateCcw size={17} />
                ) : (
                  <CircleMinus size={17} />
                )}
                {excluded.has(q.id) ? "Đưa lại vào đề" : "Loại khỏi đề"}
              </button>
            )}
          </div>
          <div>
            <button
              type="button"
              className="button secondary"
              disabled={index === 0}
              onClick={() => change(index - 1)}
            >
              <ArrowLeft size={17} />
              Câu trước
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={index === questions.length - 1}
              onClick={() => change(index + 1)}
            >
              Câu tiếp
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </section>
      <QuestionGroupNavigation
        questions={questions}
        index={index}
        onChange={change}
        excluded={excluded}
        allowEssay={allowEssay}
      />
    </div>
  );
}
