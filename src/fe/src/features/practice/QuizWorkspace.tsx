import { practiceCounts, practiceCountLabel } from "./practiceCounts";
import { QuestionKnowledgeFields } from "../../shared/quiz/QuestionKnowledgeFields";
import { QuestionDraftFields } from "../../shared/quiz/QuestionDraftFields";
import { matchesQuestionType } from "../../shared/quiz/QuestionTypeFilter";
import { NumberInput } from "../../shared/ui/NumberInput";
import {
  QuestionReviewWorkspace,
  questionGroups,
  QuestionGroupNavigation,
  questionNeedsReview,
} from "../../shared/quiz/QuestionReviewWorkspace";
import "./DeckComposer.css";
import { DeckStructureSettings } from "./DeckStructureSettings";
import { Settings2, Pencil } from "lucide-react";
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
import { QuestionBrowser, bankQuestionForBrowser } from "./QuestionBrowser";
import { QuizTakingTemplate } from "../../shared/quiz/QuizTakingTemplate";

import { useFocusMode } from "../../app/useFocusMode";
import { PracticeReport } from "./PracticeReport";
import { PracticeStartModal } from "./PracticeStartModal";
import { PracticeHistory } from "./PracticeHistory";
import { PracticeExplanationPanel } from "./PracticeExplanationPanel";
import { TeacherExplanationEditor } from "./TeacherExplanationEditor";
import { QuestionExplanation } from "../../shared/quiz/QuestionExplanation";
import {
  pointsTotal,
  toTenPoints,
  pointsLabel,
} from "../../shared/quiz/questionPoints";
import { PracticeAnswerFeedback } from "./PracticeAnswerFeedback";
import {
  answeredQuestions,
  isStructured,
  responseComplete,
  responseAnswered,
  responseOutcome,
  type QuestionResponse,
  type StructuredQuestion,
} from "../../shared/quiz/questionResponses";
import { ResponseReview } from "../../shared/quiz/ResponseReview";

export function hasUnsavedDeckChanges(draft: Row, saved: Row | null) {
  return !saved || JSON.stringify(draft) !== JSON.stringify(saved);
}

// Authoring and practice share the API contract with the isolated preview adapter.
export function QuizWorkspace({
  ctx,
  teacher = false,
  onFocusChange,
  purpose = "PRACTICE",
  initialCreating = false,
  embeddedTest = false,
  onOpenTest,
}: {
  ctx: Context;
  teacher?: boolean;
  onFocusChange?: (active: boolean) => void;
  purpose?: "PRACTICE" | "TEST";
  initialCreating?: boolean;
  embeddedTest?: boolean;
  onOpenTest?: (deck: Row) => void;
}) {
  const [decks, setDecks] = useState<Row[]>([]);
  const [deliveries, setDeliveries] = useState<Row[]>([]);
  const [attempts, setAttempts] = useState<Row[]>([]);
  const [editing, setEditing] = useState<Row | null>(null);
  const savedDeck = useRef<Row | null>(null);
  function beginEditing(deck: Row) {
    savedDeck.current = deck.id ? structuredClone(deck) : null;
    setEditing(structuredClone(deck));
  }
  function closeEditor() {
    if (editing && hasUnsavedDeckChanges(editing, savedDeck.current))
      setConfirmClose(true);
    else setEditing(null);
  }
  const [source, setSource] = useState("");
  const [creating, setCreating] = useState(initialCreating);
  const [draftTitle, setDraftTitle] = useState("");
  const [structureOpen, setStructureOpen] = useState(false);
  const [beforeStructure, setBeforeStructure] = useState<Row | null>(null);
  const afterStructure = useRef<Row[] | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questionTab, setQuestionTab] = useState("answers");
  const composerScroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    composerScroll.current?.scrollTo({ top: 0 });
  }, [questionIndex, editing?.questions[questionIndex]?.id]);
  const [previewAll, setPreviewAll] = useState(false);

  const [confirmClose, setConfirmClose] = useState(false);
  useEffect(() => {
    if (!editing) {
      setQuestionIndex(0);
      setQuestionTab("answers");
      setPreviewAll(false);
      setBeforeStructure(null);
    }
  }, [!!editing]);
  const [assigning, setAssigning] = useState<Row | null>(null);
  const [reporting, setReporting] = useState<Row | null>(null);
  const visibleDecks = decks.filter(
    (d) => (d.intendedUse || "PRACTICE") === purpose,
  );
  const [active, setActive] = useState<Row | null>(null);
  const [starting, setStarting] = useState<Row | null>(null);
  const [pendingRun, setPendingRun] = useState<Row | null>(null);
  const [checks, setChecks] = useState<Record<string, Row>>({});
  const checkSequence = useRef<Record<string, number>>({});
  async function checkChoice(
    id: string,
    choice: number | undefined,
    values: number[] | undefined,
    response?: QuestionResponse,
  ) {
    if (active?.mode !== "STUDY") return;
    const sequence = (checkSequence.current[id] || 0) + 1;
    checkSequence.current[id] = sequence;
    if (
      choice === undefined &&
      !values?.length &&
      !responseAnswered(response)
    ) {
      setChecks((old) => ({ ...old, [id]: {} }));
      return;
    }
    const signature = JSON.stringify(response || values || [choice]);
    setChecks((old) => ({ ...old, [id]: { signature, loading: true } }));
    try {
      const saved = await api<Row>(
        `/practice-runs/${active.runId}/check`,
        "POST",
        {
          questionId: id,
          ...(response
            ? { response }
            : values
              ? { selections: values }
              : { choice }),
        },
      );
      if (checkSequence.current[id] === sequence)
        setChecks((old) => ({ ...old, [id]: { ...saved, signature } }));
    } catch (error) {
      if (checkSequence.current[id] === sequence)
        setChecks((old) => ({
          ...old,
          [id]: { signature, error: (error as Error).message },
        }));
    }
  }
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [selections, setSelections] = useState<Record<string, number[]>>({});
  const [responses, setResponses] = useState<Record<string, QuestionResponse>>(
    {},
  );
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
  useFocusMode(
    !!active && !result && !teacher,
    teacher ? undefined : onFocusChange,
  );
  useEffect(() => {
    if (!teacher) return;
    onFocusChange?.(!!editing);
    return () => onFocusChange?.(false);
  }, [teacher, !!editing, onFocusChange]);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  function leavePractice() {
    setActive(null);
    setResult(null);
    setAnswers({});
    setSelections({});
    setResponses({});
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
    if (!teacher) {
      const current = await api<Row>("/practice-runs/current");
      setPendingRun(current.id ? current : null);
    }
  }
  async function startRun(delivery: Row, mode: string) {
    const requestId = crypto.randomUUID();
    const saved = await api<Row>("/practice-runs", "POST", {
      deliveryId: delivery.id,
      requestId,
      mode,
    });
    attemptRequest.current = requestId;
    setActive({ ...delivery, runId: saved.id, mode });
    setStarting(null);
    setActiveQuestionIndex(0);
    setAnswers({});
    setSelections({});
    setResponses({});
    setFlags({});
    setChecks({});
    setResult(null);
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
    const resultCounts = result
      ? practiceCounts({
          ...result,
          questions: active.questions,
          answers,
          selections,
          responses,
        })
      : null;
    const completed = Object.keys(
      answeredQuestions(answers, selections, responses),
    ).length;
    const allComplete = active.questions.every(
      (question: StructuredQuestion) =>
        isStructured(question)
          ? responseComplete(question, responses[question.id])
          : answeredQuestions(answers, selections)[question.id] !== undefined,
    );
    const currentQuestion = active.questions[activeQuestionIndex];
    const q = currentQuestion;
    const checked =
      active.mode === "STUDY" &&
      checks[q.id]?.signature !== undefined &&
      checks[q.id]?.signature ===
        JSON.stringify(
          isStructured(q)
            ? responses[q.id]
            : selections[q.id] || [answers[q.id]],
        )
        ? checks[q.id]
        : null;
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
              <h2>
                {active.mode === "SELF_TEST"
                  ? "Em đã hoàn thành lượt tự kiểm tra!"
                  : "Em đã hoàn thành bài ôn!"}
              </h2>
              {(!ctx.prototype || ctx.data.demo) && (
                <AIFeedback key={result.id} attemptId={result.id} />
              )}
              <div
                className="practice-result-counts"
                role="group"
                aria-label="Kết quả ôn luyện"
              >
                <div className="is-correct">
                  <strong>{resultCounts!.correctCount}</strong>
                  <span>Câu đúng</span>
                </div>
                <div className="is-wrong">
                  <strong>{resultCounts!.wrongCount}</strong>
                  <span>Câu sai</span>
                </div>
                <div>
                  <strong>{resultCounts!.unansweredCount}</strong>
                  <span>Chưa trả lời</span>
                </div>
              </div>
              <p>
                {resultCounts!.correctCount === result.total
                  ? "Em đã trả lời đúng tất cả câu hỏi. Tiếp tục giữ nhịp học nhé!"
                  : "Cùng xem lại những câu cần củng cố để hiểu bài hơn nhé."}
              </p>
              <button
                className="button primary"
                disabled={busy}
                onClick={() =>
                  void run(() => startRun(active, active.mode || "STUDY"))
                }
              >
                Luyện tập lại
              </button>
            </section>
            <section className="result-answers" aria-label="Xem lại bài ôn">
              {active.questions.map((q: Row, i: number) => {
                const outcome = responseOutcome(
                  q as StructuredQuestion,
                  answers[q.id],
                  selections[q.id],
                  responses[q.id],
                );
                const correct = outcome === "CORRECT";
                return (
                  <article
                    className={`panel answer-review ${correct ? "answer-correct" : "answer-retry"}`}
                    key={q.id}
                  >
                    <div className="card-heading">
                      <strong>Câu {i + 1}</strong>
                      <Badge tone={correct ? "green" : "amber"}>
                        {correct
                          ? "✓ Chính xác"
                          : outcome === "UNANSWERED"
                            ? "Chưa trả lời"
                            : "Sai · Cần xem lại"}
                      </Badge>
                    </div>
                    <h3>{q.stem}</h3>
                    <ResponseReview
                      question={q as StructuredQuestion}
                      response={responses[q.id]}
                      answer={answers[q.id]}
                      selections={selections[q.id]}
                      correct={correct}
                    />
                    <div className="explanation">
                      {active.runId ? (
                        <PracticeExplanationPanel
                          runId={active.runId}
                          deliveryId={active.id}
                          question={{ id: q.id, stem: q.stem }}
                          number={i + 1}
                          initialExplanation={
                            q.explanation?.trim()
                              ? {
                                  text: q.explanation,
                                  source:
                                    q.explanationOrigin === "AI_ASSISTED"
                                      ? "TEACHER_REVIEWED_AI"
                                      : "TEACHER",
                                }
                              : undefined
                          }
                        />
                      ) : q.explanation?.trim() ? (
                        <QuestionExplanation text={q.explanation} />
                      ) : (
                        <p>Chưa có giải thích sẵn.</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          </div>
        ) : (
          <QuizTakingTemplate
            kind="practice"
            assistantAvailable={active.mode !== "SELF_TEST"}
            assistantContent={
              active.mode === "STUDY" && (
                <PracticeExplanationPanel
                  key={active.runId}
                  runId={active.runId}
                  deliveryId={active.id}
                  question={q}
                  number={activeQuestionIndex + 1}
                />
              )
            }
            assistantLockedMessage={
              active.mode === "SELF_TEST"
                ? "AI tạm khóa trong lượt Tự kiểm tra. Em có thể xem giải thích sau khi nộp."
                : undefined
            }
            deliveryId={active.id}
            questions={active.questions}
            index={activeQuestionIndex}
            answers={answers}
            selections={selections}
            responses={responses}
            onResponse={(id, response) => {
              setResponses((old) => ({ ...old, [id]: response }));
              setChecks((old) => ({ ...old, [id]: {} }));
            }}
            onResponseCommit={(id, response) =>
              void checkChoice(id, undefined, undefined, response)
            }
            onSelections={(id, values) => {
              setSelections((old) => ({ ...old, [id]: values }));
              void checkChoice(id, undefined, values);
            }}
            flags={flags}
            onQuestionChange={setActiveQuestionIndex}
            onAnswer={(id, choice) => {
              setAnswers((previous) => ({ ...previous, [id]: choice }));
              void checkChoice(id, choice, undefined);
            }}
            answerState={
              checked && !checked.loading && !checked.error
                ? checked.correct
                  ? "correct"
                  : "incorrect"
                : undefined
            }
            answerFeedback={
              checked && (
                <PracticeAnswerFeedback
                  key={`${q.id}:${checked.signature}:${!!checked.loading}`}
                  correct={checked.correct}
                  partial={checked.partial}
                  loading={checked.loading}
                  error={checked.error}
                />
              )
            }
            onClear={() => {
              setResponses((old) => {
                const next = { ...old };
                delete next[q.id];
                return next;
              });
              checkSequence.current[q.id] =
                (checkSequence.current[q.id] || 0) + 1;
              setChecks((old) => ({ ...old, [q.id]: {} }));
              setSelections((old) => {
                const next = { ...old };
                delete next[q.id];
                return next;
              });
              setAnswers((previous) => {
                const next = { ...previous };
                delete next[q.id];
                return next;
              });
            }}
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
                disabled={busy || (active.mode !== "SELF_TEST" && !allComplete)}
                onClick={() => setConfirmSubmit(true)}
              >
                {active.mode === "SELF_TEST"
                  ? "Nộp bài tự kiểm tra"
                  : "Nộp bài ôn tập"}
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
              <button
                className="button secondary"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await api(
                      `/practice-runs/${active.runId}/abandon`,
                      "POST",
                      {},
                    );
                    leavePractice();
                  })
                }
              >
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
            title={
              active.mode === "SELF_TEST"
                ? "Nộp bài tự kiểm tra?"
                : "Nộp bài ôn tập?"
            }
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
                      runId: active.runId,
                      answers,
                      responses,
                      selections: Object.fromEntries(
                        Object.entries(selections).filter(
                          ([, values]) => values.length,
                        ),
                      ),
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
  const pointQuestions =
    editing && purpose === "TEST"
      ? editing.scoringMode === "POINTS_10"
        ? editing.questions
        : toTenPoints(editing.questions)
      : [];
  const totalPoints = pointsTotal(pointQuestions);
  if (editing && teacher)
    return (
      <WorkEditor
        title={
          purpose === "TEST"
            ? editing.id
              ? "Chỉnh sửa đề kiểm tra"
              : "Soạn đề kiểm tra"
            : editing.id
              ? "Chỉnh sửa bài ôn"
              : "Soạn bài ôn"
        }
        busy={busy}
        close={closeEditor}
        heading={
          <header className="deck-composer-heading">
            <button
              className="button secondary"
              disabled={busy}
              onClick={closeEditor}
            >
              <ArrowLeft size={18} />
              Thoát
            </button>
            {purpose === "TEST" && (
              <section
                className={`exam-points-summary ${totalPoints === 10 ? "is-complete" : "needs-points"}`}
                aria-label="Phân bổ điểm đề kiểm tra"
              >
                <div>
                  <small>Tổng điểm</small>
                  <strong>
                    {pointsLabel(totalPoints)}
                    <span>/10 điểm</span>
                  </strong>
                </div>
                <p>
                  {totalPoints === 10
                    ? "Đã phân bổ đủ điểm."
                    : "Phân bổ đủ 10 điểm để duyệt đề."}
                </p>
                <button
                  className="button secondary"
                  disabled={!editing.questions.length}
                  onClick={() =>
                    setEditing({
                      ...editing,
                      scoringMode: "POINTS_10",
                      questions: toTenPoints(editing.questions, true),
                      reviewed: false,
                    })
                  }
                >
                  Chia đều 10 điểm
                </button>
              </section>
            )}
            <label className="deck-composer-title">
              <span className="sr-only">Tên đề</span>
              <input
                aria-label="Tên đề"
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
              <Pencil size={18} aria-hidden="true" />
            </label>
            <p>
              {ctx.data.subject?.name} · Khối {editing.grade} ·{" "}
              {editing.questions.length} câu
            </p>
          </header>
        }
      >
        <div className="authoring-mobile-notice" role="status">
          <h2>Soạn đề trên máy tính</h2>
          <p>Thầy cô vui lòng sử dụng máy tính để soạn đề.</p>
          <p>Nội dung đang soạn vẫn được giữ khi thầy cô mở rộng cửa sổ này.</p>
        </div>
        <div className="composer-source-toolbar">
          <div className="compose-sources" aria-label="Cách bổ sung câu hỏi">
            {[
              ["word", "Nhập từ Word"],
              ["bank", "Từ ngân hàng"],
              ["ai", "AI hỗ trợ"],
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
              className="button secondary"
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
          <div className="composer-toolbar">
            <button
              className="button secondary"
              disabled={!editing.questions.length}
              onClick={() => setPreviewAll(true)}
            >
              Xem trước toàn đề
            </button>
          </div>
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
            <QuestionReviewWorkspace
              questions={editing.questions}
              allowEssay={purpose === "TEST"}
              showExplanation={purpose === "PRACTICE"}
            />
          </Modal>
        )}
        <div className="deck-composer-content">
          <div
            className="deck-composer-main"
            ref={composerScroll}
            role="region"
            aria-label="Nội dung soạn câu hỏi"
            tabIndex={0}
          >
            {!editing.questions.length && (
              <Empty title="Bắt đầu với những câu hỏi của thầy cô">
                Nhập từ Word, chọn từ ngân hàng hoặc tạo câu hỏi thủ công.
              </Empty>
            )}

            {editing.questions.map(
              (q: Row, i: number) =>
                i === Math.min(questionIndex, editing.questions.length - 1) && (
                  <section
                    className="question-edit panel focused-question"
                    key={q.id}
                  >
                    <div className="card-heading">
                      <h3>
                        {
                          questionGroups.find((g) =>
                            matchesQuestionType(q, g.type),
                          )?.title
                        }{" "}
                        · Câu{" "}
                        {
                          editing.questions
                            .slice(0, i + 1)
                            .filter((item: Row) =>
                              matchesQuestionType(
                                item,
                                questionGroups.find((g) =>
                                  matchesQuestionType(q, g.type),
                                )?.type || "ALL",
                              ),
                            ).length
                        }
                      </h3>
                      {purpose === "TEST" && (
                        <label className="exam-question-points">
                          Điểm câu này
                          <NumberInput
                            aria-label={`Điểm câu ${i + 1}`}
                            min={0.0001}
                            max={10}
                            step={0.0001}
                            value={pointQuestions[i].weight}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                scoringMode: "POINTS_10",
                                reviewed: false,
                                questions: pointQuestions.map(
                                  (item: Row, index: number) =>
                                    index === i
                                      ? {
                                          ...item,
                                          weight: Number(e.target.value),
                                        }
                                      : item,
                                ),
                              })
                            }
                          />
                        </label>
                      )}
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
                            setEditing({
                              ...editing,
                              questions,
                              reviewed: false,
                            });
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
                            setEditing({
                              ...editing,
                              questions,
                              reviewed: false,
                            });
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
                    <QuestionDraftFields
                      tab={questionTab}
                      setTab={setQuestionTab}
                      key={q.id}
                      question={q}
                      allowEssay={purpose === "TEST"}
                      update={(patch) =>
                        setEditing(
                          (old) =>
                            old && {
                              ...old,
                              reviewed: false,
                              questions: old.questions.map(
                                (item: Row, j: number) =>
                                  j === i ? { ...item, ...patch } : item,
                              ),
                            },
                        )
                      }
                      settings={
                        <>
                          {" "}
                          <div className="question-settings-fields">
                            <QuestionKnowledgeFields
                              unitId={q.unitId || ""}
                              lessons={ctx.data.lessons || []}
                              units={ctx.data.units || []}
                              change={(unitId) =>
                                updateQuestion(i, "unitId", unitId)
                              }
                            />
                            {purpose === "PRACTICE" && (
                              <TeacherExplanationEditor
                                question={q}
                                onChange={(text, origin) =>
                                  setEditing(
                                    (previous) =>
                                      previous && {
                                        ...previous,
                                        reviewed: false,
                                        questions: previous.questions.map(
                                          (item: Row, index: number) =>
                                            index === i
                                              ? {
                                                  ...item,
                                                  explanation: text,
                                                  explanationOrigin: origin,
                                                }
                                              : item,
                                        ),
                                      },
                                  )
                                }
                              />
                            )}
                            <label className="confirmation-label">
                              <input
                                type="checkbox"
                                checked={!!q.shuffleSafe}
                                onChange={(e) =>
                                  updateQuestion(
                                    i,
                                    "shuffleSafe",
                                    e.target.checked,
                                  )
                                }
                              />
                              Cho phép đảo phương án: câu không phụ thuộc thứ tự
                              đáp án hoặc ngữ liệu nhóm.
                            </label>
                          </div>
                        </>
                      }
                    />
                  </section>
                ),
            )}
          </div>
          <QuestionGroupNavigation
            questions={editing.questions}
            index={Math.min(questionIndex, editing.questions.length - 1)}
            onChange={setQuestionIndex}
            allowEssay={purpose === "TEST"}
            action={
              <button
                className="icon-button"
                aria-label="Cấu trúc đề"
                onClick={() => setStructureOpen(true)}
              >
                <Settings2 size={21} />
              </button>
            }
          />
        </div>
        {beforeStructure && editing.questions === afterStructure.current && (
          <button
            className="button secondary"
            onClick={() => {
              setEditing({
                ...editing,
                questions: beforeStructure.questions,
                scoringMode: beforeStructure.scoringMode,
                reviewed: false,
              });
              setBeforeStructure(null);
              setQuestionIndex(0);
            }}
          >
            Hoàn tác thay đổi cấu trúc
          </button>
        )}
        {structureOpen && (
          <DeckStructureSettings
            questions={purpose === "TEST" ? pointQuestions : editing.questions}
            allowEssay={purpose === "TEST"}
            unitId={ctx.data.units?.[0]?.id || ""}
            close={() => setStructureOpen(false)}
            apply={(questions) => {
              setBeforeStructure({
                questions: editing.questions,
                scoringMode: editing.scoringMode,
              });
              afterStructure.current = questions;
              setEditing({
                ...editing,
                questions,
                scoringMode:
                  purpose === "TEST" ? "POINTS_10" : editing.scoringMode,
                reviewed: false,
              });
              setQuestionIndex(0);
            }}
          />
        )}
        <div className="toolbar sticky-actions">
          <label className="confirmation-label">
            <input
              type="checkbox"
              checked={editing.reviewed}
              disabled={purpose === "TEST" && totalPoints !== 10}
              onChange={(e) =>
                setEditing({ ...editing, reviewed: e.target.checked })
              }
            />
            Tôi đã kiểm tra nội dung, đáp án và phạm vi kiến thức.
          </label>
          <button
            className="button primary"
            disabled={
              busy ||
              !editing.title.trim() ||
              !editing.questions.length ||
              editing.questions.some((q: Row) =>
                questionNeedsReview(q, purpose === "TEST"),
              )
            }
            onClick={() =>
              run(async () => {
                const missingUnit = editing.questions.findIndex(
                  (q: Row) =>
                    !ctx.data.units.some((unit: Row) => unit.id === q.unitId),
                );
                if (missingUnit >= 0) {
                  setQuestionIndex(missingUnit);
                  setQuestionTab("settings");
                  throw Error(
                    "Thầy cô chọn bài học và nội dung được đánh giá cho câu hỏi trước khi lưu.",
                  );
                }
                await api("/decks", "POST", editing);
                setEditing(null);
                ctx.notify("Đã lưu bộ câu hỏi.", "success");
              })
            }
          >
            {purpose === "TEST" ? "Lưu bài kiểm tra" : "Lưu bài ôn"}
          </button>
        </div>
        {confirmClose && (
          <Modal
            title="Rời trình soạn?"
            close={() => setConfirmClose(false)}
            footer={
              <div className="deck-exit-actions">
                <button
                  className="button secondary"
                  onClick={() => {
                    setConfirmClose(false);
                    setEditing(null);
                  }}
                >
                  Bỏ thay đổi và đóng
                </button>
                <button
                  className="button primary"
                  onClick={() => setConfirmClose(false)}
                >
                  Tiếp tục soạn
                </button>
              </div>
            }
          >
            <p>Các thay đổi chưa lưu sẽ không được giữ lại.</p>
          </Modal>
        )}
        {source === "word" ? (
          <WordQuestionImport
            ctx={ctx}
            allowEssay={purpose === "TEST"}
            close={() => setSource("")}
            add={async (questions) => {
              if (editing.questions.length + questions.length > 50)
                throw Error(
                  "Mỗi đề có tối đa 50 câu. Thầy cô loại bớt câu trước khi nhập thêm.",
                );
              setQuestionIndex(editing.questions.length);
              setPreviewAll(false);
              setEditing({
                ...editing,
                reviewed: false,
                questions: [...editing.questions, ...questions],
              });
            }}
          />
        ) : source === "ai" && (!ctx.prototype || ctx.data.demo) ? (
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
              allowEssay={purpose === "TEST"}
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
          {embeddedTest ? (
            <h2>Đề kiểm tra</h2>
          ) : (
            <h1 className="sr-only">
              {teacher && purpose === "TEST" ? "Soạn đề kiểm tra" : "Ôn luyện"}
            </h1>
          )}
        </div>
        {teacher && (
          <button
            className="button primary"
            onClick={() => {
              setDraftTitle("");
              setCreating(true);
            }}
          >
            <Plus size={18} />
            {purpose === "TEST" ? "Tạo đề kiểm tra" : "Tạo bài ôn"}
          </button>
        )}
      </div>
      {creating && (
        <Modal
          title={purpose === "TEST" ? "Tạo bài kiểm tra" : "Tạo bài ôn"}
          close={() => setCreating(false)}
        >
          <form
            className="deck-create-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (draftTitle.trim().length < 3) return;
              beginEditing({
                title: draftTitle.trim(),
                grade: ctx.data.subject.grade,
                subject: ctx.data.subject.code,
                questions: [],
                reviewed: false,
                intendedUse: purpose,
                scoringMode: purpose === "TEST" ? "POINTS_10" : "WEIGHTED",
              });
              setCreating(false);
            }}
          >
            <label>
              Tên {purpose === "TEST" ? "bài kiểm tra" : "bài ôn"} *
              <input
                autoFocus
                required
                minLength={3}
                maxLength={200}
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder={
                  purpose === "TEST"
                    ? "VD: Kiểm tra 15 phút"
                    : "VD: Ôn tập thông tin và dữ liệu"
                }
              />
            </label>
            <div className="form-grid">
              <label>
                Môn học
                <input
                  readOnly
                  value={ctx.data.subject?.name || ctx.data.subject.code}
                />
              </label>
              <label>
                Khối
                <input readOnly value={ctx.data.subject.grade} />
              </label>
            </div>
            <div className="word-import-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setCreating(false)}
              >
                Quay lại
              </button>
              <button
                className="button primary"
                disabled={draftTitle.trim().length < 3}
              >
                Vào trình soạn <ArrowRight size={17} />
              </button>
            </div>
          </form>
        </Modal>
      )}
      <div className="quiz-toolbar">
        <label className="search-control">
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm bộ câu hỏi"
            placeholder={
              purpose === "TEST"
                ? "Tìm tên đề kiểm tra…"
                : "Tìm tên bài ôn, chủ đề…"
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div className="quiz-catalog">
        {(teacher
          ? visibleDecks
          : deliveries.filter((d) => d.type === "PRACTICE")
        )
          .filter((d) =>
            d.title
              .toLocaleLowerCase("vi")
              .includes(search.toLocaleLowerCase("vi")),
          )
          .map((d) => {
            const previous = attempts.filter((a) => a.deliveryId === d.id);
            const className =
              d.className ||
              d.class_name ||
              ctx.data.classes?.find((c: Row) => d.classIds?.includes(c.id))
                ?.name;
            const deliveryMeta = [
              d.teacherName || d.teacher_name,
              className ? `Lớp ${className}` : "",
            ]
              .filter(Boolean)
              .join(" · ");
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
                <p>
                  {ctx.data.subject?.name} · Khối{" "}
                  {d.grade || ctx.data.subject?.grade} · {d.questions.length}{" "}
                  câu
                </p>
                {(teacher || deliveryMeta) && (
                  <small>{teacher ? "Bộ câu hỏi của bạn" : deliveryMeta}</small>
                )}
                {previous.length > 0 && (
                  <p className="attempt-note">
                    Lần gần nhất: {practiceCountLabel(previous.at(-1)!)}
                  </p>
                )}
                <div
                  className={`quiz-tile-actions ${teacher ? "" : "quiz-tile-actions-student"}`}
                >
                  {teacher ? (
                    <>
                      {purpose === "PRACTICE" && (
                        <button
                          className="button primary"
                          onClick={() => setAssigning(d)}
                          disabled={
                            !d.reviewed ||
                            (d.intendedUse || "PRACTICE") !== "PRACTICE"
                          }
                        >
                          Giao cho lớp
                        </button>
                      )}
                      {purpose === "TEST" && (
                        <button
                          className="button secondary"
                          onClick={() =>
                            onOpenTest
                              ? onOpenTest(d)
                              : ctx.navigate("test-plans", d.id)
                          }
                          disabled={!d.reviewed || d.intendedUse !== "TEST"}
                        >
                          Tạo phiên kiểm tra
                        </button>
                      )}
                      <button
                        className="text-button"
                        onClick={() => beginEditing(d)}
                      >
                        Chỉnh sửa
                      </button>
                      {purpose === "PRACTICE" &&
                        deliveries.some(
                          (item) => (item.deckId || item.deck_id) === d.id,
                        ) && (
                          <button
                            className="text-button"
                            onClick={() =>
                              setReporting(
                                deliveries.find(
                                  (item) =>
                                    (item.deckId || item.deck_id) === d.id,
                                )!,
                              )
                            }
                          >
                            Xem báo cáo
                          </button>
                        )}
                    </>
                  ) : (
                    <button
                      className="button primary"
                      disabled={!d.open}
                      onClick={() => setStarting(d)}
                    >
                      Bắt đầu ôn
                      <ArrowRight size={17} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
      </div>
      {!(teacher ? visibleDecks : deliveries).length && (
        <Empty
          title={
            teacher
              ? purpose === "TEST"
                ? "Chưa có đề kiểm tra"
                : "Chưa có bài ôn"
              : "Chưa có bài được giao"
          }
        />
      )}
      {teacher && purpose === "PRACTICE" && (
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
                          onClick={() => setReporting(d)}
                        >
                          Xem báo cáo
                        </button>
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
      {reporting && (
        <PracticeReport
          delivery={reporting}
          deliveries={deliveries.filter(
            (d) =>
              (d.deckId || d.deck_id) ===
              (reporting.deckId || reporting.deck_id),
          )}
          select={setReporting}
          close={() => setReporting(null)}
        />
      )}
      {!teacher && starting && (
        <PracticeStartModal
          title={starting.title}
          busy={busy}
          blocked={!!pendingRun}
          close={() => setStarting(null)}
          start={(mode) => void run(() => startRun(starting, mode))}
        />
      )}
      {!teacher && pendingRun && (
        <Modal
          title="Lượt làm chưa nộp"
          close={() => setPendingRun(null)}
          busy={busy}
        >
          <p>
            {pendingRun.title}: lượt{" "}
            {pendingRun.mode === "SELF_TEST"
              ? "Tự kiểm tra"
              : "Ôn có hướng dẫn"}{" "}
            chưa nộp nên chưa có kết quả. Đáp án ở trang trước không được lưu.
            Thoát lượt này để bắt đầu lại.
          </p>
          <div className="toolbar practice-confirm-actions">
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await api(
                    `/practice-runs/${pendingRun.id}/abandon`,
                    "POST",
                    {},
                  );
                  setPendingRun(null);
                })
              }
            >
              Thoát lượt chưa nộp
            </button>
          </div>
        </Modal>
      )}
      {!teacher && attempts.length > 0 && (
        <PracticeHistory
          attempts={attempts}
          deliveries={deliveries}
          review={(attempt) => {
            setActive({
              id: attempt.deliveryId,
              title:
                deliveries.find((d) => d.id === attempt.deliveryId)?.title ||
                "Bài ôn đã nộp",
              questions: attempt.questions,
              mode: attempt.mode,
              runId: attempt.runId,
            });
            setAnswers(attempt.answers || {});
            setSelections(attempt.selections || {});
            setResponses(attempt.responses || {});
            setResult(attempt);
          }}
        />
      )}
      {assigning && (
        <AssignQuiz
          deck={assigning}
          ctx={ctx}
          busy={busy}
          close={() => setAssigning(null)}
          submit={(classIds) => {
            void run(async () => {
              await api("/deliveries", "POST", {
                deckId: assigning.id,
                classIds,
                type: "PRACTICE",
              });
              setAssigning(null);
            });
          }}
        />
      )}
    </>
  );
}

function QuestionSource({
  kind,
  allowEssay,
  ctx,
  existing,
  close,
  add,
}: {
  kind: string;
  allowEssay: boolean;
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
        setBank(
          rows
            .map((row) => bankQuestionForBrowser(row, ctx.data.units))
            .filter((q) => allowEssay || q.kind !== "ESSAY"),
        ),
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
                  <NumberInput
                    key={field}
                    aria-label={`${r.title} · ${field === "easy" ? "Dễ" : "Trung bình"}`}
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
  submit: (ids: string[]) => void;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const classes = ctx.data.classes.filter(
    (c: Row) =>
      c.grade === deck.grade &&
      ctx.user.assignments.some(
        (a) =>
          a.role === "TEACHER" &&
          a.classId === c.id &&
          a.subject === deck.subject,
      ),
  );
  return (
    <Modal title="Giao bài ôn cho lớp" busy={busy} close={close}>
      <h3>{deck.title}</h3>
      <p>
        Tin học · Khối {deck.grade} · {deck.questions.length} câu đã duyệt
      </p>
      {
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
      }
      <button
        className="button primary"
        disabled={!ids.length || busy}
        onClick={() => submit(ids)}
      >
        Mở ôn tập cho {ids.length || "các"} lớp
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
              Chuẩn bị bài ôn tiếp theo
            </h3>
            <p>
              Chọn câu đã duyệt hoặc soạn câu mới, kiểm tra nội dung rồi giao
              cho lớp.
            </p>
            <button
              className="button primary"
              onClick={() => ctx.navigate("teacher")}
            >
              Tạo bài ôn <ArrowRight size={16} />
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
          <NumberInput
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
