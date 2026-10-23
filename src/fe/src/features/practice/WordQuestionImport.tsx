import { useRef, useState } from "react";
import type { Context } from "../../app/App";
import { api, type Row } from "../../shared/api/api";
import { Modal } from "../../shared/ui/components";
import { FileInput } from "../../shared/ui/Feedback";
import { readWordQuestions } from "./wordQuestions";
import "./WordQuestionImport.css";

export function WordQuestionImport({
  ctx,
  close,
  add,
  bank = false,
}: {
  ctx: Context;
  close: () => void;
  add: (
    questions: Row[],
    classId: string,
    purpose: string,
    importId: string,
  ) => Promise<void>;
  bank?: boolean;
}) {
  const [classId, setClass] = useState(ctx.data.classes?.[0]?.id || "");
  const [lesson, setLesson] = useState(ctx.data.lessons?.[0]?.id || "");
  const [purpose, setPurpose] = useState("TEST"),
    [questions, setQuestions] = useState<Row[]>([]);
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [reviewed, setReviewed] = useState(false);
  const sending = useRef(false),
    batch = useRef(crypto.randomUUID());
  const units: Row[] = (ctx.data.units || []).filter(
    (u: Row) => (u.lesson_id || u.lessonId) === lesson,
  );
  const valid =
    questions.length > 0 &&
    questions.every(
      (q) =>
        q.stem.trim().length >= 3 &&
        q.stem.length <= 4000 &&
        q.choices.length === 4 &&
        q.choices.every((c: string) => c.trim() && c.length <= 2000) &&
        new Set(q.choices).size === 4 &&
        q.correct >= 0 &&
        q.correct < 4 &&
        units.some((u) => u.id === q.unitId),
    );
  function update(index: number, patch: Row) {
    setReviewed(false);
    setQuestions((rows) =>
      rows.map((q, i) => (i === index ? { ...q, ...patch } : q)),
    );
  }
  async function run(kind: string, fn: () => Promise<void>) {
    if (sending.current) return;
    sending.current = true;
    setBusy(kind);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      sending.current = false;
      setBusy("");
    }
  }
  return (
    <Modal title="Nhập câu hỏi từ Word" busy={!!busy} close={close}>
      <div className="word-import">
        <p>
          File .docx, tối đa 10 MB và 20 câu. Dùng nhãn A. B. C. D.; gạch chân
          nhãn hoặc toàn bộ phương án đúng. Câu thiếu hoặc có nhiều đáp án gạch
          chân cần chọn lại.
        </p>
        <div className="word-import-scope">
          <label>
            Lớp phụ trách
            <select
              value={classId}
              disabled={!!busy}
              onChange={(e) => {
                setClass(e.target.value);
                setReviewed(false);
              }}
            >
              {ctx.data.classes?.map((c: Row) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Bài học
            <select
              value={lesson}
              disabled={!!busy}
              onChange={(e) => {
                const next = e.target.value;
                setLesson(next);
                setReviewed(false);
                const unit =
                  ctx.data.units?.find(
                    (u: Row) => (u.lesson_id || u.lessonId) === next,
                  )?.id || "";
                setQuestions((rows) =>
                  rows.map((q) => ({ ...q, unitId: unit })),
                );
              }}
            >
              {ctx.data.lessons?.map((l: Row) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </label>
          {bank && (
            <label>
              Phạm vi
              <select
                value={purpose}
                disabled={!!busy}
                onChange={(e) => {
                  setPurpose(e.target.value);
                  setReviewed(false);
                }}
              >
                <option value="TEST">Dành cho kiểm tra</option>
                <option value="PRACTICE">Ôn luyện công khai</option>
              </select>
            </label>
          )}
        </div>
        <label>
          Chọn tài liệu Word
          <FileInput
            accept=".docx"
            disabled={!!busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              run("read", async () => {
                setQuestions([]);
                setReviewed(false);
                const parsed = await readWordQuestions(file);
                batch.current = crypto.randomUUID();
                setQuestions(
                  parsed.map((q) => ({
                    ...q,
                    id: crypto.randomUUID(),
                    unitId: units[0]?.id || "",
                    weight: 1,
                    difficulty: "EASY",
                    explanation: "",
                    origin: "MANUAL",
                    sourceIds: [],
                    shuffleSafe: false,
                  })),
                );
              });
            }}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {!!questions.length && (
          <>
            <div className="word-import-ai">
              <strong>{questions.length} câu đã đọc</strong>
              <button
                className="button secondary"
                disabled={!!busy || !valid || !classId}
                onClick={() =>
                  run("ai", async () => {
                    setReviewed(false);
                    const result = await api<Row[]>(
                      "/word-questions/enrich",
                      "POST",
                      { classId, lessonId: lesson, questions },
                    );
                    setQuestions(result);
                  })
                }
              >
                {busy === "ai"
                  ? "AI đang bổ sung…"
                  : ctx.prototype
                    ? "AI đề xuất (minh họa)"
                    : "AI đề xuất độ khó và giải thích"}
              </button>
            </div>
            <p className="muted">
              {ctx.prototype
                ? "Bản minh họa dùng kịch bản mẫu, không gọi AI thật."
                : "Nút AI gửi nội dung câu hỏi đến dịch vụ AI và có thể phát sinh phí. Không tự động thử lại."}{" "}
              Thầy cô kiểm tra đáp án, mức độ và giải thích trước khi lưu; có
              thể tự chỉnh mà không dùng AI.
            </p>
            {questions.map((q, index) => (
              <details
                className="word-import-card"
                key={q.id}
                open={index === 0}
              >
                <summary>
                  Câu {index + 1} · {q.stem || "Chưa có nội dung"}
                  {q.correct < 0 ? " · Cần chọn đáp án" : ""}
                </summary>
                <fieldset disabled={!!busy}>
                  <label>
                    Nội dung câu {index + 1}
                    <textarea
                      value={q.stem}
                      maxLength={4000}
                      onChange={(e) => update(index, { stem: e.target.value })}
                    />
                  </label>
                  {q.choices.map((choice: string, i: number) => (
                    <label key={i}>
                      Phương án {"ABCD"[i]}
                      <textarea
                        value={choice}
                        maxLength={2000}
                        onChange={(e) =>
                          update(index, {
                            choices: q.choices.map((c: string, j: number) =>
                              j === i ? e.target.value : c,
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
                  <div className="word-import-scope">
                    <label>
                      Đáp án đúng
                      <select
                        value={q.correct}
                        onChange={(e) =>
                          update(index, { correct: Number(e.target.value) })
                        }
                      >
                        <option value={-1}>
                          Chưa nhận đúng một đáp án gạch chân
                        </option>
                        {[0, 1, 2, 3].map((i) => (
                          <option value={i} key={i}>
                            {"ABCD"[i]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Mức độ
                      <select
                        value={q.difficulty}
                        onChange={(e) =>
                          update(index, { difficulty: e.target.value })
                        }
                      >
                        <option value="EASY">Dễ</option>
                        <option value="MEDIUM">Trung bình</option>
                        <option value="HARD">Khó</option>
                      </select>
                    </label>
                    <label>
                      Nội dung được đánh giá
                      <select
                        value={q.unitId}
                        onChange={(e) =>
                          update(index, { unitId: e.target.value })
                        }
                      >
                        <option value="">Chọn nội dung</option>
                        {units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    Giải thích
                    <textarea
                      value={q.explanation}
                      maxLength={4000}
                      onChange={(e) =>
                        update(index, { explanation: e.target.value })
                      }
                    />
                  </label>
                </fieldset>
              </details>
            ))}
            <label className="word-import-confirm">
              <input
                type="checkbox"
                checked={reviewed}
                disabled={!!busy}
                onChange={(e) => setReviewed(e.target.checked)}
              />
              Tôi đã kiểm tra nội dung, đáp án và phạm vi kiến thức.
            </label>
            {!valid && (
              <p role="status">
                Kiểm tra câu thiếu dữ kiện, đáp án hoặc nội dung được đánh giá
                trước khi tiếp tục.
              </p>
            )}
          </>
        )}
        <div className="word-import-actions">
          <button
            className="button secondary"
            disabled={!!busy}
            onClick={close}
          >
            Đóng
          </button>
          <button
            className="button primary"
            disabled={!!busy || !valid || !reviewed || !classId}
            onClick={() =>
              run("save", async () => {
                await add(questions, classId, purpose, batch.current);
                close();
              })
            }
          >
            {busy === "save"
              ? "Đang lưu…"
              : bank
                ? "Lưu vào ngân hàng · Bản nháp"
                : "Thêm vào bộ câu hỏi"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
