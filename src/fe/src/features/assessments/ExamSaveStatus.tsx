import {
  CheckCheck,
  CloudUpload,
  LoaderCircle,
  TriangleAlert,
  WifiOff,
} from "lucide-react";

export function ExamSaveStatus({
  answered,
  total,
  pending,
  saving,
  offline,
  preview,
  onRetry,
}: {
  answered: number;
  total: number;
  pending: number;
  saving: boolean;
  offline: boolean;
  preview: boolean;
  onRetry: () => void;
}) {
  const state = preview
    ? "preview"
    : offline
      ? "offline"
      : saving
        ? "saving"
        : pending
          ? "unsaved"
          : answered
            ? "saved"
            : "empty";
  const Icon =
    state === "saved"
      ? CheckCheck
      : state === "offline"
        ? WifiOff
        : state === "saving"
          ? LoaderCircle
          : state === "unsaved"
            ? TriangleAlert
            : CloudUpload;
  const label =
    state === "preview"
      ? "Chế độ xem thử"
      : state === "offline"
        ? "Kết nối gián đoạn"
        : state === "saving"
          ? "Đang lưu đáp án…"
          : state === "unsaved"
            ? `${pending} đáp án chưa lưu`
            : state === "saved"
              ? "Đã lưu đáp án"
              : "Chưa chọn đáp án";
  const detail =
    state === "preview"
      ? ""
      : state === "offline"
        ? pending
          ? `${pending} đáp án chưa lưu. Em hãy giữ trang này mở.`
          : `${answered} câu đã lưu trước đó. Em hãy giữ trang này mở.`
        : state === "unsaved"
          ? "Em hãy thử lưu lại trước khi nộp bài."
          : state === "saved"
            ? `${answered}/${total} câu đã lưu thành công.`
            : state === "empty"
              ? "Đáp án được lưu khi em chọn."
              : "Em có thể tiếp tục làm bài.";
  return (
    <div className="exam-save-status" data-save-state={state}>
      <div
        className="exam-save-message"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <Icon size={20} aria-hidden="true" />
        <div>
          <strong>{label}</strong>
          {detail && <span>{detail}</span>}
        </div>
      </div>
      {!preview && pending > 0 && !saving && (
        <button type="button" className="button secondary" onClick={onRetry}>
          Thử lưu lại
        </button>
      )}
    </div>
  );
}
