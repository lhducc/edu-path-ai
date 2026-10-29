import { NumberInput } from "../../shared/ui/NumberInput";
import "./AIQuestionSource.css";
import { useRef, useState } from "react";
import { api, type Row } from "../../shared/api/api";
import { Modal } from "../../shared/ui/components";
export function AIQuestionSource({
  lessons,
  close,
  add,
}: {
  lessons: Row[];
  close: () => void;
  add: (q: Row[]) => void;
}) {
  const [lesson, setLesson] = useState(lessons[0]?.id || "");
  const [count, setCount] = useState(5);
  const [draft, setDraft] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);
  return (
    <Modal
      title="AI hỗ trợ soạn câu hỏi"
      busy={busy}
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="ai-question-source">
        <label>
          Bài học
          <select
            value={lesson}
            disabled={busy}
            onChange={(e) => {
              setLesson(e.target.value);
              setDraft([]);
            }}
          >
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Số câu
          <NumberInput
            min={1}
            max={10}
            value={count}
            disabled={busy}
            onChange={(e) => {
              setCount(Number(e.target.value));
              setDraft([]);
            }}
          />
        </label>
        <p className="muted">
          Chỉ dùng nội dung đã xuất bản. Thầy cô cần kiểm tra từng câu trước khi
          duyệt bộ đề.
        </p>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button
          className="button secondary"
          disabled={
            busy ||
            !lesson ||
            !Number.isInteger(count) ||
            count < 1 ||
            count > 10
          }
          onClick={async () => {
            if (sending.current) return;
            sending.current = true;
            setBusy(true);
            setError("");
            setDraft([]);
            try {
              const qs = await api<Row[]>("/generate-questions", "POST", {
                lessonId: lesson,
                count,
              });
              setDraft(
                qs.map((q) => ({
                  ...q,
                  id: crypto.randomUUID(),
                  origin: "AI",
                })),
              );
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
              sending.current = false;
            }
          }}
        >
          {busy ? "Đang soạn câu hỏi…" : "Tạo bản nháp AI"}
        </button>
        {draft.map((q, i) => (
          <article key={q.id} className="panel">
            <h3>
              {i + 1}. {q.stem}
            </h3>
            <ol type="A">
              {q.choices.map((c: string, n: number) => (
                <li key={n}>
                  {c}
                  {n === q.correct ? " ✓" : ""}
                </li>
              ))}
            </ol>
            <p>{q.explanation}</p>
          </article>
        ))}
        {!!draft.length && (
          <button
            className="button primary"
            disabled={busy}
            onClick={() => add(draft)}
          >
            Đưa {draft.length} câu vào bản nháp để chỉnh sửa
          </button>
        )}
      </div>
    </Modal>
  );
}
