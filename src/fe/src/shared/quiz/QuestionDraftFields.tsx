import { type ReactNode } from "react";
import type { Row } from "../api/api";
import { QuestionEditor } from "./QuestionEditor";

export function QuestionDraftFields({
  question,
  update,
  allowEssay = false,
  settings,
  tab,
  setTab,
}: {
  question: Row;
  update: (patch: Row) => void;
  allowEssay?: boolean;
  settings?: ReactNode;
  tab: string;
  setTab: (tab: string) => void;
}) {
  const tabs = [
    ["question", "Câu hỏi"],
    ["answers", "Đáp án"],
    ...(settings ? [["settings", "Thiết lập"]] : []),
  ];
  return (
    <div className={`question-draft-fields draft-${tab}`}>
      <div
        className="question-draft-tabs"
        role="tablist"
        aria-label="Chỉnh sửa câu hỏi"
      >
        {tabs.map(([key, title]) => (
          <button
            type="button"
            key={key}
            role="tab"
            id={`draft-${question.id}-${key}`}
            aria-selected={tab === key}
            aria-controls={`draft-panel-${question.id}`}
            tabIndex={tab === key ? 0 : -1}
            onClick={() => setTab(key)}
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key))
                return;
              e.preventDefault();
              const current = tabs.findIndex(([id]) => id === tab);
              const next =
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? tabs.length - 1
                    : (current +
                        (e.key === "ArrowRight" ? 1 : -1) +
                        tabs.length) %
                      tabs.length;
              setTab(tabs[next][0]);
              (
                e.currentTarget.parentElement?.children[
                  next
                ] as HTMLButtonElement
              )?.focus();
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`draft-panel-${question.id}`}
        aria-labelledby={`draft-${question.id}-${tab}`}
      >
        {tab === "question" && (
          <label>
            Nội dung câu hỏi
            <textarea
              maxLength={4000}
              value={question.stem}
              onChange={(e) => update({ stem: e.target.value })}
            />
          </label>
        )}
        {tab === "answers" && (
          <p className="question-draft-context">
            {question.stem || "Thầy cô nhập nội dung ở tab Câu hỏi."}
          </p>
        )}
        {tab !== "settings" && (
          <QuestionEditor
            question={question}
            allowEssay={allowEssay}
            update={update}
          />
        )}
        {tab === "settings" && settings}
      </div>
    </div>
  );
}
