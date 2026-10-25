import { useRef, useState } from "react";
import { api } from "../../shared/api/api";

export function AIFeedback({
  studentId,
  attemptId,
  onDraft,
  disabled = false,
}: {
  studentId?: string;
  attemptId?: string;
  onDraft?: (text: string, artifactId?: string) => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);
  return (
    <div className="ai-feedback">
      {text && !onDraft && <p style={{ whiteSpace: "pre-wrap" }}>{text}</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="button secondary"
        disabled={busy || disabled}
        onClick={async () => {
          if (sending.current || disabled) return;
          sending.current = true;
          setBusy(true);
          setError("");
          try {
            const r = await api("/ai-feedback", "POST", {
              studentId,
              attemptId,
            });
            setText(r.text);
            onDraft?.(r.text, r.artifactId);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
            sending.current = false;
          }
        }}
      >
        {busy
          ? "Đang viết nhận xét…"
          : onDraft
            ? "AI gợi ý nhận xét"
            : "Xem nhận xét AI"}
      </button>
      {onDraft && (
        <p className="muted">
          Thầy cô kiểm tra và chỉnh sửa trước khi lưu nhận xét.
        </p>
      )}
    </div>
  );
}
