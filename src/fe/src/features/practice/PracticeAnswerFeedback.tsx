import {
  CircleCheck,
  LoaderCircle,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import "./PracticeAnswerFeedback.css";

export function PracticeAnswerFeedback({
  correct,
  loading,
  error,
  partial,
}: {
  correct?: boolean;
  loading?: boolean;
  error?: string;
  partial?: boolean;
}) {
  const tone = loading
    ? "loading"
    : error
      ? "error"
      : correct
        ? "correct"
        : "retry";
  const Icon = loading
    ? LoaderCircle
    : error
      ? TriangleAlert
      : correct
        ? CircleCheck
        : RotateCcw;
  return (
    <div
      className={`practice-answer-feedback practice-answer-feedback--${tone}`}
      role="status"
      aria-live="polite"
    >
      <span className="practice-answer-feedback-icon" aria-hidden="true">
        <Icon size={23} />
      </span>
      <div>
        <strong>
          {loading
            ? "Đang kiểm tra…"
            : error
              ? "Chưa kiểm tra được"
              : correct
                ? "Chính xác!"
                : partial
                  ? "Chưa đúng hết"
                  : "Thử lại nhé"}
        </strong>
        {!loading && (
          <p>
            {error ||
              (correct
                ? "Em đã trả lời đúng. Tiếp tục giữ nhịp học nhé!"
                : partial
                  ? "Em đã trả lời đúng một số ý. Hãy kiểm tra các ý còn lại nhé."
                  : "Lựa chọn chưa khớp đáp án. Em có thể chọn lại hoặc xem giải thích.")}
          </p>
        )}
      </div>
    </div>
  );
}
