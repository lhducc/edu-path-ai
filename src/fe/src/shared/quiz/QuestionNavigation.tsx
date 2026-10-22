import { ArrowLeft, ArrowRight, Flag, RotateCcw } from "lucide-react";

export function QuestionActions({
  answered,
  flagged,
  onClear,
  onFlag,
  disabled = false,
}: {
  answered: boolean;
  flagged: boolean;
  onClear?: () => void;
  onFlag: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="question-tools">
      {onClear && (
        <button
          className="button secondary"
          disabled={disabled || !answered}
          aria-label="Bỏ chọn đáp án"
          title="Bỏ chọn đáp án"
          onClick={onClear}
        >
          <RotateCcw size={16} />
          <span className="question-tool-label">Bỏ chọn đáp án</span>
        </button>
      )}
      <button
        className={`button secondary ${flagged ? "is-flagged" : ""}`}
        aria-pressed={flagged}
        aria-label={flagged ? "Bỏ đánh dấu" : "Đánh dấu xem lại"}
        title={flagged ? "Bỏ đánh dấu" : "Đánh dấu xem lại"}
        disabled={disabled}
        onClick={onFlag}
      >
        <Flag size={16} />
        <span className="question-tool-label">
          {flagged ? "Bỏ đánh dấu" : "Đánh dấu xem lại"}
        </span>
      </button>
    </div>
  );
}

export function questionGridDensity(count: number) {
  return count <= 10 ? "roomy" : count <= 30 ? "regular" : "dense";
}

export function QuestionStepControls({
  index,
  total,
  onChange,
}: {
  index: number;
  total: number;
  onChange: (index: number) => void;
}) {
  return (
    <div className="question-navigation">
      <button
        className="button secondary"
        disabled={index === 0}
        onClick={() => onChange(index - 1)}
      >
        <ArrowLeft size={16} />
        Câu trước
      </button>
      <button
        className="button secondary"
        disabled={index === total - 1}
        onClick={() => onChange(index + 1)}
      >
        Câu tiếp
        <ArrowRight size={16} />
      </button>
    </div>
  );
}

export function QuestionNavigation({
  questions,
  answers,
  index,
  onChange,
  showControls = true,
  flags = {},
}: {
  questions: { id: string }[];
  answers: Record<string, number>;
  index: number;
  onChange: (index: number) => void;
  showControls?: boolean;
  flags?: Record<string, boolean>;
}) {
  return (
    <nav className="attempt-navigation" aria-label="Chuyển câu hỏi">
      {showControls && (
        <QuestionStepControls
          index={index}
          total={questions.length}
          onChange={onChange}
        />
      )}
      <div
        className={`question-index question-grid-${questionGridDensity(questions.length)} ${questions.length > 60 ? "question-grid-scroll" : ""}`}
        tabIndex={questions.length > 60 ? 0 : undefined}
        aria-label="Lưới câu hỏi"
      >
        {questions.map((q, i) => (
          <button
            key={q.id}
            aria-label={`Câu ${i + 1}, ${answers[q.id] !== undefined ? "đã chọn đáp án" : "chưa trả lời"}${flags[q.id] ? ", đã đánh dấu" : ""}`}
            aria-current={index === i ? "step" : undefined}
            className={`${answers[q.id] !== undefined ? "answered" : ""} ${index === i ? "current" : ""} ${flags[q.id] ? "flagged" : ""}`}
            onClick={() => onChange(i)}
          >
            {i + 1}
            {flags[q.id] && (
              <Flag className="question-flag" size={10} aria-hidden="true" />
            )}
          </button>
        ))}
      </div>
      <small>Viền xanh: đang xem · Nền xanh: đã trả lời · ⚑: xem lại</small>
    </nav>
  );
}
