import { AIQuestionSource } from "./AIQuestionSource";
import { WordQuestionImport } from "./WordQuestionImport";
import { AIFeedback } from "../assistant/AIFeedback";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { api, type Row } from "../../shared/api/api";
import type { Context } from "../../app/App";
import {
  Badge,
  Empty,
  Modal,
  ResponsiveTable,
  Section,
  WorkEditor,
} from "../../shared/ui/components";
import { Teacher } from "../learning/Workspace";
import { prototype } from "../../preview/prototype";
import {
  QuestionBrowser,
  QuestionDetail,
  bankQuestionForBrowser,
} from "./QuestionBrowser";
import { QuizTakingTemplate } from "../../shared/quiz/QuizTakingTemplate";

import { useFocusMode } from "../../app/useFocusMode";

// Authoring and practice share the API contract with the isolated preview adapter.
export function QuizWorkspace({
  ctx,
  teacher = false,
  onFocusChange,
}: {
  ctx: Context;
  teacher?: boolean;
  onFocusChange?: (active: boolean) => void;
}) {
  const [decks, setDecks] = useState<Row[]>([]);
  const [deliveries, setDeliveries] = useState<Row[]>([]);
  const [attempts, setAttempts] = useState<Row[]>([]);
  const [editing, setEditing] = useState<Row | null>(null);
  const [source, setSource] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [previewAll, setPreviewAll] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  useEffect(() => {
    if (!editing) {
      setQuestionIndex(0);
      setPreviewAll(false);
    }
  }, [!!editing]);
  const [assigning, setAssigning] = useState<Row | null>(null);
  const [active, setActive] = useState<Row | null>(null);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<Row | null>(null);
  const attemptRequest = useRef(crypto.randomUUID());
  const resultTop = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (result)
      resultTop.current?.scrollIntoView({
        block: "start",
        behavior: "instant",
      });
  }, [result]);
  useFocusMode(!!active && !result && !teacher, onFocusChange);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  function leavePractice() {
    setActive(null);
    setResult(null);
    setAnswers({});
    setFlags({});
    setConfirmLeave(false);
  }
  async function load() {
    const [d, a, h] = await Promise.all([
      api<Row[]>("/decks"),
      api<Row[]>("/deliveries"),
      api<Row[]>("/quiz-attempts"),
    ]);
    setDecks(d);
    setDeliveries(a);
    setAttempts(h);
  }
  useEffect(() => {
    load().catch((e) => ctx.notify(e.message));
  }, [ctx.data]);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      await load();
      await ctx.reload();
    } catch (e) {
      ctx.notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function updateQuestion(index: number, field: string, value: unknown) {
    setEditing(
      (previous) =>
        previous && {
          ...previous,
          reviewed: false,
          questions: previous.questions.map((q: Row, i: number) =>
            i === index ? { ...q, [field]: value } : q,
          ),
        },
    );
  }
  if (active && !teacher) {
    const completed = Object.keys(answers).length;
    const currentQuestion = active.questions[activeQuestionIndex];
    const q = currentQuestion;
    return (
      <div className={result ? "practice-result" : "practice-workspace"}>
        <span ref={resultTop} aria-hidden="true" />
        <header className="practice-heading">
          <button
            className="button secondary practice-back"
            aria-label="Danh sách ôn tập"
            title="Danh sách ôn tập"
            disabled={busy}
            onClick={() => {
              if (result) leavePractice();
              else setConfirmLeave(true);
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1>{active.title}</h1>
          </div>
        </header>
        {result ? (
          <div className="result-workspace">
            <section className="panel result-summary">
              <span className="result-medallion">
                <Check size={30} />
              </span>
              <h2>Em đã hoàn thành bài ôn!</h2>
              {!ctx.prototype && (
                <AIFeedback key={result.id} attemptId={result.id} />
              )}
              <strong className="result-number">
                {result.score}
                <small>/{result.total} câu đúng</small>
              </strong>
              <div
                className="result-meter"
                role="meter"
                aria-label="Tỷ lệ câu đúng"
                aria-valuenow={result.score}
                aria-valuemin={0}
                aria-valuemax={result.total}
              >
                <span
                  style={{
                    width: `${result.total ? (result.score / result.total) * 100 : 0}%`,
                  }}
                />
              </div>
              <p>
                {result.score === result.total
                  ? "Em đã trả lời đúng tất cả câu hỏi. Tiếp tục giữ nhịp học nhé!"
                  : "Cùng xem lại những câu cần củng cố để hiểu bài hơn nhé."}
              </p>
              <button
                className="button primary"
                onClick={() => {
                  setAnswers({});
                  setFlags({});
                  attemptRequest.current = crypto.randomUUID();
                  setResult(null);
                  setActiveQuestionIndex(0);
                }}
              >
                Luyện tập lại
              </button>
            </section>
            <section className="result-answers" aria-label="Xem lại bài ôn">
              {active.questions.map((q: Row, i: number) => {
                const correct = answers[q.id] === q.correct;
                return (
                  <article
                    className={`panel answer-review ${correct ? "answer-correct" : "answer-retry"}`}
                    key={q.id}
                  >
                    <div className="card-heading">
                      <strong>Câu {i + 1}</strong>
                      <Badge tone={correct ? "green" : "amber"}>
                        {correct ? "✓ Chính xác" : "↻ Cần xem lại"}
                      </Badge>
                    </div>
                    <h3>{q.stem}</h3>
                    <div className="review-selection">
                      <small>
                        {correct ? "Em đã chọn đúng" : "Lựa chọn của em"}
                      </small>
                      <p>{q.choices[answers[q.id]]}</p>
                    </div>
                    {!correct && (
                      <div className="review-selection correct">
                        <small>Đáp án đúng</small>
                        <p>{q.choices[q.correct]}</p>
                      </div>
                    )}
                    <div className="explanation">
                      <strong>Vì sao?</strong>
                      <p>{q.explanation}</p>
                    </div>
                  </article>
                );
              })}
            </section>
          </div>
        ) : (
          <QuizTakingTemplate
            kind="practice"
            assistantAvailable={true}
            deliveryId={active.id}
            questions={active.questions}
            index={activeQuestionIndex}
            answers={answers}
            flags={flags}
            onQuestionChange={setActiveQuestionIndex}
            onAnswer={(id, choice) =>
              setAnswers((previous) => ({ ...previous, [id]: choice }))
            }
            onClear={() =>
              setAnswers((previous) => {
                const next = { ...previous };
                delete next[q.id];
                return next;
              })
            }
            onFlag={() =>
              setFlags((previous) => ({ ...previous, [q.id]: !previous[q.id] }))
            }
            disabled={busy}
            summary={
              <>
                <strong>
                  Đã trả lời {completed}/{active.questions.length}
                </strong>
                <span>Không giới hạn thời gian</span>
              </>
            }
            submitAction={
              <button
                className="button primary"
                disabled={busy || completed !== active.questions.length}
                onClick={() => setConfirmSubmit(true)}
              >
                Nộp bài ôn tập
                <ArrowRight size={17} />
              </button>
            }
          />
        )}
        {confirmLeave && (
          <Modal title="Thoát bài ôn?" close={() => setConfirmLeave(false)}>
            <p>
              Bài ôn chưa được nộp. Nếu thoát, các đáp án đã chọn trong lượt này
              sẽ không được lưu.
            </p>
            <div className="toolbar practice-confirm-actions">
              <button className="button secondary" onClick={leavePractice}>
                Thoát bài ôn
              </button>
              <button
                className="button primary"
                onClick={() => setConfirmLeave(false)}
              >
                Tiếp tục làm bài
              </button>
            </div>
          </Modal>
        )}
        {confirmSubmit && (
          <Modal
            title="Nộp bài ôn tập?"
            busy={busy}
            close={() => setConfirmSubmit(false)}
          >
            <p>
              Em đã trả lời {completed}/{active.questions.length} câu. Sau khi
              nộp, em được xem giải thích.
            </p>
            <div className="toolbar practice-confirm-actions">
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => setConfirmSubmit(false)}
              >
                Quay lại làm bài
              </button>
              <button
                className="button primary"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const saved = await api("/quiz-attempts", "POST", {
                      deliveryId: active.id,
                      answers,
                      requestId: attemptRequest.current,
                    });
                    if (saved.questions)
                      setActive({ ...active, questions: saved.questions });
                    setResult(saved);
                    setConfirmSubmit(false);
                  })
                }
              >
                Xác nhận nộp bài
              </button>
            </div>
          </Modal>
        )}
      </div>
    );
  }
  if (editing && teacher)
    return (
      <WorkEditor
        title={editing.id ? "Chỉnh sửa bộ câu hỏi" : "Soạn bộ câu hỏi"}
        busy={busy}
        close={() => setConfirmClose(true)}
      >
        <details
          className="deck-settings"
          open={editing.questions.length === 0 || undefined}
        >
          <summary>
            <strong>{editing.title || "Thông tin bộ câu hỏi"}</strong>
            <span>
              {ctx.data.subject?.name} · Khối {editing.grade} ·{" "}
              {editing.questions.length} câu
            </span>
            <span>Chỉnh thông tin</span>
          </summary>
          <div className="form-grid">
            <label>
              Tên bộ câu hỏi
              <input
                value={editing.title}
                maxLength={200}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    title: e.target.value,
                    reviewed: false,
                  })
                }
              />
            </label>
            <label>
              Mục đích chuẩn bị
              <select
                value={editing.intendedUse || "PRACTICE"}
                onChange={(e) =>
                  setEditing({ ...editing, intendedUse: e.target.value })
                }
              >
                <option value="PRACTICE">Ôn tập</option>
                <option value="TEST">Đề kiểm tra / Bộ nguồn sinh mã đề</option>
              </select>
            </label>
            <label>
              Môn học
              <input readOnly value={ctx.data.subject?.name || "Tin học"} />
            </label>
            <label>
              Khối
              <select
                value={editing.grade}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    grade: Number(e.target.value),
                    questions: [],
                    reviewed: false,
                  })
                }
              >
                {[
                  ...new Set(
                    ctx.user.assignments
                      .filter(
                        (a) =>
                          a.role === "TEACHER" &&
                          a.subject === ctx.data.subject?.code,
                      )
                      .map((a) => a.grade || 6),
                  ),
                ].map((g) => (
                  <option key={g} value={g}>
                    Khối {g}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </details>
        <div className="compose-sources" aria-label="Cách bổ sung câu hỏi">
          {[
            ["bank", "Từ ngân hàng"],
            ["ai", "AI hỗ trợ"],
            ["word", "Nhập Word theo mẫu"],
          ].map(([key, label]) => (
            <button
              className="button secondary"
              key={key}
              onClick={() => setSource(key)}
            >
              {key === "ai" ? <Sparkles size={17} /> : <FileText size={17} />}
              {label}
            </button>
          ))}
          <button
            className="text-button"
            onClick={() => {
              setQuestionIndex(editing.questions.length);
              setPreviewAll(false);
              setEditing({
                ...editing,
                reviewed: false,
                questions: [
                  ...editing.questions,
                  {
                    id: crypto.randomUUID(),
                    stem: "",
                    choices: ["", "", "", ""],
                    correct: 0,
                    unitId: ctx.data.units[0]?.id || "",
                    difficulty: "EASY",
                    explanation: "",
                    weight: 1,
                  },
                ],
              });
            }}
          >
            <Plus size={17} />
            Tạo thủ công
          </button>
        </div>
        {!editing.questions.length && (
          <Empty title="Bắt đầu với những câu hỏi của thầy cô">
            Bấm Tạo thủ công để thêm câu hỏi.
          </Empty>
        )}
        <div className="composer-toolbar">
          <div className="question-navigator" aria-label="Điều hướng câu hỏi">
            {editing.questions.map((q: Row, i: number) => (
              <button
                key={q.id}
                className={
                  Math.min(questionIndex, editing.questions.length - 1) === i
                    ? "active"
                    : ""
                }
                aria-label={`Mở câu ${i + 1}`}
                aria-current={
                  Math.min(questionIndex, editing.questions.length - 1) === i
                    ? "step"
                    : undefined
                }
                onClick={() => {
                  setQuestionIndex(i);
                  setPreviewAll(false);
                }}
              >
                {i + 1}
                {(!q.stem.trim() ||
                  q.choices.some((c: string) => !c.trim())) && (
                  <span aria-label="Chưa đầy đủ"> •</span>
                )}
              </button>
            ))}
          </div>
          <button
            className="button secondary"
            disabled={!editing.questions.length}
            onClick={() => setPreviewAll(true)}
          >
            Xem trước toàn đề
          </button>
        </div>
        {previewAll && (
          <Modal
            title="Xem trước toàn đề"
            close={() => setPreviewAll(false)}
            footer={
              <div className="preview-actions">
                <button
                  className="button primary"
                  onClick={() => setPreviewAll(false)}
                >
                  Quay lại soạn câu
                </button>
              </div>
            }
          >
            <div
              className="full-preview"
              role="region"
              aria-label="Nội dung toàn đề"
              tabIndex={0}
            >
              <p className="preview-summary">
                <strong>{editing.title || "Bộ câu hỏi"}</strong> ·{" "}
                {editing.questions.length} câu
              </p>
              {editing.questions.map((q: Row, i: number) => (
                <article key={q.id}>
                  <h2>Câu {i + 1}</h2>
                  <QuestionDetail question={q} />
                </article>
              ))}
            </div>
          </Modal>
        )}
        {editing.questions.map(
          (q: Row, i: number) =>
            i === Math.min(questionIndex, editing.questions.length - 1) && (
              <section
                className="question-edit panel focused-question"
                key={q.id}
              >
                <div className="card-heading">
                  <h3>Câu {i + 1}</h3>
                  <div className="toolbar question-order">
                    <button
                      className="text-button"
                      disabled={i === 0}
                      onClick={() => {
                        const questions = [...editing.questions];
                        [questions[i - 1], questions[i]] = [
                          questions[i],
                          questions[i - 1],
                        ];
                        setEditing({ ...editing, questions, reviewed: false });
                        setQuestionIndex(i - 1);
                      }}
                    >
                      Đưa lên
                    </button>
                    <button
                      className="text-button"
                      disabled={i === editing.questions.length - 1}
                      onClick={() => {
                        const questions = [...editing.questions];
                        [questions[i + 1], questions[i]] = [
                          questions[i],
                          questions[i + 1],
                        ];
                        setEditing({ ...editing, questions, reviewed: false });
                        setQuestionIndex(i + 1);
                      }}
                    >
                      Đưa xuống
                    </button>
                  </div>
                  <button
                    className="text-button danger-text"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        reviewed: false,
                        questions: editing.questions.filter(
                          (_: Row, j: number) => j !== i,
                        ),
                      })
                    }
                  >
                    Bỏ câu
                  </button>
                </div>
                <label>
                  Nội dung câu hỏi
                  <textarea
                    value={q.stem}
                    onChange={(e) => updateQuestion(i, "stem", e.target.value)}
                  />
                </label>
                <div className="form-grid">
                  {q.choices.map((c: string, j: number) => (
                    <label key={j}>
                      Đáp án {String.fromCharCode(65 + j)}
                      <textarea
                        rows={2}
                        value={c}
                        onChange={(e) =>
                          updateQuestion(
                            i,
                            "choices",
                            q.choices.map((x: string, k: number) =>
                              k === j ? e.target.value : x,
                            ),
                          )
                        }
                      />
                    </label>
                  ))}
                  <label>
                    Đáp án đúng
                    <select
                      value={q.correct}
                      onChange={(e) =>
                        updateQuestion(i, "correct", Number(e.target.value))
                      }
                    >
                      {q.choices.map((_: string, j: number) => (
                        <option key={j} value={j}>
                          {String.fromCharCode(65 + j)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Nội dung được đánh giá
                    <select
                      value={q.unitId}
                      onChange={(e) =>
                        updateQuestion(i, "unitId", e.target.value)
                      }
                    >
                      {ctx.data.units.map((u: Row) => (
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
                    onChange={(e) =>
                      updateQuestion(i, "explanation", e.target.value)
                    }
                  />
                </label>
                <label className="confirmation-label">
                  <input
                    type="checkbox"
                    checked={!!q.shuffleSafe}
                    onChange={(e) =>
                      updateQuestion(i, "shuffleSafe", e.target.checked)
                    }
                  />
                  Cho phép đảo phương án: câu không phụ thuộc thứ tự đáp án hoặc
                  ngữ liệu nhóm.
                </label>
              </section>
            ),
        )}
        <div className="toolbar sticky-actions">
          <label className="confirmation-label">
            <input
              type="checkbox"
              checked={editing.reviewed}
              onChange={(e) =>
                setEditing({ ...editing, reviewed: e.target.checked })
              }
            />
            Tôi đã kiểm tra nội dung, đáp án và phạm vi kiến thức.
          </label>
          <button
            className="button primary"
            disabled={
              busy || !editing.title.trim() || !editing.questions.length
            }
            onClick={() =>
              run(async () => {
                await api("/decks", "POST", editing);
                setEditing(null);
                ctx.notify("Đã lưu bộ câu hỏi.", "success");
              })
            }
          >
            Lưu bộ câu hỏi
          </button>
        </div>
        {confirmClose && (
          <Modal title="Rời trình soạn?" close={() => setConfirmClose(false)}>
            <p>Các thay đổi chưa lưu sẽ không được giữ lại.</p>
            <div className="toolbar">
              <button
                className="button secondary"
                onClick={() => setConfirmClose(false)}
              >
                Tiếp tục soạn
              </button>
              <button
                className="button primary"
                onClick={() => {
                  setConfirmClose(false);
                  setEditing(null);
                }}
              >
                Bỏ thay đổi và đóng
              </button>
            </div>
          </Modal>
        )}
        {source === "word" ? (
          <WordQuestionImport
            ctx={ctx}
            close={() => setSource("")}
            add={async (questions) => {
              setQuestionIndex(editing.questions.length);
              setPreviewAll(false);
              setEditing({
                ...editing,
                reviewed: false,
                questions: [...editing.questions, ...questions],
              });
            }}
          />
        ) : source === "ai" && !ctx.prototype ? (
          <AIQuestionSource
            lessons={ctx.data.lessons || []}
            close={() => setSource("")}
            add={(questions) => {
              setEditing({
                ...editing,
                reviewed: false,
                questions: [...editing.questions, ...questions],
              });
              setSource("");
            }}
          />
        ) : (
          source && (
            <QuestionSource
              kind={source}
              ctx={ctx}
              existing={editing.questions}
              close={() => setSource("")}
              add={(questions) => {
                setQuestionIndex(editing.questions.length);
                setPreviewAll(false);
                setEditing({
                  ...editing,
                  reviewed: false,
                  questions: [...editing.questions, ...questions],
                });
                setSource("");
              }}
            />
          )
        )}
      </WorkEditor>
    );

  return (
    <>
      <div className={teacher ? "page-heading page-title" : "sr-only"}>
        <div>
          <h1 className="sr-only">
            {teacher ? "Soạn bộ câu hỏi" : "Ôn luyện"}
          </h1>
        </div>
        {teacher && (
          <button
            className="button primary"
            onClick={() =>
              setEditing({
                title: "",
                grade: ctx.data.subject.grade,
                subject: ctx.data.subject.code,
                questions: [],
                reviewed: false,
              })
            }
          >
            <Plus size={18} />
            Tạo bộ câu hỏi
          </button>
        )}
      </div>
      <div className="quiz-toolbar">
        <label className="search-control">
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm bộ câu hỏi"
            placeholder="Tìm tên bài ôn, chủ đề…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {teacher && (
          <button
            className="button secondary"
            onClick={() => ctx.navigate("test-plans")}
          >
            Kiểm tra <ArrowRight size={16} />
          </button>
        )}
      </div>
      <div className="quiz-catalog">
        {(teacher ? decks : deliveries.filter((d) => d.type === "PRACTICE"))
          .filter((d) =>
            d.title
              .toLocaleLowerCase("vi")
              .includes(search.toLocaleLowerCase("vi")),
          )
          .map((d) => {
            const previous = attempts.filter((a) => a.deliveryId === d.id);
            return (
              <article className="panel quiz-tile" key={d.id}>
                <div className="quiz-tile-top">
                  <span className="subject-symbol">
                    <BookOpen size={23} />
                  </span>
                  <Badge tone="blue">
                    {teacher
                      ? d.reviewed
                        ? "Đã duyệt"
                        : "Bản nháp"
                      : d.open
                        ? "Đang mở"
                        : "Đã đóng"}
                  </Badge>
                </div>
                <h2>{d.title}</h2>
                <p>Tin học · Khối 6 · {d.questions.length} câu</p>
                <small>
                  {teacher
                    ? "Bộ câu hỏi của bạn"
                    : `${d.teacherName || ""} · Lớp ${d.className || ""}`}
                </small>
                {previous.length > 0 && (
                  <p className="attempt-note">
                    Lần gần nhất: {previous.at(-1)!.score}/
                    {previous.at(-1)!.total} câu đúng
                  </p>
                )}
                <div className="quiz-tile-actions">
                  {teacher ? (
                    <>
                      <button
                        className="button primary"
                        onClick={() => setAssigning(d)}
                        disabled={
                          !d.reviewed ||
                          (!ctx.prototype && d.intendedUse !== "PRACTICE")
                        }
                      >
                        Giao cho lớp
                      </button>
                      <button
                        className="button secondary"
                        onClick={() => ctx.navigate("test-plans", d.id)}
                        disabled={
                          !d.reviewed ||
                          (!ctx.prototype && d.intendedUse !== "TEST")
                        }
                      >
                        Dùng để kiểm tra
                      </button>
                      <button
                        className="text-button"
                        onClick={() => setEditing(structuredClone(d))}
                      >
                        Chỉnh sửa
                      </button>
                    </>
                  ) : (
                    <button
                      className="button primary"
                      disabled={!d.open}
                      onClick={() => {
                        setActive(d);
                        attemptRequest.current = crypto.randomUUID();
                        setActiveQuestionIndex(0);
                        setAnswers({});
                        setFlags({});
                        setResult(null);
                      }}
                    >
                      {previous.length ? "Ôn lại" : "Bắt đầu ôn"}
                      <ArrowRight size={17} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
      </div>
      {!(teacher ? decks : deliveries).length && (
        <Empty title="Chưa có bài được giao" />
      )}
      {teacher && (
        <Section title="Các đợt ôn tập đã giao">
          <div className="table-scroll">
            <ResponsiveTable>
              <thead>
                <tr>
                  <th>Bài ôn</th>
                  <th>Lớp</th>
                  <th>Lượt hoàn thành</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {deliveries
                  .filter((d) => d.type === "PRACTICE")
                  .map((d) => (
                    <tr key={d.id}>
                      <td>{d.title}</td>
                      <td>
                        {d.classIds
                          .map(
                            (key: string) =>
                              ctx.data.classes.find((c: Row) => c.id === key)
                                ?.name,
                          )
                          .join(", ")}
                      </td>
                      <td>
                        {attempts.filter((a) => a.deliveryId === d.id).length}
                      </td>
                      <td>{d.open ? "Đang nhận lượt" : "Đã ngừng nhận"}</td>
                      <td>
                        <button
                          className="text-button"
                          disabled={!d.open || busy}
                          onClick={() =>
                            run(async () => {
                              await api(
                                `/deliveries/${d.id}/close`,
                                "POST",
                                {},
                              );
                            })
                          }
                        >
                          Ngừng nhận lượt mới
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </ResponsiveTable>
          </div>
        </Section>
      )}
      {assigning && (
        <AssignQuiz
          deck={assigning}
          ctx={ctx}
          busy={busy}
          close={() => setAssigning(null)}
          submit={(classIds, type) => {
            if (type === "TEST") {
              setAssigning(null);
              ctx.navigate("test-plans", assigning.id);
            } else {
              void run(async () => {
                await api("/deliveries", "POST", {
                  deckId: assigning.id,
                  classIds,
                  type,
                });
                setAssigning(null);
              });
            }
          }}
        />
      )}
    </>
  );
}

function QuestionSource({
  kind,
  ctx,
  existing,
  close,
  add,
}: {
  kind: string;
  ctx: Context;
  existing: Row[];
  close: () => void;
  add: (q: Row[]) => void;
}) {
  const [plan, setPlan] = useState(
    ctx.data.units.map((u: Row) => ({
      id: u.id,
      title: u.title,
      easy: 0,
      medium: 0,
    })),
  );
  const [mode, setMode] = useState("mixed");
  const [bank, setBank] = useState<Row[]>([]);
  const [review, setReview] = useState(false);
  const [draft, setDraft] = useState<Row[]>([]);
  useEffect(() => {
    api<Row[]>("/bank")
      .then((rows) =>
        setBank(rows.map((row) => bankQuestionForBrowser(row, ctx.data.units))),
      )
      .catch((e) => ctx.notify(e.message));
  }, []);

  const total = plan.reduce(
    (sum: number, r: Row) => sum + r.easy + r.medium,
    0,
  );
  return (
    <Modal
      title={
        kind === "bank"
          ? "Chọn từ ngân hàng bộ môn"
          : kind === "ai"
            ? "Cấu hình câu hỏi theo bài"
            : "Nhập đề từ Word"
      }
      close={close}
    >
      {kind === "bank" ? (
        <QuestionBrowser items={bank} existing={existing} add={add} />
      ) : kind === "ai" ? (
        <>
          <p>
            Chọn số câu theo từng bài. Kịch bản mẫu tối đa 6 câu, không gọi AI
            hoặc phát sinh phí.
          </p>
          <label>
            Nguồn câu hỏi
            <select
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                setReview(false);
              }}
            >
              <option value="mixed">Ưu tiên ngân hàng, AI bổ sung</option>
              <option value="bank">Chỉ lấy từ ngân hàng</option>
              <option value="ai">Tạo mới bằng AI</option>
            </select>
          </label>
          <div className="scope-matrix">
            <div>
              <strong>Bài học</strong>
              <strong>Dễ</strong>
              <strong>Trung bình</strong>
            </div>
            {plan.map((r: Row, i: number) => (
              <div key={r.id}>
                <span>{r.title}</span>
                {["easy", "medium"].map((field) => (
                  <input
                    key={field}
                    aria-label={`${r.title} · ${field === "easy" ? "Dễ" : "Trung bình"}`}
                    type="number"
                    min={0}
                    max={6}
                    value={r[field]}
                    onChange={(e) => {
                      setPlan(
                        plan.map((p: Row, j: number) =>
                          j === i
                            ? {
                                ...p,
                                [field]: Math.max(
                                  0,
                                  Math.min(6, Number(e.target.value)),
                                ),
                              }
                            : p,
                        ),
                      );
                      setReview(false);
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
          {review && (
            <p className="teacher-note">
              Tổng {draft.length} câu:{" "}
              {draft.filter((q) => q.origin !== "AI_SCRIPT").length} từ ngân
              hàng, {draft.filter((q) => q.origin === "AI_SCRIPT").length} mô
              phỏng AI. Không có phí thực tế. Thầy cô cần review nội dung.
            </p>
          )}
          <button
            className="button primary"
            disabled={!total || total > 6}
            onClick={() => {
              if (review) {
                add(draft.map((q) => ({ ...q, id: crypto.randomUUID() })));
                return;
              }
              try {
                setDraft(
                  draftPrototypeQuestions(
                    plan,
                    mode,
                    existing,
                    bank.filter((q) => q.status === "READY"),
                  ),
                );
                setReview(true);
              } catch (e) {
                ctx.notify((e as Error).message);
              }
            }}
          >
            {review ? "Xác nhận tạo bản mẫu" : "Xem trước cấu hình"}
          </button>
        </>
      ) : null}
    </Modal>
  );
}

export function draftPrototypeQuestions(
  plan: Row[],
  mode: string,
  existing: Row[],
  bank: Row[],
): Row[] {
  const questions: Row[] = [];
  const samples = Array.from({ length: 6 }, (_, i) =>
    prototype.question(i + 1),
  );
  const unused = (q: Row) =>
    ![...existing, ...questions].some((e) => e.stem.trim() === q.stem.trim());
  for (const row of plan)
    for (const [field, level] of [
      ["easy", "EASY"],
      ["medium", "MEDIUM"],
    ]) {
      if (!Number.isInteger(row[field]) || row[field] < 0 || row[field] > 6)
        throw new Error("Số câu cần là số nguyên từ 0 đến 6.");
      for (let i = 0; i < row[field]; i++) {
        const match = (q: Row) =>
          q.unitId === row.id && q.difficulty === level && unused(q);
        const stored = mode !== "ai" ? bank.find(match) : undefined;
        const sample = mode !== "bank" ? samples.find(match) : undefined;
        const q = stored || sample;
        if (!q)
          throw new Error(
            "Kịch bản chưa đủ câu không trùng đúng bài/mức độ. Giảm số câu; bản này không tự sinh AI thật.",
          );
        questions.push({ ...q, origin: stored ? "BANK" : "AI_SCRIPT" });
      }
    }
  return questions;
}

function AssignQuiz({
  deck,
  ctx,
  busy,
  close,
  submit,
}: {
  deck: Row;
  ctx: Context;
  busy: boolean;
  close: () => void;
  submit: (ids: string[], type: string) => void;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [type, setType] = useState("PRACTICE");
  const [search, setSearch] = useState("");
  const classes = ctx.data.classes.filter(
    (c: Row) =>
      c.grade === deck.grade &&
      ctx.user.assignments.some(
        (a) => a.classId === c.id && a.subject === deck.subject,
      ),
  );
  return (
    <Modal title="Sử dụng bộ câu hỏi" busy={busy} close={close}>
      <h3>{deck.title}</h3>
      <p>
        Tin học · Khối {deck.grade} · {deck.questions.length} câu đã duyệt
      </p>
      <label>
        Hình thức
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setIds([]);
          }}
        >
          <option value="PRACTICE">Ôn tập · Học tự do cùng AI</option>
          <option value="TEST">
            Kiểm tra · Chuẩn bị mã đề và chọn nhiều lớp
          </option>
        </select>
      </label>
      {type === "PRACTICE" && (
        <>
          <label>
            Tìm lớp
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nhập tên lớp…"
            />
          </label>
          <div className="choice-list">
            {classes
              .filter((c: Row) =>
                c.name.toLowerCase().includes(search.toLowerCase()),
              )
              .map((c: Row) => (
                <label className="confirmation-label" key={c.id}>
                  <input
                    type="checkbox"
                    name="targetClass"
                    checked={ids.includes(c.id)}
                    onChange={(e) =>
                      setIds(
                        e.target.checked
                          ? [...ids, c.id]
                          : ids.filter((id) => id !== c.id),
                      )
                    }
                  />
                  {c.name} · {c.year_name}
                </label>
              ))}
          </div>
          <small>Chỉ hiện lớp đúng môn, khối và phân công.</small>
        </>
      )}
      {type === "TEST" && (
        <p>
          Tiếp tục sang không gian Kiểm tra để chọn đề chung, soạn từng mã hoặc
          sinh mã từ bộ nguồn, sau đó chọn các lớp tham gia.
        </p>
      )}
      <button
        className="button primary"
        disabled={(type === "PRACTICE" && !ids.length) || busy}
        onClick={() => submit(ids, type)}
      >
        {type === "TEST" ? "Chuẩn bị bài kiểm tra" : "Mở ôn tập cho lớp"}
      </button>
    </Modal>
  );
}

export function TeacherClasses({
  ctx,
  initialClassId = "",
}: {
  ctx: Context;
  initialClassId?: string;
}) {
  const [track, setTrack] = useState("subject");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(initialClassId);
  const classes = (ctx.data.classes || []).filter((c: Row) =>
    ctx.user.assignments.some(
      (a) => a.role === "TEACHER" && a.classId === c.id,
    ),
  );
  const homeroom = classes.filter(
    (c: Row) =>
      c.homeroom_teacher_id === ctx.user.id ||
      ctx.data.homeroom?.[c.id] === ctx.user.id,
  );
  const visibleClasses = (track === "homeroom" ? homeroom : classes).filter(
    (c: Row) =>
      c.name.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")),
  );
  const cls = classes.find((c: Row) => c.id === selected);
  if (cls)
    return (
      <div className="teacher-class-workspace">
        <header className="teacher-class-heading">
          <button
            className="button secondary"
            aria-label="Các lớp của bạn"
            title="Các lớp của bạn"
            onClick={() => setSelected("")}
          >
            <ArrowLeft size={20} />
          </button>
          <h1>Lớp {cls.name}</h1>
          <span>
            {ctx.data.subject?.name || "Tin học"} · {cls.year_name}
          </span>
        </header>
        <Teacher
          key={selected}
          ctx={{
            ...ctx,
            data: {
              ...ctx.data,
              classes: [cls],
              students: ctx.data.students.filter(
                (s: Row) =>
                  s.class_ids?.includes(selected) || s.class_id === selected,
              ),
            },
          }}
          studentsOnly
        />
      </div>
    );
  return (
    <>
      <h1 className="sr-only">Lớp học của bạn</h1>
      <div className="workspace-tabs" aria-label="Loại lớp được phụ trách">
        <button
          aria-pressed={track === "subject"}
          onClick={() => setTrack("subject")}
        >
          Lớp bộ môn
        </button>
        <button
          aria-pressed={track === "homeroom"}
          onClick={() => setTrack("homeroom")}
        >
          Lớp chủ nhiệm
        </button>
      </div>
      <label className="search-control teacher-class-search">
        <Search size={18} />
        <input
          type="search"
          aria-label="Tìm lớp được phân công"
          placeholder="Tìm lớp…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="quiz-catalog">
        {visibleClasses.map((c: Row) => (
          <article className="panel quiz-tile" key={c.id}>
            <span className="subject-symbol">
              <Users size={23} />
            </span>
            <h2>Lớp {c.name}</h2>
            <p>
              {ctx.data.subject?.name || "Môn được phân công"}
              {c.year_name ? ` · ${c.year_name}` : ""}
            </p>
            <p>
              {
                (ctx.data.students || []).filter(
                  (student: Row) =>
                    student.class_ids?.includes(c.id) ||
                    student.class_id === c.id,
                ).length
              }{" "}
              học sinh
            </p>
            <button
              className="button primary"
              onClick={() => setSelected(c.id)}
            >
              Mở lớp <ArrowRight size={17} />
            </button>
          </article>
        ))}
      </div>
      {!visibleClasses.length && (
        <Empty
          title={
            track === "homeroom"
              ? "Chưa có lớp chủ nhiệm được phân công"
              : "Không tìm thấy lớp"
          }
        />
      )}
    </>
  );
}

export function TeacherOverview({ ctx }: { ctx: Context }) {
  const [summary, setSummary] = useState<{
    decks: Row[];
    deliveries: Row[];
    sessions: Row[];
  } | null>(null);
  useEffect(() => {
    let current = true;
    setSummary(null);
    Promise.all([
      api<Row[]>("/decks"),
      api<Row[]>("/deliveries"),
      api<Row>("/overview"),
    ])
      .then(([decks, deliveries, overview]) => {
        if (current)
          setSummary({ decks, deliveries, sessions: overview.sessions || [] });
      })
      .catch((e) => {
        if (current) ctx.notify(e.message);
      });
    return () => {
      current = false;
    };
  }, [ctx.data]);
  return (
    <div className="teacher-overview">
      <header className="teacher-overview-header">
        <div className="teacher-overview-greeting">
          <span className="teacher-overview-icon">
            <BookOpen size={28} aria-hidden="true" />
          </span>
          <h1>Xin chào, {ctx.user.name}</h1>
        </div>
        <div className="overview-metrics">
          <div className="panel">
            <span>Lớp bộ môn</span>
            <strong>
              {
                ctx.data.classes.filter((c: Row) =>
                  ctx.user.assignments.some(
                    (a) => a.role === "TEACHER" && a.classId === c.id,
                  ),
                ).length
              }
            </strong>
          </div>
          <div className="panel">
            <span>Bộ câu hỏi của bạn</span>
            <strong>{summary ? summary.decks.length : "—"}</strong>
          </div>
          <div className="panel">
            <span>Bài ôn đang mở</span>
            <strong>
              {summary
                ? summary.deliveries.filter(
                    (d: Row) => d.open && d.type === "PRACTICE",
                  ).length
                : "—"}
            </strong>
          </div>
        </div>
      </header>
      {(summary?.sessions || [])
        .filter((session: Row) =>
          ["WAITING_ROOM", "IN_PROGRESS"].includes(session.state),
        )
        .map((session: Row) => (
          <div className="panel teacher-live-session" key={session.id}>
            <div>
              <strong>{session.title}</strong>
              <p>
                {session.state === "IN_PROGRESS"
                  ? "Đang kiểm tra"
                  : "Phòng chờ"}{" "}
                · Mã {session.join_code}
              </p>
            </div>
            <button
              className="button"
              onClick={() => ctx.navigate("test-room", session.id)}
            >
              Mở phòng
            </button>
          </div>
        ))}
      <div className="teacher-overview-grid">
        <Section title="Công việc giảng dạy">
          <div className="panel teacher-task teacher-task-primary">
            <h3>
              <FileText size={22} aria-hidden="true" />
              Chuẩn bị bài đánh giá tiếp theo
            </h3>
            <p>
              Chọn câu đã duyệt hoặc soạn câu mới, kiểm tra nội dung rồi giao
              cho lớp.
            </p>
            <button
              className="button primary"
              onClick={() => ctx.navigate("teacher")}
            >
              Soạn bộ câu hỏi <ArrowRight size={16} />
            </button>
          </div>
          <div className="panel teacher-task">
            <h3>
              <Users size={22} aria-hidden="true" />
              Hỗ trợ theo từng học sinh
            </h3>
            <p>
              Mở lớp để xem kết quả và rà soát lộ trình cần giáo viên duyệt.
            </p>
            <button
              className="text-button"
              onClick={() => ctx.navigate("students")}
            >
              Vào lớp học <ArrowRight size={16} />
            </button>
          </div>
        </Section>
        <Section title="Không gian lớp học">
          <div className="panel teacher-task">
            <h3>
              <BookOpen size={22} aria-hidden="true" />
              Lớp bộ môn
            </h3>
            <p>
              Danh sách lớp, học sinh và nội dung {ctx.data.subject.name} được
              phụ trách.
            </p>
            <button
              className="button secondary"
              onClick={() => ctx.navigate("students")}
            >
              Xem các lớp
            </button>
          </div>
          <div className="panel teacher-task">
            <h3>
              <Users size={22} aria-hidden="true" />
              Lớp chủ nhiệm
            </h3>
            <p>
              {ctx.data.classes
                .filter(
                  (c: Row) =>
                    c.homeroom_teacher_id === ctx.user.id ||
                    ctx.data.homeroom?.[c.id] === ctx.user.id,
                )
                .map((c: Row) => c.name)
                .join(", ") || "Chưa có lớp chủ nhiệm được phân công."}
            </p>
          </div>
        </Section>
      </div>
    </div>
  );
}

export function SchoolReport({ ctx }: { ctx: Context }) {
  const [year, setYear] = useState("preview-year");
  const [semester, setSemester] = useState(1);
  const [grades, setGrades] = useState<Row[]>([]);
  const student = ctx.role === "PARENT" ? ctx.parentStudentId : ctx.user.id;
  useEffect(() => {
    let current = true;
    api<Row[]>(`/gradebook?studentId=${student}`)
      .then((r) => {
        if (current) setGrades(r);
      })
      .catch((e) => ctx.notify(e.message));
    return () => {
      current = false;
    };
  }, [student, ctx.data]);
  const rows = grades.filter(
    (g) => g.academic_year_id === year && g.semester === semester,
  );
  return (
    <>
      <h1 className="sr-only">Sổ liên lạc</h1>
      <div className="report-filters">
        <label>
          Năm học
          <select value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="preview-year">2026 – 2027</option>
            <option value="previous-year">2025 – 2026 · Đã kết thúc</option>
          </select>
        </label>
        <label>
          Học kỳ
          <select
            value={semester}
            onChange={(e) => setSemester(Number(e.target.value))}
          >
            <option value={1}>Học kỳ I</option>
            <option value={2}>Học kỳ II</option>
          </select>
        </label>
        <Badge tone="blue">Chỉ xem kết quả đã công bố</Badge>
      </div>
      {year === "previous-year" && (
        <p className="scope-note">Năm học đã kết thúc · Chỉ xem lịch sử.</p>
      )}
      <section className="panel">
        <div className="section-heading">
          <h2>Bảng điểm các môn</h2>
        </div>
        <div className="table-scroll">
          <ResponsiveTable className="report-table gradebook-table">
            <thead>
              <tr>
                <th>Môn học</th>
                <th title="Đánh giá thường xuyên">ĐGTX</th>
                <th title="Giữa kỳ">GK</th>
                <th title="Cuối kỳ">CK</th>
                <th title="Trung bình môn">TBM</th>
              </tr>
            </thead>
            <tbody>
              {ctx.data.subjects.map((s: Row) => (
                <tr key={s.code}>
                  <td>{s.name}</td>
                  <td>
                    {rows
                      .filter(
                        (g) =>
                          g.subject === s.code &&
                          g.category === "Đánh giá thường xuyên",
                      )
                      .map((g) => (
                        <span className="score-chip" key={g.id}>
                          {Number(((g.score / g.max_score) * 10).toFixed(1))}
                        </span>
                      ))}
                  </td>
                  <td></td>
                  <td></td>
                  <td></td>
                </tr>
              ))}
            </tbody>
          </ResponsiveTable>
        </div>
      </section>
      {year === "preview-year" && semester === 1 && (
        <Section title="Nhận xét từ giáo viên">
          <div className="panel">
            <p>{ctx.data.profile.comments[0]?.body}</p>
            <small>{ctx.data.profile.comments[0]?.author}</small>
          </div>
        </Section>
      )}
    </>
  );
}

export function PrototypeBudget({ ctx }: { ctx: Context }) {
  const [limit, setLimit] = useState(ctx.data.prototypeBudget ?? 100000);
  return (
    <>
      <div className="sr-only">
        <h1>Ngân sách AI</h1>
      </div>
      <section className="panel budget-preview">
        <h2>Hạn mức sử dụng</h2>
        <label>
          Ngân sách (đồng)
          <input
            type="number"
            min={0}
            max={10000000}
            step={1000}
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
          />
        </label>
        <input
          aria-label="Kéo hạn mức AI"
          type="range"
          min={0}
          max={500000}
          step={10000}
          value={Math.min(limit, 500000)}
          onChange={(e) => setLimit(Number(e.target.value))}
        />
        <p>Đã dùng: 0đ · Kịch bản không gọi AI trả phí.</p>
        <button
          className="button primary"
          onClick={async () => {
            try {
              await api("/prototype-budget", "POST", { limit });
              await ctx.reload();
              ctx.notify("Đã lưu hạn mức.", "success");
            } catch (e) {
              ctx.notify((e as Error).message);
            }
          }}
        >
          Lưu hạn mức mẫu
        </button>
      </section>
    </>
  );
}
