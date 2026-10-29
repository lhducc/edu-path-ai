import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCheck,
  Clock3,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  api,
  apiUrl,
  ApiError,
  isPrototype,
  remaining,
  timeLabel,
  type Row,
} from "../../shared/api/api";
import { Badge, Empty, Modal } from "../../shared/ui/components";
import type { Context } from "../../app/App";
import { useFocusMode } from "../../app/useFocusMode";
import { QuizTakingTemplate } from "../../shared/quiz/QuizTakingTemplate";
import { ExamSaveStatus } from "./ExamSaveStatus";
import { StudentExamResultModal, type ExamResult } from "./StudentExamResult";
import {
  answeredQuestions,
  type QuestionResponse,
} from "../../shared/quiz/questionResponses";
const previewQuestions = [
  {
    id: "pq1",
    stem: "Thiết bị nào sau đây thường được dùng để nhập văn bản vào máy tính?",
    choices: ["Màn hình", "Bàn phím", "Loa", "Máy in"],
  },
  {
    id: "pq2",
    stem: "Em muốn hỏi lại giáo viên khi chưa hiểu một nội dung. Em nên làm gì?",
    choices: [
      "Bỏ qua mọi nội dung chưa hiểu",
      "Ghi lại câu hỏi để được hướng dẫn",
      "Chỉ nhìn điểm số của bạn",
      "Dừng học hoàn toàn",
    ],
  },
];
export function Exam({ ctx, id }: { ctx: Context; id: string }) {
  const [session, setSession] = useState<Row | null>(
    ctx.preview
      ? {
          id: "preview",
          title: "Bài kiểm tra minh họa",
          state: "IN_PROGRESS",
          questions: previewQuestions,
          answers: [],
          end_at: new Date(Date.now() + 15 * 60000).toISOString(),
        }
      : null,
  );
  const [index, setIndex] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [resultOpen, setResultOpen] = useState(true);
  useEffect(() => setResultOpen(true), [id]);
  useFocusMode(
    session?.state === "IN_PROGRESS" &&
      !session?.admission_status &&
      !session?.submitted_at,
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [selections, setSelections] = useState<Record<string, number[]>>({});
  const [responses, setResponses] = useState<Record<string, QuestionResponse>>(
    {},
  );
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [clearing, setClearing] = useState(false);
  const [pending, setPending] = useState<
    Record<
      string,
      {
        choice?: number;
        selectedChoices?: number[];
        response?: QuestionResponse;
        revision: number;
      }
    >
  >({});
  const pendingRef = useRef(pending);
  const [saving, setSaving] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [confirm, setConfirm] = useState(false);
  const confirmRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (confirm)
      confirmRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
  }, [confirm]);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(Date.now());
  const offset = useRef(0);
  const away = useRef(false);
  const eventSerial = useRef(Promise.resolve());
  const serial = useRef(Promise.resolve());
  const latestRevision = useRef(Date.now());
  const hydrated = useRef(false);
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  const apply = useCallback((s: Row) => {
    setSession(s);
    if (s.server_now) offset.current = Date.parse(s.server_now) - Date.now();
    if (!hydrated.current && s.answers) {
      const restored: Record<string, number> = {};
      const restoredSelections: Record<string, number[]> = {};
      const restoredResponses: Record<string, QuestionResponse> = {};
      for (const a of s.answers) {
        if (a.choice !== null) restored[a.question_id] = a.choice;
        if (a.selected_choices?.length)
          restoredSelections[a.question_id] = a.selected_choices;
        if (a.response) restoredResponses[a.question_id] = a.response;
        latestRevision.current = Math.max(
          latestRevision.current,
          Number(a.revision),
        );
      }
      setAnswers(restored);
      setSelections(restoredSelections);
      setResponses(restoredResponses);
      hydrated.current = true;
    }
  }, []);
  useEffect(() => {
    if (ctx.preview) return;
    let alive = true;
    setLoadError("");
    api(`/sessions/${id}`)
      .then((s) => {
        if (alive) apply(s);
      })
      .catch((e) => {
        if (alive)
          setLoadError(
            e instanceof ApiError
              ? e.message
              : "Chưa kết nối được hệ thống. Kiểm tra kết nối mạng rồi thử lại nhé.",
          );
      });
    if (isPrototype()) {
      const timer = setInterval(
        () =>
          api(`/sessions/${id}`)
            .then((s) => {
              if (alive) apply(s);
            })
            .catch((e) => {
              if (alive) ctx.notify(e.message);
            }),
        750,
      );
      return () => {
        alive = false;
        clearInterval(timer);
      };
    }
    const stream = new EventSource(apiUrl(`/sessions/${id}/stream`));
    stream.onmessage = (e) => {
      if (alive) {
        apply(JSON.parse(e.data));
        setOffline(false);
      }
    };
    stream.onerror = () => {
      if (alive) setOffline(true);
    };
    return () => {
      alive = false;
      stream.close();
    };
  }, [id, ctx.preview, apply, retry]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() + offset.current), 1000);
    const online = () => setOffline(false),
      offline = () => setOffline(true);
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, []);
  const sendEvent = useCallback(
    (type: string) => {
      if (
        ctx.preview ||
        session?.state !== "IN_PROGRESS" ||
        session.admission_status ||
        session.submitted_at
      )
        return;
      const eventId = crypto.randomUUID().replaceAll("-", "");
      const clientAt = new Date().toISOString();
      eventSerial.current = eventSerial.current
        .then(() =>
          api(`/sessions/${id}/events`, "POST", {
            id: eventId,
            type,
            clientAt,
          }),
        )
        .then(
          () => {},
          () => {},
        );
    },
    [
      id,
      ctx.preview,
      session?.state,
      session?.admission_status,
      session?.submitted_at,
    ],
  );
  useEffect(() => {
    // Restore a focus boundary after reload before recording the next departure.
    away.current = document.hidden;
    sendEvent(document.hidden ? "TAB_BLUR" : "FOCUS_RETURN");
    const reportAway = (value: boolean) => {
      if (away.current === value) return;
      away.current = value;
      sendEvent(value ? "TAB_BLUR" : "FOCUS_RETURN");
    };
    const visibility = () => reportAway(document.hidden);
    const blur = () => reportAway(true);
    const focus = () => {
      if (!document.hidden) reportAway(false);
    };
    const fullscreen = () =>
      sendEvent(
        document.fullscreenElement ? "FULLSCREEN_RETURN" : "FULLSCREEN_EXIT",
      );
    const online = () => sendEvent("RECONNECTED");
    const unload = (e: BeforeUnloadEvent) => {
      if (Object.keys(pendingRef.current).length) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("focus", focus);
    window.addEventListener("blur", blur);
    document.addEventListener("fullscreenchange", fullscreen);
    window.addEventListener("online", online);
    window.addEventListener("beforeunload", unload);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("focus", focus);
      window.removeEventListener("blur", blur);
      document.removeEventListener("fullscreenchange", fullscreen);
      window.removeEventListener("online", online);
      window.removeEventListener("beforeunload", unload);
    };
  }, [sendEvent]);
  async function flush() {
    const entries = Object.entries(pendingRef.current);
    for (const [qid, value] of entries) {
      await api(`/sessions/${id}/answers/${qid}`, "PUT", value);
      setPending((old) => {
        if (old[qid]?.revision !== value.revision) return old;
        const next = { ...old };
        delete next[qid];
        pendingRef.current = next;
        return next;
      });
    }
  }
  function choose(qid: string, choice: number) {
    setAnswers((old) => ({ ...old, [qid]: choice }));
    if (ctx.preview) return;
    const value = { choice, revision: ++latestRevision.current };
    setPending((old) => {
      const next = { ...old, [qid]: value };
      pendingRef.current = next;
      return next;
    });
    savePending();
  }
  function chooseMultiple(qid: string, values: number[]) {
    if (!values.length) {
      void clearQuestion(qid);
      return;
    }
    setSelections((old) => ({ ...old, [qid]: values }));
    if (ctx.preview) return;
    const value = {
      selectedChoices: values,
      revision: ++latestRevision.current,
    };
    setPending((old) => {
      const next = { ...old, [qid]: value };
      pendingRef.current = next;
      return next;
    });
    savePending();
  }
  function chooseResponse(qid: string, response: QuestionResponse) {
    setResponses((old) => ({ ...old, [qid]: response }));
    if (ctx.preview) return;
    const value = { response, revision: ++latestRevision.current };
    setPending((old) => {
      const next = { ...old, [qid]: value };
      pendingRef.current = next;
      return next;
    });
    savePending();
  }
  function savePending(retry = false) {
    setSaving(true);
    const operation: Promise<void> = serial.current
      .catch(() => {})
      .then(async () => {
        try {
          await flush();
          if (retry) ctx.notify("Đã lưu các đáp án còn chờ.", "success");
        } catch (error) {
          if (retry) ctx.notify((error as Error).message);
        } finally {
          // A queued save still owns the busy state until its own request finishes.
          if (serial.current === operation) setSaving(false);
        }
      });
    serial.current = operation;
  }
  async function submit(expired = false) {
    if (submitting || session?.submitted_at) return;
    setSubmitting(true);
    try {
      if (ctx.preview) {
        setSession((s) => ({ ...s, submitted_at: new Date().toISOString() }));
        setConfirm(false);
        return;
      }
      await serial.current.catch(() => {});
      if (!expired) await flush();
      await api(`/sessions/${id}/submit`, "POST", {});
      apply(await api(`/sessions/${id}`));
      setConfirm(false);
      await ctx.reload();
    } catch (e) {
      ctx.notify((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }
  const seconds = session?.end_at ? remaining(session.end_at, now) : 0;
  const expiredSent = useRef(false);
  useEffect(() => {
    if (
      session?.state === "IN_PROGRESS" &&
      !session.admission_status &&
      seconds === 0 &&
      session.end_at &&
      !session.submitted_at &&
      !expiredSent.current
    ) {
      expiredSent.current = true;
      void submit(true);
    }
  }, [
    seconds,
    session?.state,
    session?.submitted_at,
    session?.admission_status,
  ]);
  if (!session)
    return loadError ? (
      <section className="empty" aria-label="Không tải được bài kiểm tra">
        <h2>Chưa mở được bài kiểm tra</h2>
        <p role="alert">{loadError}</p>
        <div className="toolbar">
          <button
            className="button secondary"
            onClick={() => ctx.navigate("profile")}
          >
            Về Tiến bộ
          </button>
          <button
            className="button primary"
            onClick={() => setRetry((n) => n + 1)}
          >
            Thử lại
          </button>
        </div>
      </section>
    ) : (
      <Empty title="Đang kết nối phòng kiểm tra…" />
    );
  if (session.admission_status && session.admission_status !== "APPROVED") {
    const pending = session.admission_status === "PENDING";
    return (
      <div className="exam-state-page">
        <section className="panel waiting-room" aria-live="polite">
          <Users size={45} />
          <h2>
            {pending
              ? "Đang chờ giáo viên duyệt"
              : session.admission_status === "REJECTED"
                ? "Yêu cầu chưa được chấp thuận"
                : "Phòng kiểm tra đã kết thúc"}
          </h2>
          <strong>{session.title}</strong>
          <p>
            {pending
              ? "Em sẽ được vào làm khi giáo viên chấp thuận. Thời gian kết thúc vẫn theo cả lớp."
              : session.admission_status === "REJECTED"
                ? "Em hãy liên hệ giáo viên để được hướng dẫn."
                : "Yêu cầu vào trễ không còn hiệu lực."}
          </p>
          <button
            className="button secondary"
            onClick={() => ctx.navigate("tests")}
          >
            Quay lại nhập mã
          </button>
        </section>
      </div>
    );
  }
  if (session.state === "CANCELLED")
    return <Empty title="Phòng kiểm tra đã được hủy" />;
  if (session.state === "WAITING_ROOM")
    return (
      <div className="exam-state-page">
        <section className="panel waiting-room">
          <Users size={45} color="#76a57b" />
          <Badge>Đã vào phòng</Badge>
          <h2>{session.title}</h2>
          <p>
            Giáo viên chưa bắt đầu bài kiểm tra.
            <br />
            Em hãy giữ trang này mở và chuẩn bị sẵn sàng.
          </p>
          <span className="spinner" />
          {!!session.auto_collect_after && (
            <div className="join-note">
              <ShieldCheck size={20} />
              Bài làm sẽ được tự thu sau {session.auto_collect_after} lần rời
              màn hình.
            </div>
          )}
          <div className="join-note">
            <ShieldCheck size={20} />
            Câu hỏi chỉ được gửi khi giáo viên bắt đầu.
          </div>
        </section>
      </div>
    );
  if (session.submitted_at || session.state === "COMPLETED")
    return (
      <div className="exam-state-page">
        {session.submitted_at && session.result && resultOpen && (
          <StudentExamResultModal
            session={session as Row & { result: ExamResult }}
            close={() => setResultOpen(false)}
          />
        )}
        <section className="panel waiting-room">
          <div className="exam-submitted-icon" aria-hidden="true">
            <CheckCheck size={40} />
          </div>
          <h2>
            {ctx.preview
              ? "Đã kết thúc lượt thử giao diện"
              : "Bài làm đã được nộp"}
          </h2>
          <p>
            {ctx.preview
              ? "Các lựa chọn vừa rồi chỉ dùng để thử thiết kế, không tạo kết quả học tập."
              : session.released_at
                ? "Giáo viên đã công bố kết quả. Em có thể xem trong mục Tiến bộ."
                : "Bài làm của em đã được ghi nhận."}
          </p>
          {Object.keys(pending).length > 0 && (
            <p className="danger-note">
              Có đáp án chưa kịp lưu trước khi hết giờ. Bài làm chỉ tính các đáp
              án đã lưu thành công.
            </p>
          )}
          {session.result && (
            <button
              className="button secondary"
              onClick={() => setResultOpen(true)}
            >
              Xem kết quả
            </button>
          )}
          <button
            className="button primary"
            onClick={() => ctx.navigate("profile")}
          >
            Xem tiến bộ
            <ArrowRight size={16} />
          </button>
        </section>
      </div>
    );
  const questions: Row[] = session.questions || [];
  const question = questions[index];
  if (!question) return <Empty title="Chưa có câu hỏi được phép hiển thị" />;
  const answered = questions.filter(
    (q) =>
      answeredQuestions(answers, selections, responses)[q.id] !== undefined,
  ).length;
  async function clearAnswer() {
    await clearQuestion(question.id);
  }
  async function clearQuestion(qid: string) {
    setClearing(true);
    try {
      if (!ctx.preview) {
        await serial.current;
        await api(`/sessions/${id}/answers/${qid}`, "DELETE", {
          revision: ++latestRevision.current,
        });
        setPending((old) => {
          const next = { ...old };
          delete next[qid];
          pendingRef.current = next;
          return next;
        });
      }
      setAnswers((previous) => {
        const next = { ...previous };
        delete next[qid];
        return next;
      });
      setSelections((old) => {
        const next = { ...old };
        delete next[qid];
        return next;
      });
      setResponses((old) => {
        const next = { ...old };
        delete next[qid];
        return next;
      });
    } catch (error) {
      ctx.notify((error as Error).message);
    } finally {
      setClearing(false);
    }
  }
  return (
    <div className="practice-workspace exam-workspace">
      <div className="exam-heading">
        <div>
          <h1>{session.title}</h1>
          <p>{questions.length} câu hỏi</p>
          {!!session.auto_collect_after && (
            <Badge tone="amber">
              Tự thu sau {session.auto_collect_after} lần rời màn hình
            </Badge>
          )}
        </div>
        <div className="exam-timer" aria-label={`Còn ${timeLabel(seconds)}`}>
          <Clock3 size={20} />
          <strong>{timeLabel(seconds)}</strong>
        </div>
      </div>
      <QuizTakingTemplate
        kind="exam"
        questions={
          questions as { id: string; stem: string; choices: string[] }[]
        }
        index={index}
        answers={answers}
        selections={selections}
        onSelections={chooseMultiple}
        responses={responses}
        onResponse={chooseResponse}
        flags={flags}
        onQuestionChange={setIndex}
        onAnswer={choose}
        onClear={clearAnswer}
        onFlag={() =>
          setFlags((previous) => ({
            ...previous,
            [question.id]: !previous[question.id],
          }))
        }
        disabled={submitting || clearing || seconds === 0}
        summary={
          <>
            <strong>
              Đã trả lời {answered}/{questions.length}
            </strong>
            <span>{ctx.data.subject?.name || "Bài kiểm tra"}</span>
          </>
        }
        submitAction={
          <button
            className="button primary"
            disabled={submitting || saving || clearing}
            onClick={() => setConfirm(true)}
          >
            Nộp bài
            <Check size={17} />
          </button>
        }
        saveStatus={
          <ExamSaveStatus
            answered={answered}
            total={questions.length}
            pending={Object.keys(pending).length}
            saving={saving || clearing}
            offline={offline}
            preview={!!(ctx.preview || ctx.prototype)}
            onRetry={() => savePending(true)}
          />
        }
        monitoringEnabled={!ctx.preview && !ctx.prototype}
      />
      {confirm && (
        <Modal
          title="Nộp bài kiểm tra?"
          close={() => setConfirm(false)}
          busy={submitting}
        >
          <div ref={confirmRef}>
            <p>
              Đã chọn {answered}/{questions.length} câu. Sau khi nộp, bạn không
              thể sửa đáp án.
            </p>
          </div>
          <div className="toolbar practice-confirm-actions">
            <button
              className="button secondary"
              disabled={submitting}
              onClick={() => setConfirm(false)}
            >
              Quay lại làm bài
            </button>
            <button
              className="button primary"
              disabled={submitting}
              onClick={() => void submit()}
            >
              {submitting ? "Đang nộp…" : "Xác nhận nộp bài"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
