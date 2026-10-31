import { QuizWorkspace } from "../practice/QuizWorkspace";
import { SessionCollectionSettings } from "./SessionCollectionSettings";
import { NumberInput } from "../../shared/ui/NumberInput";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock3,
  FileText,
  Monitor,
  Pause,
  Play,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  WifiOff,
  X,
  TriangleAlert,
} from "lucide-react";
import type { Context } from "../../app/App";
import { api, isPrototype, type Row } from "../../shared/api/api";
import {
  Badge,
  Empty,
  Modal,
  ResponsiveTable,
} from "../../shared/ui/components";
import {
  QuestionBrowser,
  QuestionDetail,
  difficultyNames,
} from "../practice/QuestionBrowser";
import { QuestionStepControls } from "../../shared/quiz/QuestionNavigation";
import {
  createTestPlan,
  sessionTitle,
  generateVariants,
  modeNames,
  roomNames,
  eventNames,
  needsAttention,
  prioritizeParticipants,
  participantScore,
  participantQuestionOutcome,
  validateVariants,
  type Allocation,
  type Participant,
  type TestConfig,
  type TestMode,
  type TestPlan,
  type TestRoom,
  type Variant,
} from "./testModel";
import "./TestWorkspace.css";
import { type StructuredQuestion } from "../../shared/quiz/questionResponses";
import { ResponseReview } from "../../shared/quiz/ResponseReview";
import { participantAnswered } from "./testModel";
import { EssayGrading } from "./EssayGrading";

const clock = (n: number) =>
  `${Math.floor(Math.max(0, n) / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(Math.max(0, n) % 60)
    .toString()
    .padStart(2, "0")}`;
const time = (n: number) =>
  new Date(n).toLocaleTimeString("vi-VN", {
    timeZone: "Asia/Saigon",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
const attentionText = (p: Participant) =>
  p.connection === "OFFLINE"
    ? "Mất kết nối"
    : p.away
      ? "Rời màn hình làm bài"
      : p.fullscreenExit
        ? "Thoát toàn màn hình"
        : "Đang làm bài";
function Avatar({ student }: { student: Participant }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="test-avatar">
      {student.avatar && !failed ? (
        <img src={student.avatar} alt="" onError={() => setFailed(true)} />
      ) : (
        <UserRound size={25} aria-hidden="true" />
      )}
    </span>
  );
}

export function TestWorkspace({
  ctx,
  sourceId = "",
  initialSessionId = "",
  initialCreating = false,
  onFocusChange,
}: {
  ctx: Context;
  sourceId?: string;
  initialSessionId?: string;
  initialCreating?: boolean;
  onFocusChange?: (active: boolean) => void;
}) {
  const [plans, setPlans] = useState<TestPlan[]>([]);
  const [decks, setDecks] = useState<Row[]>([]);
  const [creating, setCreating] = useState(!!sourceId);
  const [creationSource, setCreationSource] = useState(sourceId);
  const [authoring, setAuthoring] = useState(false);
  const [planId, setPlanId] = useState("");
  const [roomId, setRoomId] = useState("");
  const catalogTop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    catalogTop.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [roomId, authoring, creating]);
  useEffect(() => {
    onFocusChange?.(!!roomId || authoring);
    return () => onFocusChange?.(false);
  }, [!!roomId, authoring, onFocusChange]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [syncError, setSyncError] = useState("");
  const mutationVersion = useRef(0);
  const displayError = error || syncError;
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    Promise.all([api<TestPlan[]>("/test-plans"), api<Row[]>("/decks")])
      .then(([p, d]) => {
        if (active) {
          setPlans(p);
          if (initialSessionId) {
            const target = p.find((item) =>
              item.rooms.some((r) => r.id === initialSessionId),
            );
            if (target) {
              setPlanId(target.id);
              setRoomId(initialSessionId);
            } else {
              setError(
                "Không tìm thấy phòng kiểm tra trong môn học đang chọn.",
              );
            }
          }
          setDecks(
            d.filter(
              (q) =>
                q.reviewed &&
                q.intendedUse === "TEST" &&
                q.owner === ctx.user.id &&
                q.subject === ctx.data.subject?.code &&
                q.grade === ctx.data.subject?.grade,
            ),
          );
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    ctx.user.id,
    ctx.data.subject?.code,
    ctx.data.subject?.grade,
    initialSessionId,
  ]);
  useEffect(() => {
    if (ctx.prototype || creating) return;
    let alive = true,
      inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      const version = mutationVersion.current;
      try {
        const next = await api<TestPlan[]>("/test-plans");
        if (alive && version === mutationVersion.current) {
          setPlans(next);
          setSyncError("");
        }
      } catch (e) {
        if (alive) setSyncError((e as Error).message);
      } finally {
        inFlight = false;
      }
    };
    const timer = window.setInterval(refresh, 2000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [ctx.prototype, creating]);
  const plan = plans.find((p) => p.id === planId);
  const room = plan?.rooms.find((r) => r.id === roomId);
  async function update(
    action: string,
    studentId = "",
    value = "",
    studentIds: string[] = [],
  ) {
    if (!plan || !room || busy) return false;
    mutationVersion.current++;
    setBusy(true);
    setError("");
    try {
      const saved = await api<TestPlan>(
        `/test-plans/${plan.id}/rooms/${room.id}`,
        "POST",
        { action, studentId, value, studentIds },
      );
      setPlans((previous) =>
        previous.map((p) => (p.id === saved.id ? saved : p)),
      );
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      mutationVersion.current++;
      setBusy(false);
    }
  }
  const eligibleClasses = ctx.data.classes.filter(
    (c: Row) =>
      c.grade === ctx.data.subject?.grade &&
      ctx.user.assignments.some(
        (a) =>
          a.role === "TEACHER" &&
          a.classId === c.id &&
          a.subject === ctx.data.subject?.code,
      ),
  );
  if (loading) return <Empty title="Đang mở không gian kiểm tra…" />;
  if (creating)
    return (
      <TestBuilder
        ctx={ctx}
        decks={decks}
        classes={eligibleClasses}
        sourceId={creationSource}
        close={() => setCreating(false)}
        created={(p) => {
          setPlans((prev) => [...prev.filter((item) => item.id !== p.id), p]);
          setPlanId("");
          setCreating(false);
        }}
      />
    );
  if (plan && room)
    return (
      <RoomDashboard
        key={room.id}
        plan={{
          ...plan,
          ...room.config,
          title: sessionTitle(plan, room),
          variants: room.variants || plan.variants,
        }}
        preview={!!ctx.prototype && !ctx.data.demo}
        room={room}
        busy={busy}
        error={displayError}
        update={update}
        back={() => {
          setRoomId("");
          setPlanId("");
          setError("");
        }}
      />
    );
  return (
    <div
      ref={catalogTop}
      className={authoring ? "test-authoring" : "test-workspace"}
    >
      {!authoring && <h1 className="sr-only">Kiểm tra</h1>}
      <QuizWorkspace
        ctx={ctx}
        teacher
        purpose="TEST"
        embeddedTest
        initialCreating={initialCreating}
        onFocusChange={setAuthoring}
        onOpenTest={(deck) => {
          setDecks((old) => [...old.filter((d) => d.id !== deck.id), deck]);
          setCreationSource(deck.id);
          setCreating(true);
        }}
      />
      {!authoring && (
        <section
          aria-label="Các phiên kiểm tra"
          className="test-session-catalog"
        >
          <div className="section-heading">
            <h2>Các phiên kiểm tra</h2>
            <label className="search-control">
              <Search size={18} />
              <input
                aria-label="Tìm phiên kiểm tra"
                placeholder="Tìm tên đề hoặc lớp…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </div>
          {displayError && (
            <p className="test-error" role="alert">
              {displayError}
            </p>
          )}
          <div className="test-class-grid">
            {plans
              .flatMap((p) => p.rooms.map((r) => ({ p, r })))
              .filter(({ p, r }) =>
                `${sessionTitle(p, r)} ${p.title} ${r.name}`
                  .toLocaleLowerCase("vi")
                  .includes(search.toLocaleLowerCase("vi")),
              )
              .map(({ p, r }) => (
                <article className="panel test-class-card" key={r.id}>
                  <div className="test-card-top">
                    <span className="subject-symbol">
                      <ClipboardCheck size={24} />
                    </span>
                    <Badge
                      tone={
                        r.state === "IN_PROGRESS"
                          ? "amber"
                          : r.state === "COMPLETED"
                            ? "green"
                            : "blue"
                      }
                    >
                      {roomNames[r.state]}
                    </Badge>
                  </div>
                  <h3>{sessionTitle(p, r)}</h3>
                  <small>Đề: {p.title}</small>
                  <p>
                    Lớp {r.name} · {r.config?.questionCount ?? p.questionCount}{" "}
                    câu · {r.config?.duration ?? p.duration} phút
                  </p>
                  <small>
                    {
                      r.participants.filter((student) => student.submitted)
                        .length
                    }
                    /{r.participants.length} đã nộp · Đợt {r.round || 1}
                  </small>
                  <button
                    className="button primary"
                    onClick={() => {
                      setPlanId(p.id);
                      setRoomId(r.id);
                      setError("");
                    }}
                  >
                    {["GRADING", "COMPLETED", "CANCELLED"].includes(r.state)
                      ? "Mở bài kiểm tra"
                      : "Mở phiên lớp"}
                    <ArrowRight size={16} />
                  </button>
                </article>
              ))}
          </div>
          {!plans.some((p) => p.rooms.length) && (
            <Empty title="Chưa có phiên kiểm tra">
              Chọn Tạo phiên kiểm tra trên một đề đã duyệt để giao cho lớp.
            </Empty>
          )}
          {!!search &&
            !plans.some((p) =>
              p.rooms.some((r) =>
                `${sessionTitle(p, r)} ${p.title} ${r.name}`
                  .toLocaleLowerCase("vi")
                  .includes(search.toLocaleLowerCase("vi")),
              ),
            ) && <Empty title="Không có phiên phù hợp" />}
        </section>
      )}
    </div>
  );
}

export function TestBuilder({
  ctx,
  decks,
  classes,
  sourceId,
  reusePlan,
  close,
  created,
}: {
  ctx: Context;
  decks: Row[];
  classes: Row[];
  sourceId: string;
  reusePlan?: TestPlan;
  close: () => void;
  created: (p: TestPlan) => void;
}) {
  const defaultSource =
    decks.find((d) => d.id === sourceId) ||
    decks.find((d) => d.id === "test-common") ||
    decks[0];
  const reuseSource = !!sourceId;
  const firstStep = reuseSource ? 2 : 0;
  const [step, setStep] = useState(firstStep);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step]);
  const [config, setConfig] = useState<TestConfig>({
    title: defaultSource?.title || "",
    mode: "COMMON",
    duration: 15,
    questionCount: defaultSource?.questions.length || 20,
    allocation: "BALANCED",
    shuffleQuestions: false,
    shuffleChoices: false,
    ...(reusePlan
      ? {
          title: reusePlan.title,
          mode: reusePlan.mode,
          duration: reusePlan.duration,
          questionCount: reusePlan.questionCount,
          allocation: reusePlan.allocation,
          shuffleQuestions: reusePlan.shuffleQuestions,
          shuffleChoices: reusePlan.shuffleChoices,
          autoCollectAfter: 0,
        }
      : {}),
  });
  const [source, setSource] = useState(defaultSource?.id || "");
  const [amount, setAmount] = useState(4);
  const [matrix, setMatrix] = useState<Record<string, number>>({});
  const [manual, setManual] = useState<
    { code: string; source: string; questions: Row[] }[]
  >([
    {
      code: "101",
      source: defaultSource?.id || "",
      questions: structuredClone(defaultSource?.questions || []),
    },
    {
      code: "102",
      source:
        decks.find((d) => d.id === "test-code-102")?.id ||
        defaultSource?.id ||
        "",
      questions: structuredClone(
        (decks.find((d) => d.id === "test-code-102") || defaultSource)
          ?.questions || [],
      ),
    },
  ]);
  const [picking, setPicking] = useState<number | null>(null);
  const [variants, setVariants] = useState<Variant[]>(
    reusePlan
      ? structuredClone(reusePlan.variants)
      : reuseSource && defaultSource
        ? [{ code: "101", questions: structuredClone(defaultSource.questions) }]
        : [],
  );
  const [reviewed, setReviewed] = useState(reuseSource);
  const [seen, setSeen] = useState<string[]>([]);
  const [classIds, setClassIds] = useState<string[]>([]);
  const [synthetic, setSynthetic] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const deck = decks.find((d) => d.id === source);
  const groups: Allocation[] = Array.from(
    new Set(
      (deck?.questions || []).map((q: Row) => `${q.unitId}|${q.difficulty}`),
    ),
  ).map((key) => {
    const [unitId, difficulty] = String(key).split("|");
    return { unitId, difficulty, count: matrix[String(key)] || 0 };
  });
  function changeMode(mode: TestMode) {
    const selected =
      mode === "RANDOM"
        ? decks.find((d) => d.id === "test-pool") || deck
        : deck;
    if (selected) setSource(selected.id);
    setMatrix({});
    setVariants([]);
    setReviewed(false);
    setSeen([]);
    setConfig((c) => ({
      ...c,
      mode,
      questionCount: mode === "COMMON" ? selected?.questions.length || 20 : 20,
    }));
  }
  function prepare() {
    try {
      if (
        !deck ||
        !config.title.trim() ||
        !Number.isInteger(config.duration) ||
        config.duration < 1 ||
        config.duration > 180
      )
        throw new Error(
          "Chọn bộ câu hỏi, nhập tên và thời lượng từ 1 đến 180 phút.",
        );
      if (
        config.shuffleQuestions &&
        (config.mode === "MANUAL"
          ? manual.flatMap((m) => m.questions)
          : deck.questions
        ).some((q: Row) => q.groupId)
      )
        throw new Error(
          "Có nhóm câu dùng chung ngữ liệu. Tắt đảo câu để giữ thứ tự nhóm.",
        );
      const result =
        config.mode === "COMMON"
          ? [{ code: "101", questions: structuredClone(deck.questions) }]
          : config.mode === "RANDOM"
            ? generateVariants(deck.questions, groups, amount)
            : manual.map((m) => ({
                code: m.code.trim(),
                questions: structuredClone(m.questions),
              }));
      validateVariants(result, config.questionCount, config.mode);
      setVariants(result);
      setReviewed(false);
      setSeen([]);
      setError("");
      setStep(1);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      const sourceIds =
        config.mode === "MANUAL"
          ? [...new Set(manual.map((m) => m.source))]
          : [source];
      const payload = {
        planId: reusePlan?.id,
        config: { ...config, autoCollectAfter: 0 },
        variants,
        sourceIds,
        classIds,
        subject: ctx.data.subject.code,
        grade: ctx.data.subject.grade,
        synthetic,
      };
      // Validate locally for understandable errors; the prototype adapter validates again.
      createTestPlan(
        config,
        variants,
        classes.filter((c) => classIds.includes(c.id)),
        [],
        {
          id: "validate",
          owner: ctx.user.id,
          subject: payload.subject,
          grade: payload.grade,
        },
      );
      const saved = await api<TestPlan>("/test-plans", "POST", payload);
      created(saved);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (reuseSource && !decks.some((d) => d.id === sourceId && d.reviewed))
    return (
      <div className="test-workspace">
        <Empty title="Đề này chưa sẵn sàng mở phiên">
          Mở lại danh sách đề đã duyệt để chọn phiên bản hiện hành.
        </Empty>
        <div className="toolbar practice-confirm-actions">
          <button className="button secondary" onClick={close}>
            Quay lại
          </button>
        </div>
      </div>
    );
  return (
    <div ref={top} className="test-workspace test-builder">
      <header className="test-builder-heading">
        <button
          className="button secondary"
          aria-label="Danh sách bài kiểm tra"
          title="Danh sách bài kiểm tra"
          disabled={busy}
          onClick={() => setConfirmLeave(true)}
        >
          <ArrowLeft size={20} />
        </button>
        <h1>{reuseSource ? "Tạo phiên kiểm tra" : "Tạo bài kiểm tra"}</h1>
      </header>
      <ol className="test-steps" aria-label="Các bước tạo bài kiểm tra">
        {["Chuẩn bị đề", "Duyệt mã đề", "Chọn lớp", "Xác nhận"]
          .slice(firstStep)
          .map((label, index) => {
            const i = index + firstStep;
            return (
              <li
                key={label}
                data-state={
                  i < step ? "complete" : i === step ? "current" : "upcoming"
                }
                aria-current={i === step ? "step" : undefined}
              >
                <span>{i < step ? <Check size={16} /> : index + 1}</span>
                {label}
              </li>
            );
          })}
      </ol>
      {error && (
        <p className="test-error" role="alert">
          {error}
        </p>
      )}
      {step === 0 && (
        <>
          <section className="panel test-section">
            <h2>Thông tin bài kiểm tra</h2>
            <div className="form-grid">
              <label>
                Tên bài kiểm tra
                <input
                  maxLength={200}
                  value={config.title}
                  onChange={(e) =>
                    setConfig({ ...config, title: e.target.value })
                  }
                />
              </label>
              <label>
                Thời lượng (phút)
                <NumberInput
                  min={1}
                  max={180}
                  value={config.duration}
                  onChange={(e) =>
                    setConfig({ ...config, duration: Number(e.target.value) })
                  }
                />
              </label>
            </div>
          </section>
          <section className="panel test-section">
            <h2>Cách chuẩn bị đề</h2>
            <div className="test-mode-grid">
              {(
                (ctx.prototype && !ctx.data.demo
                  ? ["COMMON", "RANDOM", "MANUAL"]
                  : ["COMMON"]) as TestMode[]
              ).map((mode) => (
                <button
                  className="test-mode"
                  aria-pressed={config.mode === mode}
                  key={mode}
                  onClick={() => changeMode(mode)}
                >
                  <span className="test-radio">
                    {config.mode === mode && <span />}
                  </span>
                  <strong>{modeNames[mode]}</strong>
                  <small>
                    {mode === "COMMON"
                      ? "Cả lớp dùng cùng nội dung đã soạn."
                      : mode === "RANDOM"
                        ? "Rút theo phân bổ, xem và duyệt trước khi dùng."
                        : "Chọn hoặc soạn bộ câu hỏi riêng cho từng mã."}
                  </small>
                </button>
              ))}
            </div>
            {config.mode !== "MANUAL" && (
              <label>
                Bộ câu hỏi đã duyệt
                <select
                  value={source}
                  onChange={(e) => {
                    setSource(e.target.value);
                    setMatrix({});
                    if (config.mode === "COMMON")
                      setConfig({
                        ...config,
                        questionCount: decks.find(
                          (d) => d.id === e.target.value,
                        )!.questions.length,
                      });
                  }}
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} · {d.questions.length} câu
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!decks.length && (
              <p>
                Chưa có bộ câu hỏi đã duyệt. Vào Soạn bộ câu hỏi để chuẩn bị nội
                dung.
              </p>
            )}
            {config.mode !== "COMMON" && (
              <div className="form-grid">
                <label>
                  Số câu mỗi mã đề
                  <NumberInput
                    min={1}
                    max={100}
                    value={config.questionCount}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        questionCount: Number(e.target.value),
                      })
                    }
                  />
                </label>
                {config.mode === "RANDOM" && (
                  <label>
                    Số mã đề
                    <NumberInput
                      min={2}
                      max={8}
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                    />
                  </label>
                )}
              </div>
            )}
            {config.mode === "RANDOM" && (
              <div className="test-matrix">
                <div className="test-card-top">
                  <h3>Phân bổ kiến thức và mức độ</h3>
                  <strong>
                    {groups.reduce((n, g) => n + g.count, 0)}/
                    {config.questionCount} câu
                  </strong>
                </div>
                <p>
                  Các mã dùng chung phân bổ. Hệ thống không tự bù câu ngoài nhóm
                  đã chọn.
                </p>
                {groups.map((g) => {
                  const key = `${g.unitId}|${g.difficulty}`;
                  const available = deck!.questions.filter(
                    (q: Row) =>
                      q.unitId === g.unitId && q.difficulty === g.difficulty,
                  ).length;
                  return (
                    <label className="test-matrix-row" key={key}>
                      <span>
                        <strong>
                          {ctx.data.units.find((u: Row) => u.id === g.unitId)
                            ?.title || g.unitId}
                        </strong>
                        <small>
                          {difficultyNames[g.difficulty]} · Có {available} câu
                        </small>
                      </span>
                      <NumberInput
                        aria-label={`${g.unitId} ${g.difficulty}`}
                        min={0}
                        max={available}
                        value={g.count}
                        onChange={(e) =>
                          setMatrix({
                            ...matrix,
                            [key]: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  );
                })}
                <button
                  className="button secondary"
                  onClick={() => {
                    const count = Math.floor(
                      config.questionCount / Math.max(1, groups.length),
                    );
                    setMatrix(
                      Object.fromEntries(
                        groups.map((g, i) => [
                          `${g.unitId}|${g.difficulty}`,
                          count +
                            (i < config.questionCount % groups.length ? 1 : 0),
                        ]),
                      ),
                    );
                  }}
                >
                  Chia đều để bắt đầu
                </button>
              </div>
            )}
            {config.mode === "MANUAL" && (
              <div className="test-manual">
                {manual.map((m, i) => (
                  <div className="test-manual-row" key={i}>
                    <label>
                      Mã đề
                      <input
                        maxLength={12}
                        value={m.code}
                        onChange={(e) =>
                          setManual(
                            manual.map((x, j) =>
                              j === i ? { ...x, code: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </label>
                    <label>
                      Nội dung đã soạn
                      <select
                        value={m.source}
                        onChange={(e) =>
                          setManual(
                            manual.map((x, j) =>
                              j === i
                                ? {
                                    ...x,
                                    source: e.target.value,
                                    questions: structuredClone(
                                      decks.find(
                                        (d) => d.id === e.target.value,
                                      )!.questions,
                                    ),
                                  }
                                : x,
                            ),
                          )
                        }
                      >
                        {decks.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="button secondary"
                      onClick={() => setPicking(i)}
                    >
                      Chọn câu · {m.questions.length}
                    </button>
                    <button
                      className="icon-button"
                      aria-label={`Xóa mã ${m.code}`}
                      disabled={manual.length <= 2}
                      onClick={() =>
                        setManual(manual.filter((_, j) => j !== i))
                      }
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}
                <button
                  className="button secondary"
                  disabled={manual.length >= 8 || !deck}
                  onClick={() =>
                    setManual([
                      ...manual,
                      {
                        code: String(101 + manual.length),
                        source,
                        questions: structuredClone(deck?.questions || []),
                      },
                    ])
                  }
                >
                  <Plus size={16} /> Thêm mã đề
                </button>
                <p>
                  Mỗi mã chọn từ một bộ câu hỏi đã duyệt. Có thể chọn lại các
                  câu cho từng mã; sửa nội dung tại mục Soạn bộ câu hỏi.
                </p>
              </div>
            )}
          </section>
          <section className="panel test-section">
            <h2>Thứ tự trình bày</h2>
            <label className="confirmation-label">
              <input
                type="checkbox"
                checked={config.shuffleQuestions}
                onChange={(e) =>
                  setConfig({ ...config, shuffleQuestions: e.target.checked })
                }
              />{" "}
              Đảo thứ tự câu trong mỗi bài làm
            </label>
            <label className="confirmation-label">
              <input
                type="checkbox"
                checked={config.shuffleChoices}
                onChange={(e) =>
                  setConfig({ ...config, shuffleChoices: e.target.checked })
                }
              />{" "}
              Đảo phương án ở câu đã được đánh dấu cho phép
            </label>
            <p>
              Đảo thứ tự giữ nguyên nội dung đề. Câu chưa xác nhận an toàn để
              đảo sẽ giữ nguyên phương án.
            </p>
          </section>
        </>
      )}
      {step === 1 && (
        <section
          className="panel test-section test-review-section"
          aria-label="Duyệt mã đề"
        >
          <div className="test-review-summary">
            <strong>{variants.length} mã đề</strong>
            <span>
              {config.questionCount} câu/mã · {config.duration} phút · Thang 10
            </span>
          </div>
          <VariantReview
            variants={variants}
            seen={(code) =>
              setSeen((prev) => (prev.includes(code) ? prev : [...prev, code]))
            }
          />
          <label className="confirmation-label">
            <input
              type="checkbox"
              checked={reviewed}
              disabled={seen.length < variants.length}
              onChange={(e) => setReviewed(e.target.checked)}
            />{" "}
            Tôi đã xem nội dung các mã, đáp án và phân bổ kiến thức.
          </label>
          {seen.length < variants.length && (
            <small>
              Mở từng mã để có thể xác nhận duyệt ({seen.length}/
              {variants.length}).
            </small>
          )}
        </section>
      )}
      {step === 2 && (
        <section className="panel test-section">
          {reuseSource && (
            <div className="test-reused-source">
              <ShieldCheck size={24} />
              <div>
                <small>Đề đã duyệt · {config.questionCount} câu</small>
                <strong>{defaultSource.title}</strong>
              </div>
            </div>
          )}
          {reuseSource && (
            <div className="form-grid">
              <label>
                Thời lượng (phút)
                <NumberInput
                  min={1}
                  max={180}
                  value={config.duration}
                  onChange={(e) =>
                    setConfig({ ...config, duration: Number(e.target.value) })
                  }
                />
              </label>
              <label className="confirmation-label">
                <input
                  type="checkbox"
                  checked={config.shuffleQuestions}
                  onChange={(e) =>
                    setConfig({ ...config, shuffleQuestions: e.target.checked })
                  }
                />
                Đảo thứ tự câu
              </label>
              <label className="confirmation-label">
                <input
                  type="checkbox"
                  checked={config.shuffleChoices}
                  onChange={(e) =>
                    setConfig({ ...config, shuffleChoices: e.target.checked })
                  }
                />
                Đảo phương án được cho phép
              </label>
            </div>
          )}
          <h2>Chọn lớp và cách phân mã</h2>
          <p>Mỗi lớp có phòng chờ, thời điểm bắt đầu và kết quả riêng.</p>
          <div className="test-class-options">
            {classes.map((c) => (
              <label className="test-class-option" key={c.id}>
                <input
                  type="checkbox"
                  checked={classIds.includes(c.id)}
                  onChange={(e) =>
                    setClassIds(
                      e.target.checked
                        ? [...classIds, c.id]
                        : classIds.filter((id) => id !== c.id),
                    )
                  }
                />
                <span>
                  <strong>{c.name}</strong>
                  <small>{c.year_name}</small>
                </span>
              </label>
            ))}
          </div>
          {!classes.length && (
            <p>Không có lớp được phân công phù hợp với môn/khối hiện tại.</p>
          )}
          {ctx.prototype && !ctx.data.demo && (
            <label>
              Phân mã đề
              <select
                value={config.allocation}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    allocation: e.target.value as TestConfig["allocation"],
                  })
                }
              >
                <option value="BALANCED">
                  Ngẫu nhiên cân bằng trong từng lớp
                </option>
                <option value="MANUAL">
                  Giáo viên gán từng học sinh trong phòng chờ
                </option>
              </select>
            </label>
          )}
          {ctx.prototype && !ctx.data.demo && (
            <div className="test-demo-note">
              <Users size={19} />
              <label className="confirmation-label">
                <input
                  type="checkbox"
                  checked={synthetic}
                  onChange={(e) => setSynthetic(e.target.checked)}
                />{" "}
                Dùng danh sách mẫu 40 học sinh mỗi lớp
              </label>
            </div>
          )}
        </section>
      )}
      {step === 3 && (
        <section className="panel test-section test-final">
          <span className="subject-symbol">
            <ShieldCheck size={28} />
          </span>
          <h2>{config.title}</h2>
          <div className="test-summary-grid">
            <div>
              <small>Đề kiểm tra</small>
              <strong>{modeNames[config.mode]}</strong>
            </div>
            <div>
              <small>Thời lượng / Số câu</small>
              <strong>
                {config.duration} phút · {config.questionCount} câu
              </strong>
            </div>
            <div>
              <small>Mã đề đã duyệt</small>
              <strong>{variants.map((v) => v.code).join(", ")}</strong>
            </div>
            <div>
              <small>Lớp tham gia</small>
              <strong>
                {classes
                  .filter((c) => classIds.includes(c.id))
                  .map((c) => c.name)
                  .join(", ")}
              </strong>
            </div>
            <div>
              <small>Phân mã</small>
              <strong>
                {config.allocation === "BALANCED"
                  ? "Ngẫu nhiên cân bằng"
                  : "Giáo viên gán trong phòng chờ"}
              </strong>
            </div>
            <div>
              <small>Thứ tự câu / phương án</small>
              <strong>
                {config.shuffleQuestions ? "Đảo câu" : "Giữ thứ tự câu"} ·{" "}
                {config.shuffleChoices
                  ? "Đảo phương án cho phép"
                  : "Giữ phương án"}
              </strong>
            </div>
          </div>
          <p>
            Nội dung được lưu riêng cho bài kiểm tra này. Sửa bộ câu hỏi gốc
            không thay đổi các mã đã duyệt.
          </p>
          <p>
            Vào trễ cần giáo viên duyệt · Đồng hồ chung của lớp · Giáo viên công
            bố kết quả.
          </p>
          {ctx.prototype && !ctx.data.demo && (
            <Badge tone="blue">
              {synthetic
                ? "40 học sinh tổng hợp mỗi lớp"
                : "Danh sách lớp trong bản xem thiết kế"}{" "}
              · Chưa ghi điểm thật
            </Badge>
          )}
        </section>
      )}
      <div className="test-builder-actions">
        <button
          className="button secondary"
          disabled={busy || step === firstStep}
          onClick={() => {
            setError("");
            setStep(step - 1);
          }}
        >
          Quay lại
        </button>
        <button
          className="button primary"
          disabled={
            busy ||
            (step === 1 && !reviewed) ||
            (step === 2 && !classIds.length) ||
            (step === 0 &&
              (!decks.length ||
                (config.mode === "RANDOM" &&
                  groups.reduce((n, g) => n + g.count, 0) !==
                    config.questionCount)))
          }
          onClick={() => {
            setError("");
            if (step === 0) prepare();
            else if (step === 3) save();
            else setStep(step + 1);
          }}
        >
          {busy
            ? "Đang tạo…"
            : step === 0
              ? config.mode === "RANDOM"
                ? "Sinh và xem mã đề"
                : "Xem mã đề"
              : step === 3
                ? "Tạo phiên kiểm tra"
                : "Tiếp tục"}
          <ArrowRight size={16} />
        </button>
      </div>
      {picking !== null && (
        <Modal
          title={`Chọn lại câu cho mã ${manual[picking].code}`}
          close={() => setPicking(null)}
        >
          <p>
            Chọn đủ {config.questionCount} câu. Danh sách mới thay toàn bộ câu
            của mã này.
          </p>
          <QuestionBrowser
            key={picking}
            items={(
              decks.find((d) => d.id === manual[picking].source)?.questions ||
              []
            ).map((q: Row) => ({
              ...q,
              status: "READY",
              lesson_title:
                q.lesson_title ||
                ctx.data.units.find((u: Row) => u.id === q.unitId)?.title ||
                q.unitId,
            }))}
            add={(questions) => {
              setManual(
                manual.map((m, i) =>
                  i === picking
                    ? {
                        ...m,
                        questions: questions.map((q) =>
                          structuredClone(
                            decks
                              .find((d) => d.id === m.source)!
                              .questions.find(
                                (original: Row) => original.id === q.id,
                              ),
                          ),
                        ),
                      }
                    : m,
                ),
              );
              setPicking(null);
            }}
          />
        </Modal>
      )}
      {confirmLeave && (
        <Modal
          title="Đóng bản chuẩn bị kiểm tra?"
          close={() => setConfirmLeave(false)}
        >
          <p>
            Các thông tin chưa tạo thành bài kiểm tra sẽ không được giữ lại.
          </p>
          <div className="toolbar practice-confirm-actions">
            <button className="button secondary" onClick={close}>
              Đóng bản chuẩn bị
            </button>
            <button
              className="button primary"
              onClick={() => setConfirmLeave(false)}
            >
              Tiếp tục chuẩn bị
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function VariantReview({
  variants,
  seen,
}: {
  variants: Variant[];
  seen?: (code: string) => void;
}) {
  const [code, setCode] = useState(variants[0]?.code || "");
  const [index, setIndex] = useState(0);
  const variant = variants.find((v) => v.code === code) || variants[0];
  useEffect(() => {
    if (variant) seen?.(variant.code);
  }, [variant?.code]);
  if (!variant) return null;
  return (
    <div className="test-variant-review">
      <div className="workspace-tabs">
        {variants.map((v) => (
          <button
            key={v.code}
            aria-pressed={v.code === variant.code}
            onClick={() => {
              setCode(v.code);
              setIndex(0);
            }}
          >
            Mã {v.code}
          </button>
        ))}
      </div>
      <nav className="test-review-navigation" aria-label="Chuyển câu để duyệt">
        <div
          className="test-review-question-grid"
          tabIndex={variant.questions.length > 60 ? 0 : undefined}
          aria-label="Lưới câu hỏi"
        >
          {variant.questions.map((q, i) => (
            <button
              key={q.id}
              aria-label={`Xem câu ${i + 1}`}
              aria-current={index === i ? "step" : undefined}
              onClick={() => setIndex(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className="test-review-controls">
          <strong aria-live="polite">
            Câu {index + 1}/{variant.questions.length}
          </strong>
          <QuestionStepControls
            index={index}
            total={variant.questions.length}
            onChange={setIndex}
          />
        </div>
      </nav>
      <QuestionDetail
        showExplanation={false}
        question={variant.questions[index] || variant.questions[0]}
      />
    </div>
  );
}

function RoomDashboard({
  plan,
  preview,
  room,
  busy,
  error,
  update,
  back,
}: {
  plan: TestPlan;
  preview: boolean;
  room: TestRoom;
  busy: boolean;
  error: string;
  update: (
    action: string,
    studentId?: string,
    value?: string,
    studentIds?: string[],
  ) => Promise<boolean>;
  back: () => void;
}) {
  const [selected, setSelected] = useState("");
  const [detail, setDetail] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [project, setProject] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [event, setEvent] = useState("TAB_BLUR");
  const [now, setNow] = useState(Date.now());
  const [confirm, setConfirm] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [collecting, setCollecting] = useState<string[] | null>(null);
  const [grading, setGrading] = useState(false);
  const [rulePending, setRulePending] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [room.id]);
  const [priorityIds, setPriorityIds] = useState<string[]>([]);
  useEffect(() => setPriorityIds([]), [room.id]);
  const [admission, setAdmission] = useState<{
    id: string;
    name: string;
    action: string;
  } | null>(null);
  const tick = useRef(0);
  const actionRef = useRef(update);
  actionRef.current = update;
  const roomRef = useRef(room);
  roomRef.current = room;
  const joined = room.participants.filter((p) => p.joined);
  const collectionIds = (collecting || []).filter((id) =>
    joined.some((p) => p.id === id && !p.submitted),
  );
  const submitted = room.participants.filter((p) => p.submitted);
  const attention = room.participants.filter(needsAttention);
  const student = room.participants.find((p) => p.id === detail);
  const candidate =
    room.participants.find((p) => p.id === selected) ||
    joined.find((p) => !p.submitted) ||
    room.participants[0];
  const expired =
    room.state === "IN_PROGRESS" && now >= (room.endAt || Infinity);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (expired && !busy && !error) void update("CLOSE");
  }, [expired, busy, error]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(async () => {
      const current = roomRef.current;
      if (current.state === "WAITING_ROOM") {
        const p = current.participants.find((p) => !p.joined);
        if (p) await actionRef.current("JOIN", p.id);
        else setPlaying(false);
      } else if (current.state === "IN_PROGRESS") {
        const n = tick.current++;
        const participants = current.participants.filter(
          (p) => p.joined && !p.submitted,
        );
        const first = participants[0],
          second = participants[1];
        if (n === 1 && first) await actionRef.current("TAB_BLUR", first.id);
        else if (n === 2 && second)
          await actionRef.current("DISCONNECTED", second.id);
        else if (n === 4 && first)
          await actionRef.current("FOCUS_RETURN", first.id);
        else if (n === 5 && second)
          await actionRef.current("RECONNECTED", second.id);
        else if (n === 6 && first)
          await actionRef.current("FULLSCREEN_EXIT", first.id);
        else if (n === 7 && first)
          await actionRef.current("FULLSCREEN_RETURN", first.id);
        else if (n === 9 && first) await actionRef.current("SUBMIT", first.id);
        else await actionRef.current("PROGRESS");
        if (n >= 11) {
          setPlaying(false);
          tick.current = 0;
        }
      } else setPlaying(false);
    }, 2200);
    return () => clearInterval(timer);
  }, [playing]);
  const visible = prioritizeParticipants(
    room.participants,
    project ? [] : priorityIds,
  )
    .filter(
      (p) =>
        p.name
          .toLocaleLowerCase("vi")
          .includes(query.toLocaleLowerCase("vi")) || p.code.includes(query),
    )
    .filter(
      (p) =>
        filter === "ALL" ||
        (filter === "ATTENTION"
          ? needsAttention(p)
          : filter === "SUBMITTED"
            ? p.submitted
            : !p.joined),
    );
  const remaining = room.endAt
    ? Math.ceil((room.endAt - now) / 1000)
    : plan.duration * 60;
  if (grading)
    return <EssayGrading sessionId={room.id} close={() => setGrading(false)} />;
  return (
    <div
      ref={top}
      className={`test-workspace test-dashboard ${project ? "test-projection" : ""}`}
    >
      <div className="test-room-nav">
        <button className="text-button" onClick={back}>
          <ArrowLeft size={17} /> Kiểm tra
        </button>
        {!project && (
          <div className="test-session-actions">
            {room.state === "CREATED" && (
              <button
                className="button primary"
                disabled={busy}
                onClick={() => update("OPEN")}
              >
                Mở phòng chờ
                <ArrowRight size={17} />
              </button>
            )}
            {room.state === "WAITING_ROOM" && (
              <button
                className="button primary"
                disabled={busy || !joined.length || rulePending}
                onClick={() => setConfirm("START")}
              >
                <Play size={17} /> Bắt đầu kiểm tra
              </button>
            )}
            {["CREATED", "WAITING_ROOM"].includes(room.state) && (
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => setConfirm("CANCEL")}
              >
                Hủy phiên lớp
              </button>
            )}
          </div>
        )}
        <button
          className="button secondary"
          aria-pressed={project}
          onClick={() => {
            setProject(!project);
            setDetail("");
            setFilter("ALL");
            setQuery("");
          }}
        >
          <Monitor size={17} />
          {project ? "Về giám sát riêng" : "Chế độ trình chiếu"}
        </button>
      </div>
      <header className="test-room-heading">
        <div>
          <p className="eyebrow">
            {project ? "EDUPATH · CÙNG LỚP SẴN SÀNG" : "GIÁM SÁT LỚP"}
          </p>
          <h1>{plan.title}</h1>
          <p>
            Lớp {room.name} · {plan.questionCount} câu · {plan.duration} phút{" "}
            <Badge tone={room.state === "IN_PROGRESS" ? "amber" : "blue"}>
              {roomNames[room.state]}
            </Badge>
            {!!room.autoCollectAfter && (
              <Badge tone="amber">
                Tự thu sau {room.autoCollectAfter} lần rời màn hình
              </Badge>
            )}
          </p>
        </div>
        {["WAITING_ROOM", "IN_PROGRESS"].includes(room.state) && (
          <div className="test-join">
            <small>Mã tham gia</small>
            <strong>{room.joinCode}</strong>
            <span>Đăng nhập tài khoản học sinh để vào phòng</span>
          </div>
        )}
        {room.state === "IN_PROGRESS" && (
          <div
            className="test-timing-actions"
            aria-label="Thời gian và thu bài"
          >
            <div className="test-clock">
              <Clock3 size={20} />
              <strong>{clock(remaining)}</strong>
              <small>Thời gian còn lại</small>
            </div>
            {!project && (
              <button
                className="button secondary"
                disabled={busy || expired || !joined.some((p) => !p.submitted)}
                onClick={() => setCollecting([])}
              >
                <ClipboardCheck size={17} /> Thu bài được chọn
              </button>
            )}
            {!project && (
              <button
                className="button danger"
                disabled={busy}
                onClick={() => setConfirm("CLOSE")}
              >
                Kết thúc và thu bài
              </button>
            )}
          </div>
        )}
      </header>
      {!project && (
        <SessionCollectionSettings
          room={room}
          busy={busy}
          onPendingChange={setRulePending}
          save={(limit) => update("SET_COLLECTION_RULE", "", String(limit))}
        />
      )}

      {error && !project && (
        <p role="alert" className="test-error">
          {error}
        </p>
      )}
      {!project &&
        room.state === "IN_PROGRESS" &&
        !!room.lateRequests?.length && (
          <section
            className="panel test-late-requests"
            aria-label="Yêu cầu vào trễ"
          >
            <h2>Yêu cầu vào trễ · {room.lateRequests.length}</h2>
            <p>Học sinh được duyệt sẽ làm theo thời gian còn lại của lớp.</p>
            {room.lateRequests.map((request) => (
              <div className="late-request-row" key={request.student_id}>
                <div>
                  <strong>{request.name}</strong>
                  <span>
                    {request.username} ·{" "}
                    {new Date(request.requested_at).toLocaleTimeString(
                      "vi-VN",
                      { hour: "2-digit", minute: "2-digit" },
                    )}
                  </span>
                </div>
                <div className="toolbar">
                  <button
                    className="button secondary"
                    disabled={busy || expired}
                    onClick={() =>
                      setAdmission({
                        id: request.student_id,
                        name: request.name,
                        action: "REJECT_LATE",
                      })
                    }
                  >
                    Từ chối
                  </button>
                  <button
                    className="button primary"
                    disabled={busy || expired}
                    onClick={() =>
                      setAdmission({
                        id: request.student_id,
                        name: request.name,
                        action: "APPROVE_LATE",
                      })
                    }
                  >
                    Duyệt vào làm
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}
      {admission && (
        <Modal
          title={
            admission.action === "APPROVE_LATE"
              ? "Duyệt học sinh vào trễ?"
              : "Từ chối yêu cầu vào trễ?"
          }
          busy={busy}
          close={() => setAdmission(null)}
        >
          <p>
            {admission.name}
            {admission.action === "APPROVE_LATE"
              ? ` được vào làm với ${clock(remaining)} còn lại. Giờ kết thúc không thay đổi.`
              : " sẽ chưa được vào làm bài trong phiên này."}
          </p>
          {(error || expired) && (
            <p className="test-error" role="alert">
              {expired
                ? "Đã hết thời gian làm bài. Không thể duyệt yêu cầu này."
                : error}
            </p>
          )}
          <div className="toolbar practice-confirm-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setAdmission(null)}
            >
              Quay lại
            </button>
            <button
              className="button primary"
              disabled={busy || expired}
              onClick={async () => {
                if (await update(admission.action, admission.id))
                  setAdmission(null);
              }}
            >
              Xác nhận
            </button>
          </div>
        </Modal>
      )}
      <div className="test-stats">
        <div>
          <Users size={19} />
          <strong>
            {joined.length}/{room.participants.length}
          </strong>
          <span>Đã vào phòng</span>
        </div>
        <div>
          <FileText size={19} />
          <strong>{submitted.length}</strong>
          <span>Đã nộp bài</span>
        </div>
        {!project && (
          <div>
            <TriangleAlert size={19} />
            <strong>{attention.length}</strong>
            <span>Đang cần chú ý</span>
          </div>
        )}
        <div>
          <ClipboardCheck size={19} />
          <strong>{plan.variants.length}</strong>
          <span>Mã đề</span>
        </div>
      </div>

      {!project &&
        preview &&
        ["WAITING_ROOM", "IN_PROGRESS"].includes(room.state) && (
          <details className="test-demo-controls">
            <summary>
              <Play size={16} /> Công cụ mô phỏng trạng thái{" "}
              {playing && "· Đang chạy"}
            </summary>
            <div className="test-demo-actions">
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => setPlaying(!playing)}
              >
                {playing ? <Pause size={16} /> : <Play size={16} />}
                {playing ? "Tạm dừng kịch bản" : "Chạy kịch bản"}
              </button>
              {room.state === "WAITING_ROOM" ? (
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() => update("JOIN_ALL")}
                >
                  Cho cả lớp vào phòng
                </button>
              ) : (
                <button
                  className="button secondary"
                  disabled={busy || expired}
                  onClick={() => update("PROGRESS")}
                >
                  Tăng tiến độ đã lưu
                </button>
              )}
            </div>
            <div className="test-demo-fields">
              <label>
                Học sinh
                <select
                  value={candidate?.id || ""}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {room.participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.submitted
                        ? " · Đã nộp"
                        : !p.joined
                          ? " · Chưa vào"
                          : ""}
                    </option>
                  ))}
                </select>
              </label>
              {room.state === "WAITING_ROOM" ? (
                <button
                  className="button secondary"
                  disabled={busy || !candidate || candidate.joined}
                  onClick={() => update("JOIN", candidate?.id)}
                >
                  Vào phòng
                </button>
              ) : (
                <>
                  <label>
                    Sự kiện
                    <select
                      value={event}
                      onChange={(e) => setEvent(e.target.value)}
                    >
                      {Object.entries(eventNames).map(([key, name]) => (
                        <option key={key} value={key}>
                          {name}
                        </option>
                      ))}
                      <option value="SUBMIT">Nộp bài</option>
                    </select>
                  </label>
                  <button
                    className="button secondary"
                    disabled={
                      busy ||
                      expired ||
                      !candidate?.joined ||
                      candidate.submitted
                    }
                    onClick={() => update(event, candidate?.id)}
                  >
                    Mô phỏng
                  </button>
                </>
              )}
            </div>
            <small>
              Kịch bản đang làm bài: tăng tiến độ → rời màn hình → mất mạng →
              quay lại → thoát toàn màn hình → nộp bài. Có thể tạm dừng và thử
              từng sự kiện.
            </small>
          </details>
        )}
      {!project &&
        room.state === "WAITING_ROOM" &&
        plan.allocation === "MANUAL" && (
          <div className="test-assignment-toolbar">
            <button
              className="button secondary"
              onClick={() => setAssigning(true)}
              disabled={busy}
            >
              <Users size={17} /> Gán mã đề
            </button>
            <span>
              {room.participants.filter((p) => p.variant).length}/
              {room.participants.length} học sinh đã có mã ·{" "}
              {joined.filter((p) => !p.variant).length} đã vào chưa có mã
            </span>
          </div>
        )}
      {!project &&
        (room.state === "GRADING" || room.state === "COMPLETED") &&
        plan.variants.some((v) =>
          v.questions.some((q) => q.kind === "ESSAY"),
        ) && (
          <section className="panel test-section">
            <div className="test-card-top">
              <div>
                <h2>Chấm tự luận</h2>
                <p>
                  {room.participants.reduce(
                    (n, p) => n + Number(p.pendingCount || 0),
                    0,
                  )}{" "}
                  câu còn chờ giáo viên chấm.
                </p>
              </div>
              <button
                className="button primary"
                onClick={() => setGrading(true)}
              >
                {room.released ? "Xem bài đã chấm" : "Mở bàn chấm"}
              </button>
            </div>
          </section>
        )}
      {room.state === "GRADING" && !project && (
        <TestReport plan={plan} onlyRoom={room} />
      )}
      {room.state !== "COMPLETED" && room.state !== "GRADING" && (
        <>
          {!project && (
            <div className="test-toolbar">
              <label className="search-control">
                <Search size={18} />
                <input
                  aria-label="Tìm học sinh trong phòng"
                  placeholder="Tìm tên, mã học sinh…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label className="test-filter">
                <span>Hiển thị</span>
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="ALL">Tất cả học sinh</option>
                  <option value="ATTENTION">Đang cần chú ý</option>
                  <option value="SUBMITTED">Đã nộp bài</option>
                  <option value="NOT_JOINED">Chưa vào phòng</option>
                </select>
              </label>
              {room.state === "IN_PROGRESS" && (
                <div className="test-priority-actions">
                  <button
                    className="button secondary"
                    disabled={!attention.length}
                    onClick={() => setPriorityIds(attention.map((p) => p.id))}
                  >
                    <TriangleAlert size={17} />{" "}
                    {priorityIds.length
                      ? "Cập nhật ưu tiên"
                      : "Ưu tiên cần chú ý"}{" "}
                    ({attention.length})
                  </button>
                  {!!priorityIds.length && (
                    <button
                      className="text-button"
                      onClick={() => setPriorityIds([])}
                    >
                      Bỏ ghim ({priorityIds.length})
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          <div className="test-student-grid">
            {visible.map((p) => {
              const alert = !project && needsAttention(p);
              const last = p.events.at(-1);
              const recorded = p.events.filter((e) =>
                ["TAB_BLUR", "FULLSCREEN_EXIT", "DISCONNECTED"].includes(
                  e.type,
                ),
              ).length;
              const recent =
                !project &&
                !!last &&
                now - last.at < 5000 &&
                ["TAB_BLUR", "FULLSCREEN_EXIT", "DISCONNECTED"].includes(
                  last.type,
                );
              return (
                <button
                  key={p.id}
                  className={`test-student-card ${alert ? "has-alert" : ""} ${p.submitted ? "is-submitted" : ""} ${!p.joined ? "not-joined" : ""} ${recent ? "event-new" : ""}`}
                  disabled={project}
                  onClick={() => setDetail(p.id)}
                >
                  <div className="test-student-identity">
                    <Avatar student={p} />
                    <span>
                      <strong>{p.name}</strong>
                      {!project && (
                        <small>
                          {p.code}
                          {p.variant ? ` · Mã ${p.variant}` : ""}
                        </small>
                      )}
                    </span>
                  </div>
                  <span className="test-student-state">
                    {room.state === "CANCELLED" ? (
                      "Phiên đã hủy"
                    ) : p.submitted ? (
                      <>
                        <Check size={16} />
                        Đã nộp bài
                      </>
                    ) : !p.joined ? (
                      "Chưa vào phòng"
                    ) : room.state === "IN_PROGRESS" ? (
                      "Đang làm bài"
                    ) : (
                      "Đã vào · Đang chờ"
                    )}
                  </span>
                  {!project && p.joined && room.state === "IN_PROGRESS" && (
                    <>
                      <div className="test-progress">
                        <span
                          style={{
                            width: `${(participantAnswered(p) / plan.questionCount) * 100}%`,
                          }}
                        />
                      </div>
                      <small>
                        Đã lưu {participantAnswered(p)}/{plan.questionCount} câu
                      </small>
                    </>
                  )}
                  {!project && (
                    <span
                      key={last?.at || "initial"}
                      className={`test-student-signal ${alert ? "signal-warning" : ""} ${recorded ? "has-recorded-events" : ""}`}
                      aria-live={recent ? "polite" : "off"}
                    >
                      {alert ? (
                        <>
                          {p.connection === "OFFLINE" ? (
                            <WifiOff size={15} />
                          ) : (
                            <TriangleAlert size={15} />
                          )}
                          {attentionText(p)}
                        </>
                      ) : last && now - last.at < 8000 && !p.submitted ? (
                        <>
                          <Check size={15} />
                          {eventNames[last.type]}
                        </>
                      ) : recorded ? (
                        <>
                          <TriangleAlert size={16} />
                          {recorded} sự kiện đã ghi nhận
                        </>
                      ) : (
                        ""
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {!visible.length && (
            <Empty
              title={
                room.participants.length
                  ? "Không có học sinh phù hợp với bộ lọc"
                  : "Lớp chưa có học sinh trong danh sách"
              }
            />
          )}
        </>
      )}
      {room.state === "COMPLETED" &&
        (project ? (
          <section className="panel test-start">
            <Check size={36} />
            <h2>Đã kết thúc giờ kiểm tra</h2>
            <p>{submitted.length} bài đã được thu. Cảm ơn cả lớp!</p>
          </section>
        ) : (
          <>
            <TestReport plan={plan} onlyRoom={room} />
            <section className="panel test-section">
              <div className="test-card-top">
                <h2>Công bố kết quả lớp {room.name}</h2>
                <Badge tone={room.released ? "green" : "amber"}>
                  {room.released ? "Đã công bố" : "Chưa công bố"}
                </Badge>
              </div>
              <p>
                {plan.rooms.some((r) =>
                  ["CREATED", "WAITING_ROOM", "IN_PROGRESS"].includes(r.state),
                )
                  ? "Còn lớp chưa kết thúc. Công bố ở đây chỉ gồm điểm; đáp án tiếp tục được giữ kín."
                  : "Công bố điểm cho học sinh. Đáp án tiếp tục được giữ kín."}
              </p>
              <button
                className="button primary"
                disabled={busy || room.released}
                onClick={() => setConfirm("RELEASE")}
              >
                Công bố điểm lớp
              </button>
              <button
                className="button secondary"
                disabled={busy || room.reviewAllowed}
                onClick={() => setConfirm("ALLOW_REVIEW")}
              >
                {room.reviewAllowed
                  ? "Đã cho xem bài làm"
                  : "Cho học sinh xem bài làm và đáp án"}
              </button>
            </section>
          </>
        ))}
      {!project && plan.synthetic && room.state !== "CREATED" && (
        <button
          className="text-button"
          disabled={busy}
          onClick={() => setConfirm("RESET_DEMO")}
        >
          Đặt lại mô phỏng lớp này
        </button>
      )}
      {assigning && !project && room.state === "WAITING_ROOM" && (
        <AssignmentModal
          room={room}
          variants={plan.variants}
          busy={busy}
          error={error}
          close={() => setAssigning(false)}
          save={async (ids, code) => {
            if (await update("ASSIGN_MANY", "", code, ids)) setAssigning(false);
          }}
        />
      )}
      {student && !project && (
        <Modal title="Chi tiết học sinh" close={() => setDetail("")}>
          <div className="test-student-detail">
            <section
              className="test-student-summary"
              aria-label="Thông tin học sinh"
            >
              <div className="test-student-identity">
                <Avatar student={student} />
                <div>
                  <h3>{student.name}</h3>
                  <p>
                    {student.code} ·{" "}
                    {student.variant ? `Mã ${student.variant}` : "Chưa gán mã"}
                  </p>
                </div>
              </div>
              <div className="test-student-badges">
                <Badge
                  tone={
                    student.submitted
                      ? "green"
                      : needsAttention(student)
                        ? "amber"
                        : "blue"
                  }
                >
                  {student.submitted && <Check size={15} aria-hidden="true" />}
                  {student.submitted
                    ? "Đã nộp bài"
                    : !student.joined
                      ? "Chưa vào phòng"
                      : attentionText(student)}
                </Badge>
                <Badge tone="blue">
                  <ClipboardCheck size={15} aria-hidden="true" />
                  Đã lưu {participantAnswered(student)}/{plan.questionCount} câu
                </Badge>
              </div>
            </section>
            <section
              className="test-student-history"
              aria-label="Lịch sử sự kiện"
            >
              <h3>Lịch sử sự kiện</h3>
              <p>
                Sự kiện không tự xác định nguyên nhân hoặc kết luận vi phạm.
              </p>
              <ol className="test-event-list">
                {student.events.map((e, i) => (
                  <li
                    key={i}
                    className={
                      ["TAB_BLUR", "FULLSCREEN_EXIT", "DISCONNECTED"].includes(
                        e.type,
                      )
                        ? "event-attention"
                        : ""
                    }
                  >
                    <time>{time(e.at)}</time>
                    <span>
                      {["TAB_BLUR", "FULLSCREEN_EXIT", "DISCONNECTED"].includes(
                        e.type,
                      ) && <TriangleAlert size={14} aria-label="Cần xem xét" />}
                      {eventNames[e.type]}
                    </span>
                  </li>
                ))}
              </ol>
              {!student.events.length && <p>Chưa ghi nhận sự kiện.</p>}
            </section>
          </div>
        </Modal>
      )}
      {collecting !== null && !project && (
        <Modal
          title="Thu bài học sinh"
          close={() => setCollecting(null)}
          busy={busy}
        >
          <p>
            Chọn học sinh cần thu bài. Hệ thống chấm các đáp án đã lưu; các em
            được chọn sẽ kết thúc lượt làm.
          </p>
          <div
            className="test-collection-list"
            role="group"
            aria-label="Học sinh cần thu bài"
          >
            {joined
              .filter((p) => !p.submitted)
              .map((p) => (
                <label
                  key={p.id}
                  className={collecting.includes(p.id) ? "is-selected" : ""}
                >
                  <input
                    type="checkbox"
                    checked={collecting.includes(p.id)}
                    disabled={busy}
                    onChange={(e) =>
                      setCollecting(
                        e.target.checked
                          ? [...collecting, p.id]
                          : collecting.filter((id) => id !== p.id),
                      )
                    }
                  />
                  <span>
                    <strong>{p.name}</strong>
                    <small>
                      {p.code} · Đã lưu {participantAnswered(p)}/
                      {plan.questionCount} câu
                    </small>
                  </span>
                </label>
              ))}
            {!joined.some((p) => !p.submitted) && (
              <p>Tất cả học sinh đã nộp bài.</p>
            )}
          </div>
          {error && (
            <p className="test-error" role="alert">
              {error}
            </p>
          )}
          <div className="toolbar practice-confirm-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setCollecting(null)}
            >
              Quay lại
            </button>
            <button
              className="button primary"
              disabled={
                busy ||
                expired ||
                room.state !== "IN_PROGRESS" ||
                !collectionIds.length
              }
              onClick={async () => {
                if (await update("COLLECT", "", "", collectionIds))
                  setCollecting(null);
              }}
            >
              <ClipboardCheck size={17} />{" "}
              {collectionIds.length
                ? `Thu ${collectionIds.length} bài`
                : "Thu bài"}
            </button>
          </div>
        </Modal>
      )}
      {confirm && !project && (
        <Modal
          title={
            confirm === "RESET_DEMO"
              ? "Đặt lại mô phỏng lớp này?"
              : confirm === "START"
                ? "Bắt đầu kiểm tra?"
                : confirm === "CLOSE"
                  ? "Kết thúc và thu bài?"
                  : confirm === "CANCEL"
                    ? "Hủy phiên lớp?"
                    : confirm === "ALLOW_REVIEW"
                      ? "Cho học sinh xem bài làm và đáp án?"
                      : "Công bố điểm lớp?"
          }
          close={() => setConfirm("")}
          busy={busy}
        >
          <p>
            {confirm === "RESET_DEMO"
              ? "Xóa tiến độ, mã đã phân và lịch sử mô phỏng của riêng lớp này để thử lại. Nội dung mã đề và các lớp khác được giữ nguyên."
              : confirm === "START"
                ? `${joined.length}/${room.participants.length} học sinh đã vào. Đồng hồ ${plan.duration} phút bắt đầu cùng lúc; học sinh vào trễ cần được duyệt và dùng thời gian còn lại. Mã đề được giữ nguyên khi kết nối lại.`
                : confirm === "CLOSE"
                  ? `Còn ${joined.length - submitted.length} học sinh đã vào nhưng chưa nộp. Thu toàn bộ bài làm đã lưu. Chưa công bố kết quả.`
                  : confirm === "CANCEL"
                    ? "Phiên lớp này sẽ đóng. Các lớp khác trong bài kiểm tra tiếp tục giữ trạng thái hiện tại."
                    : confirm === "ALLOW_REVIEW"
                      ? "Học sinh đã nộp được xem kết quả từng câu, lựa chọn đã nộp và đáp án đúng. Quyền này áp dụng cho cả lớp trong phiên này."
                      : "Công bố điểm chính thức cho lớp. Học sinh đã xem được tổng quan phần tự chấm sau nộp; quyền xem đáp án do giáo viên mở riêng."}
          </p>
          {error && (
            <p className="test-error" role="alert">
              {error}
            </p>
          )}
          <div className="toolbar practice-confirm-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setConfirm("")}
            >
              Quay lại
            </button>
            <button
              className={`button ${confirm === "CLOSE" || confirm === "CANCEL" ? "danger" : "primary"}`}
              disabled={busy}
              onClick={async () => {
                setPlaying(false);
                tick.current = 0;
                await update(confirm);
                setConfirm("");
              }}
            >
              Xác nhận
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function AssignmentModal({
  room,
  variants,
  busy,
  error,
  close,
  save,
}: {
  room: TestRoom;
  variants: Variant[];
  busy: boolean;
  error: string;
  close: () => void;
  save: (ids: string[], code: string) => Promise<void>;
}) {
  const [code, setCode] = useState(variants[0]?.code || "");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const visible = room.participants.filter(
    (p) =>
      (!onlyUnassigned || !p.variant) &&
      `${p.name} ${p.code}`
        .toLocaleLowerCase("vi")
        .includes(search.toLocaleLowerCase("vi")),
  );
  const allChecked =
    visible.length > 0 && visible.every((p) => selected.includes(p.id));
  return (
    <Modal title="Gán mã đề" close={close} busy={busy}>
      <div className="test-assignment-modal">
        <div
          className="test-code-options"
          role="group"
          aria-label="Mã đề cần gán"
        >
          {variants.map((v) => (
            <button
              className="button secondary"
              key={v.code}
              aria-pressed={code === v.code}
              disabled={busy}
              onClick={() => setCode(v.code)}
            >
              Mã {v.code}
            </button>
          ))}
        </div>
        <label className="search-control">
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm học sinh để gán mã"
            placeholder="Tìm tên, mã học sinh…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="test-assignment-filters">
          <label className="confirmation-label">
            <input
              type="checkbox"
              checked={onlyUnassigned}
              onChange={(e) => setOnlyUnassigned(e.target.checked)}
            />
            Chưa có mã
          </label>
          <span>{selected.length} đã chọn</span>
        </div>
        <label className="confirmation-label test-assignment-all">
          <input
            type="checkbox"
            checked={allChecked}
            disabled={busy || !visible.length}
            onChange={(e) =>
              setSelected(
                e.target.checked
                  ? [...new Set([...selected, ...visible.map((p) => p.id)])]
                  : selected.filter((id) => !visible.some((p) => p.id === id)),
              )
            }
          />
          Chọn tất cả kết quả đang lọc ({visible.length})
        </label>
        <div className="test-assignment-roster">
          {visible.map((p) => (
            <label className="test-assignment-row" key={p.id}>
              <input
                type="checkbox"
                aria-label={`Chọn ${p.name} ${p.code}`}
                checked={selected.includes(p.id)}
                disabled={busy}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, p.id]
                      : selected.filter((id) => id !== p.id),
                  )
                }
              />
              <span>
                <strong>{p.name}</strong>
                <small>
                  {p.code} · {p.joined ? "Đã vào phòng" : "Chưa vào phòng"}
                </small>
              </span>
              <Badge tone={p.variant ? "blue" : "amber"}>
                {p.variant ? `Mã ${p.variant}` : "Chưa gán"}
              </Badge>
            </label>
          ))}
          {!visible.length && <p>Không có học sinh phù hợp.</p>}
        </div>
        <small>
          Gán mã {code} cho {selected.length} học sinh đã chọn, thay thế mã cũ
          nếu có. Lựa chọn được giữ khi đổi bộ lọc.
        </small>
        {error && (
          <p className="test-error" role="alert">
            {error}
          </p>
        )}
        <div className="test-assignment-actions">
          <button className="button secondary" disabled={busy} onClick={close}>
            Hủy
          </button>
          <button
            className="button primary"
            disabled={busy || !selected.length}
            onClick={() => save(selected, code)}
          >
            {busy
              ? "Đang gán…"
              : `Gán mã ${code} · ${selected.length} học sinh`}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function TestReport({
  plan,
  onlyRoom,
}: {
  plan: TestPlan;
  onlyRoom?: TestRoom;
}) {
  const rooms = onlyRoom ? [onlyRoom] : plan.rooms;
  const completed = rooms.filter(
    (r) => r.state === "COMPLETED" || r.state === "GRADING",
  );
  const participants = completed.flatMap((r) =>
    r.participants.filter((p) => p.submitted),
  );
  const scored = participants.filter((p) => participantScore(p) !== null);
  const average = scored.length
    ? scored.reduce((n, p) => n + (participantScore(p) ?? 0), 0) / scored.length
    : null;
  const [detail, setDetail] = useState<Participant | null>(null);
  const stats = new Map<
    string,
    { title: string; received: number; correct: number; pending: number }
  >();
  participants.forEach((p) =>
    p.questions.forEach((q) => {
      const key = `${q.sourceQuestionId || q.id}|${q.position ?? ""}`;
      const s = stats.get(key) || {
        title: q.stem,
        received: 0,
        correct: 0,
        pending: 0,
      };
      s.received++;
      const outcome = participantQuestionOutcome(p, q);
      if (outcome === "CORRECT") s.correct++;
      if (outcome === "PENDING") s.pending++;
      stats.set(key, s);
    }),
  );
  return (
    <section className="panel test-section test-report">
      <div className="test-card-top">
        <h2>{onlyRoom ? "Kết quả lớp" : "Báo cáo tổng hợp"}</h2>
        <Badge tone="blue">
          {isPrototype() ? "Kết quả mô phỏng · Thang 10" : "Thang điểm 10"}
        </Badge>
      </div>
      <p>
        {completed.length}/{rooms.length} phiên đã kết thúc. Trung bình chỉ tính
        bài đã chấm xong; còn {participants.length - scored.length} bài chờ giáo
        viên chấm.
      </p>
      <div className="test-stats">
        <div>
          <strong>{participants.length}</strong>
          <span>Bài đã thu</span>
        </div>
        <div>
          <strong>{average === null ? "—" : average.toFixed(1)}</strong>
          <span>Điểm trung bình</span>
        </div>
        <div>
          <strong>
            {
              completed.flatMap((r) => r.participants.filter((p) => !p.joined))
                .length
            }
          </strong>
          <span>Chưa tham gia ở lớp đã kết thúc</span>
        </div>
      </div>
      {!onlyRoom && (
        <ResponsiveTable className="data-table">
          <thead>
            <tr>
              <th>Lớp</th>
              <th>Trạng thái</th>
              <th>Bài đã thu</th>
              <th>Trung bình</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => {
              const results = r.participants.filter((p) => p.submitted);
              const graded = results.filter(
                (p) => participantScore(p) !== null,
              );
              return (
                <tr key={r.id}>
                  <td>
                    {r.name} · Đợt {r.round || 1}
                  </td>
                  <td>{roomNames[r.state]}</td>
                  <td>
                    {results.length}/{r.participants.length}
                  </td>
                  <td>
                    {(r.state === "COMPLETED" || r.state === "GRADING") &&
                    graded.length
                      ? (
                          graded.reduce(
                            (n, p) => n + (participantScore(p) ?? 0),
                            0,
                          ) / graded.length
                        ).toFixed(1)
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </ResponsiveTable>
      )}
      {onlyRoom && (
        <div className="test-results-scroll">
          <ResponsiveTable className="data-table">
            <thead>
              <tr>
                <th>Học sinh</th>
                <th>Mã đề</th>
                <th>Đã trả lời</th>
                <th>Điểm</th>
                <th>Sự kiện</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {onlyRoom.participants.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="test-result-student">
                      <strong>{p.name}</strong>
                      <small>{p.code}</small>
                    </div>
                  </td>
                  <td>{p.variant || "—"}</td>
                  <td>
                    {participantAnswered(p)}/{plan.questionCount}
                  </td>
                  <td>
                    {p.submitted
                      ? (participantScore(p)?.toLocaleString("vi-VN", {
                          maximumFractionDigits: 2,
                        }) ?? "Chờ giáo viên chấm")
                      : "Chưa tham gia"}
                  </td>
                  <td>
                    {
                      p.events.filter((e) =>
                        [
                          "TAB_BLUR",
                          "DISCONNECTED",
                          "FULLSCREEN_EXIT",
                        ].includes(e.type),
                      ).length
                    }
                  </td>
                  <td>
                    <button
                      className="text-button"
                      disabled={!p.joined}
                      onClick={() => setDetail(p)}
                    >
                      Xem bài
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </ResponsiveTable>
        </div>
      )}
      {stats.size > 0 && (
        <details className="test-question-stats">
          <summary>
            Phân tích câu hỏi · {stats.size} câu đã được sử dụng
          </summary>
          <ResponsiveTable className="data-table">
            <thead>
              <tr>
                <th>Câu hỏi</th>
                <th>Lượt nhận</th>
                <th>Trả lời đúng</th>
              </tr>
            </thead>
            <tbody>
              {[...stats.entries()].map(([id, s]) => (
                <tr key={id}>
                  <td>{s.title}</td>
                  <td>{s.received}</td>
                  <td>
                    {s.received > s.pending
                      ? `${s.correct}/${s.received - s.pending} · ${Math.round((s.correct / (s.received - s.pending)) * 100)}%`
                      : "—"}
                    {!!s.pending && <small> · {s.pending} lượt chờ chấm</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </ResponsiveTable>
        </details>
      )}
      {detail && (
        <Modal title={`Bài làm · ${detail.name}`} close={() => setDetail(null)}>
          <p>
            Mã {detail.variant} ·{" "}
            {participantScore(detail)?.toLocaleString("vi-VN", {
              maximumFractionDigits: 2,
            }) ?? "Chờ giáo viên chấm"}
            {participantScore(detail) !== null && "/10"}
            {isPrototype() && " · Kết quả mô phỏng"}
          </p>
          <details className="test-question-stats">
            <summary>Lịch sử sự kiện · {detail.events.length} bản ghi</summary>
            <p>Thông tin để giáo viên xem xét, không tự kết luận vi phạm.</p>
            <ol className="test-event-list">
              {detail.events.map((event, i) => (
                <li key={i}>
                  <time>{time(event.at)}</time>
                  <span>{eventNames[event.type]}</span>
                </li>
              ))}
            </ol>
            {!detail.events.length && <p>Chưa ghi nhận sự kiện.</p>}
          </details>
          <div className="test-answer-list">
            {detail.questions.map((q, i) => (
              <article key={q.id}>
                <h3>Câu {i + 1}</h3>
                <p>{q.stem}</p>
                <ResponseReview
                  question={q as StructuredQuestion}
                  answer={detail.answers[q.id]}
                  selections={detail.selections?.[q.id]}
                  response={detail.responses?.[q.id]}
                  correct={participantQuestionOutcome(detail, q) === "CORRECT"}
                />
                {q.kind === "ESSAY" && (
                  <div className="notice">
                    {detail.essayGrades?.[q.id]
                      ? `Điểm giáo viên chấm: ${detail.essayGrades[q.id].score.toLocaleString("vi-VN")}/${q.weight || 1}`
                      : "Chờ giáo viên chấm"}
                    {detail.essayGrades?.[q.id]?.comment && (
                      <p>{detail.essayGrades[q.id].comment}</p>
                    )}
                  </div>
                )}
                <small>{q.explanation}</small>
              </article>
            ))}
          </div>
        </Modal>
      )}
    </section>
  );
}
