import { useState } from "react";
import { ArrowRight, BookOpen, ClipboardCheck } from "lucide-react";
import { Modal } from "../../shared/ui/components";
import "./PracticePresentation.css";

export function PracticeStartModal({
  title,
  busy,
  blocked,
  close,
  start,
}: {
  title: string;
  busy: boolean;
  blocked: boolean;
  close: () => void;
  start: (mode: string) => void;
}) {
  const [mode, setMode] = useState("STUDY");
  return (
    <Modal title="Bắt đầu ôn luyện" close={close} busy={busy}>
      <form
        className="practice-start-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && !blocked) start(mode);
        }}
      >
        <div className="practice-start-lesson">
          <span className="practice-start-lesson-icon" aria-hidden="true">
            <BookOpen size={24} />
          </span>
          <div>
            <span>Bài ôn</span>
            <p>{title}</p>
          </div>
        </div>
        <fieldset className="practice-mode-options" disabled={busy || blocked}>
          <legend>Em muốn ôn theo cách nào?</legend>
          {[
            {
              value: "STUDY",
              label: "Ôn có hướng dẫn",
              description:
                "Biết đúng/sai ngay khi chọn. Bấm AI giải thích khi em cần hiểu rõ hơn.",
              Icon: BookOpen,
            },
            {
              value: "SELF_TEST",
              label: "Tự kiểm tra",
              description:
                "Tự làm bài không có AI. Xem kết quả và lời giải sau khi nộp.",
              Icon: ClipboardCheck,
            },
          ].map((option) => (
            <label
              className={`practice-mode-option ${mode === option.value ? "is-selected" : ""}`}
              key={option.value}
            >
              <input
                type="radio"
                name="practice-mode"
                value={option.value}
                checked={mode === option.value}
                onChange={() => setMode(option.value)}
              />
              <span className="practice-mode-icon" aria-hidden="true">
                <option.Icon size={24} />
              </span>
              <span className="practice-mode-copy">
                <strong>{option.label}</strong>
                <span>{option.description}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="practice-start-note">
          Cả hai chế độ đều không giới hạn thời gian. Chỉ lưu kết quả khi em nộp
          bài.
        </p>
        <div className="practice-start-actions">
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={close}
          >
            Quay lại
          </button>
          <button
            type="submit"
            className="button primary"
            disabled={busy || blocked}
          >
            {busy ? "Đang mở bài…" : "Bắt đầu"}
            <ArrowRight size={18} />
          </button>
        </div>
      </form>
    </Modal>
  );
}
