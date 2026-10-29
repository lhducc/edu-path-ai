import { useRef, useState } from "react";
import type { Context } from "../../app/App";
import type { Row } from "../../shared/api/api";
import { Modal } from "../../shared/ui/components";
import { FileInput } from "../../shared/ui/Feedback";
import { readWordQuestions } from "./wordQuestions";
import {
  QuestionReviewWorkspace,
  questionNeedsReview,
} from "../../shared/quiz/QuestionReviewWorkspace";
import "./WordQuestionImport.css";

export function WordQuestionImport({
  ctx,
  close,
  add,
  bank = false,
  allowEssay = false,
}: {
  ctx: Context;
  close: () => void;
  add: (
    questions: Row[],
    classId: string,
    importId: string,
  ) => Promise<void>;
  bank?: boolean;
  allowEssay?: boolean;
}) {
  const [classId, setClass] = useState(ctx.data.classes?.[0]?.id || "");
  const [lesson, setLesson] = useState(ctx.data.lessons?.[0]?.id || "");
  const [questions, setQuestions] = useState<Row[]>([]);
  const [excluded, setExcluded] = useState(new Set<string>());
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);
  const sending = useRef(false),
    batch = useRef(crypto.randomUUID());
  const units: Row[] = (ctx.data.units || []).filter(
    (u: Row) => (u.lesson_id || u.lessonId) === lesson,
  );
  const essayAllowed = bank || allowEssay;
  const included = questions.filter((q) => !excluded.has(q.id));
  const needsReview = included.filter((q) =>
    questionNeedsReview(q, essayAllowed),
  ).length;
  const valid =
    included.length > 0 &&
    !needsReview &&
    (!bank ||
      (!!classId &&
        included.every((q) => units.some((u) => u.id === q.unitId))));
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
  const requestClose = () =>
    questions.length ? setConfirmClose(true) : close();
  return (
    <>
      <Modal
        title={
          questions.length ? "Xem lại câu hỏi từ Word" : "Nhập câu hỏi từ Word"
        }
        busy={!!busy}
        close={requestClose}
        footer={
          <div className="word-import-actions">
            <button
              className="button secondary"
              disabled={!!busy}
              onClick={requestClose}
            >
              Quay lại
            </button>
            {!!questions.length && (
              <button
                className="button primary"
                disabled={!!busy || !valid}
                onClick={() =>
                  run("save", async () => {
                    await add(included, classId, batch.current);
                    close();
                  })
                }
              >
                {busy === "save"
                  ? "Đang lưu…"
                  : bank
                    ? `Lưu ${included.length} câu vào ngân hàng · Bản nháp`
                    : `Xác nhận đưa ${included.length} câu vào đề`}
              </button>
            )}
          </div>
        }
      >
        <div className="word-import">
          {!questions.length && (
            <>
              <p>
                Thầy cô tải file .docx, tối đa 10 MB và 20 câu. Hệ thống sẽ đọc
                để thầy cô xem lại trước khi đưa vào đề.
              </p>
              <a
                className="button secondary"
                href={
                  essayAllowed
                    ? "/templates/mau-cau-hoi-kiem-tra-edupath.docx"
                    : "/templates/mau-cau-hoi-edupath.docx"
                }
                download
              >
                Tải file Word mẫu
              </a>
            </>
          )}
          {bank && (
            <div className="word-import-scope">
              <label>
                Lớp phụ trách
                <select
                  value={classId}
                  disabled={!!busy}
                  onChange={(e) => setClass(e.target.value)}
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
                    setLesson(e.target.value);
                    const unit =
                      ctx.data.units?.find(
                        (u: Row) =>
                          (u.lesson_id || u.lessonId) === e.target.value,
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
            </div>
          )}
          {!questions.length && (
            <label>
              Chọn tài liệu Word
              <FileInput
                accept=".docx"
                disabled={!!busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void run("read", async () => {
                    const parsed = await readWordQuestions(file);
                    batch.current = crypto.randomUUID();
                    setExcluded(new Set());
                    // shortcut: retain legacy unit/difficulty defaults until deferred mapping supports unclassified imports.
                    setQuestions(
                      parsed.map((q) => ({
                        ...q,
                        id: crypto.randomUUID(),
                        unitId: units[0]?.id || ctx.data.units?.[0]?.id || "",
                        weight: 1,
                        difficulty: "EASY",
                        explanation: "",
                        origin: "MANUAL",
                        sourceIds: [],
                        shuffleSafe: false,
                      })),
                    );
                  });
                  e.target.value = "";
                }}
              />
            </label>
          )}
          {busy === "read" && <p role="status">Đang đọc file Word…</p>}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {!!questions.length && (
            <p className="word-import-summary" role="status">
              <strong>{questions.length} câu đã đọc</strong> · {included.length}{" "}
              câu đưa vào đề · {excluded.size} câu bị loại
              {needsReview > 0 && ` · ${needsReview} câu cần kiểm tra`}
            </p>
          )}
        </div>
        {!!questions.length && (
          <QuestionReviewWorkspace
            questions={questions}
            allowEssay={essayAllowed}
            showExplanation={!essayAllowed}
            excluded={excluded}
            disabled={!!busy}
            onToggle={(id) =>
              setExcluded((old) => {
                const next = new Set(old);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              })
            }
            update={(index, patch) =>
              setQuestions((rows) =>
                rows.map((q, i) => (i === index ? { ...q, ...patch } : q)),
              )
            }
            details={
              bank
                ? (q, index) => (
                    <label>
                      Nội dung được đánh giá
                      <select
                        value={q.unitId}
                        onChange={(e) =>
                          setQuestions((rows) =>
                            rows.map((item, i) =>
                              i === index
                                ? { ...item, unitId: e.target.value }
                                : item,
                            ),
                          )
                        }
                      >
                        {units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  )
                : undefined
            }
          />
        )}
      </Modal>
      {confirmClose && (
        <Modal
          title="Bỏ kết quả nhập Word?"
          close={() => setConfirmClose(false)}
        >
          <p>
            Các câu hỏi và chỉnh sửa trong lần nhập này chưa được đưa vào đề.
          </p>
          <div className="word-import-actions">
            <button className="button secondary" onClick={close}>
              Bỏ lần nhập
            </button>
            <button
              className="button primary"
              onClick={() => setConfirmClose(false)}
            >
              Tiếp tục xem lại
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
