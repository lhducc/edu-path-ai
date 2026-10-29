import { NumberInput } from "../../shared/ui/NumberInput";
import { AIFeedback } from "../assistant/AIFeedback";
import { StudentExamResultModal } from "../assessments/StudentExamResult";
import { FileInput } from "../../shared/ui/Feedback";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCheck,
  ClipboardCheck,
  Plus,
  Route,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Search,
} from "lucide-react";
import { api, apiUrl, ApiError, type Row } from "../../shared/api/api";
import {
  Badge,
  Empty,
  Section,
  WorkEditor,
  ResponsiveTable,
  Modal,
  FormLauncher,
} from "../../shared/ui/components";
import { previewProfile } from "../../preview/preview";
import type { Context } from "../../app/App";
import { supportDraftKey, type CommentDraft } from "./supportDrafts";

const stateNames: Record<string, string> = {
  DRAFT: "Bản nháp",
  PUBLISHED: "Đã xuất bản",
  WAITING_ROOM: "Phòng chờ",
  IN_PROGRESS: "Đang thực hiện",
  COMPLETED: "Đã hoàn thành",
  ASSIGNED: "Đã giao",
  TEACHER_REVIEW: "Chờ giáo viên duyệt",
  REASSESSMENT: "Chờ đánh giá lại",
  REJECTED: "Đã từ chối",
  UPLOADED: "Đã tải lên",
  PROCESSING: "Đang xử lý",
  PROCESSING_FAILED: "Xử lý chưa thành công",
  READY_FOR_REVIEW: "Chờ duyệt nội dung",
  ARCHIVED: "Đã lưu trữ",
};
function status(s: string) {
  return (
    <Badge
      tone={
        s === "PROCESSING_FAILED"
          ? "red"
          : s === "DRAFT" || s === "TEACHER_REVIEW"
            ? "peach"
            : "green"
      }
    >
      {stateNames[s] || s}
    </Badge>
  );
}
export function Profile({
  ctx,
  studentId,
  embedded = false,
}: {
  ctx: Context;
  studentId: string;
  embedded?: boolean;
}) {
  const [resultSession, setResultSession] = useState("");
  const [profile, setProfile] = useState<Row | null>(
    ctx.preview
      ? previewProfile
      : studentId === ctx.user.id
        ? ctx.data.profile
        : null,
  );
  const [summary, setSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setResultSession("");
    setSummary("");
    setLoadError("");
    if (ctx.preview) {
      setProfile(previewProfile);
      return;
    }
    setProfile(null);
    if (studentId)
      api(`/students/${studentId}/profile`)
        .then((result) => {
          if (current) setProfile(result);
        })
        .catch((e) => {
          if (current)
            setLoadError(
              e instanceof ApiError
                ? e.message
                : "Chưa kết nối được hệ thống. Kiểm tra kết nối mạng rồi thử lại nhé.",
            );
        });
    return () => {
      current = false;
    };
  }, [studentId, ctx.preview, retry]);
  if (!studentId) return <Empty title="Chưa có học sinh được liên kết" />;
  if (loadError)
    return (
      <section className="panel" aria-label="Không tải được tiến bộ học tập">
        <h2>Chưa tải được tiến bộ học tập</h2>
        <p role="alert">{loadError}</p>
        <button
          className="button secondary"
          onClick={() => setRetry((value) => value + 1)}
        >
          Thử lại
        </button>
      </section>
    );
  if (!profile) return <Empty title="Đang đọc bằng chứng học tập…" />;
  return (
    <div className="profile-workspace">
      {!embedded && (
        <h1 className="sr-only">{profile.name} · Tiến bộ học tập</h1>
      )}
      <div className="metrics">
        <div className="metric">
          <span>
            <ClipboardCheck size={17} />
            Bài đã có kết quả
          </span>
          <strong>{profile.results?.length || 0}</strong>
          <small>Kết quả được chia sẻ</small>
        </div>
        <div className="metric">
          <span>
            <BookOpen size={17} />
            Nội dung đã được đánh giá
          </span>
          <strong>{profile.mastery?.length || 0}</strong>
          <small>Theo từng nội dung</small>
        </div>
        <div className="metric">
          <span>
            <Route size={17} />
            Lộ trình
          </span>
          <strong>{profile.paths?.length || 0}</strong>
          <small>Được giáo viên xem xét</small>
        </div>
      </div>
      <div className="workspace-grid">
        <section className="panel">
          <h2>Em đang hiểu đến đâu?</h2>
          <p>Kết quả từ các câu hỏi đã được chấm trong bài kiểm tra.</p>
          {profile.mastery?.length ? (
            <div className="bars">
              {profile.mastery.map((m: Row) => (
                <div key={m.unit_id}>
                  <div className="bar-heading">
                    <span>{m.title}</span>
                    <strong>{Number(m.mastery)}%</strong>
                  </div>
                  <div className="bar">
                    <span style={{ width: `${m.mastery}%` }} />
                  </div>
                  <div className="bar-note">
                    Đã đánh giá qua {m.evidence_count} câu hỏi.
                    <details className="method-note">
                      <summary>Tỷ lệ này có nghĩa gì?</summary>
                      Em đạt {Number(m.mastery)}% số điểm của các câu hỏi về nội
                      dung này. Câu hỏi nhiều điểm sẽ đóng góp nhiều hơn vào kết
                      quả.
                    </details>
                  </div>
                  {profile.history?.filter((h: Row) => h.unit_id === m.unit_id)
                    .length > 1 && (
                    <p className="bar-note">
                      Lần đầu{" "}
                      {
                        profile.history.filter(
                          (h: Row) => h.unit_id === m.unit_id,
                        )[0].percentage
                      }
                      % → gần nhất{" "}
                      {
                        profile.history
                          .filter((h: Row) => h.unit_id === m.unit_id)
                          .at(-1).percentage
                      }
                      %
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Empty title="Chưa có bằng chứng được phép hiển thị">
              Bài học đã đọc không tự chuyển thành mức nắm vững.
            </Empty>
          )}
        </section>
        <section className="panel">
          <h2>Kết quả kiểm tra</h2>
          {profile.results?.length ? (
            profile.results.map((r: Row, i: number) => (
              <div
                className="list-row student-result-row"
                key={r.session_id || i}
              >
                <span className="icon-square mint">
                  <ClipboardCheck size={18} />
                </span>
                <div>
                  <strong>{r.title}</strong>
                  <small>
                    {r.submitted_at
                      ? new Date(r.submitted_at).toLocaleDateString("vi-VN")
                      : ""}
                  </small>
                </div>
                <span className="result-score">
                  {r.score}/{r.max_score}
                </span>
                {r.session_id &&
                  ctx.user.id === studentId &&
                  ctx.user.assignments.some((a) => a.role === "STUDENT") && (
                    <button
                      className="button secondary"
                      onClick={() => setResultSession(r.session_id)}
                    >
                      Xem kết quả
                    </button>
                  )}
              </div>
            ))
          ) : (
            <Empty title="Chưa có kết quả được công bố" />
          )}
          {!ctx.preview && ctx.user.id === studentId && (
            <Section title="Nhận xét từ kết quả học tập">
              <AIFeedback key={studentId} studentId={studentId} />
            </Section>
          )}
          {resultSession && (
            <StudentExamResultModal
              key={resultSession}
              sessionId={resultSession}
              close={() => setResultSession("")}
            />
          )}
          <Section title="Lời nhắn từ giáo viên">
            {profile.comments?.length ? (
              profile.comments.map((c: Row, i: number) => (
                <div className="teacher-note" key={c.id || i}>
                  {c.body}
                  <small>{c.author}</small>
                </div>
              ))
            ) : (
              <p className="muted">Chưa có nhận xét được chia sẻ.</p>
            )}
          </Section>
        </section>
      </div>
      {ctx.user.assignments.some((a) => a.role === "PARENT") && (
        <Section title="Góc nhìn dễ hiểu cho phụ huynh">
          <div className="panel">
            <p className="muted">
              Tóm tắt từ kết quả đã công bố và nhận xét được phép chia sẻ.
            </p>
            {summary && <p>{summary}</p>}
            <button
              className="button secondary"
              disabled={summarizing}
              onClick={async () => {
                if (ctx.preview) {
                  ctx.notify("Bản thiết kế không tạo nhận xét AI giả.", "info");
                  return;
                }
                setSummarizing(true);
                try {
                  const result = await api(
                    `/students/${studentId}/parent-summary`,
                    "POST",
                    {},
                  );
                  setSummary(result.summary);
                } catch (e) {
                  ctx.notify((e as Error).message);
                } finally {
                  setSummarizing(false);
                }
              }}
            >
              <Sparkles size={16} />
              {summarizing ? "Đang tổng hợp…" : "Xem tóm tắt AI"}
            </button>
          </div>
        </Section>
      )}
      <Section title="Bước tiếp theo">
        {profile.paths?.length ? (
          profile.paths.map((p: Row) => (
            <div key={p.id} className="list-row">
              <div>
                <strong>{p.summary}</strong>
                <small>{stateNames[p.status]}</small>
              </div>
              {studentId === ctx.user.id && (
                <button
                  className="button secondary"
                  onClick={() => ctx.navigate("paths")}
                >
                  Mở lộ trình
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          ))
        ) : (
          <Empty title="Lộ trình sẽ xuất hiện sau khi giáo viên giao" />
        )}
      </Section>
    </div>
  );
}
export function Paths({ ctx }: { ctx: Context }) {
  const paths: Row[] = ctx.data.profile?.paths || [];
  async function action(id: string, value: string) {
    if (ctx.preview) {
      ctx.notify("Thao tác minh họa. Không thay đổi dữ liệu học tập.", "info");
      return;
    }
    try {
      await api(`/paths/${id}/${value}`, "POST", {});
      await ctx.reload();
    } catch (e) {
      ctx.notify((e as Error).message);
    }
  }
  return (
    <>
      <h1 className="sr-only">Lộ trình của em</h1>
      {paths.length ? (
        paths.map((p) => (
          <section className="panel" key={p.id} style={{ marginBottom: 20 }}>
            {status(p.status)}
            <h2>{p.summary}</h2>
            <p>
              Hãy tìm hiểu lần lượt các bước, ghi lại điều chưa hiểu và hỏi giáo
              viên khi cần.
            </p>
            {p.items?.map((item: Row, i: number) => (
              <div className="path-step" key={item.id}>
                <span className="task-number">
                  {item.completed_at ? <Check size={17} /> : i + 1}
                </span>
                <div>
                  <h4>{item.title}</h4>
                  <p>{item.reason}</p>
                  <div className="toolbar">
                    <button
                      className="button secondary"
                      onClick={() => ctx.navigate("lesson", item.lesson_id)}
                    >
                      <BookOpen size={15} />
                      Mở bài học
                    </button>
                    {p.status === "IN_PROGRESS" && !item.completed_at && (
                      <button
                        className="button primary"
                        onClick={async () => {
                          if (ctx.preview) {
                            ctx.notify(
                              "Bước minh họa, không ghi nhận kết quả thật.",
                              "info",
                            );
                            return;
                          }
                          try {
                            await api(
                              `/path-items/${item.id}/complete`,
                              "POST",
                              {},
                            );
                            await ctx.reload();
                          } catch (e) {
                            ctx.notify((e as Error).message);
                          }
                        }}
                      >
                        Em đã hoàn thành
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {p.status === "ASSIGNED" && (
              <button
                className="button primary"
                onClick={() => action(p.id, "start")}
              >
                Bắt đầu lộ trình
                <ArrowRight size={16} />
              </button>
            )}
            {p.status === "IN_PROGRESS" && (
              <button
                className="button primary"
                onClick={() => action(p.id, "reassessment")}
              >
                Sẵn sàng đánh giá lại
                <CheckCheck size={16} />
              </button>
            )}
            {p.status === "REASSESSMENT" && (
              <div className="teacher-note">
                Em đã sẵn sàng. Giáo viên sẽ tổ chức bài kiểm tra lại cho các
                nội dung trong lộ trình.
              </div>
            )}
          </section>
        ))
      ) : (
        <Empty title="Chưa có lộ trình được giao">
          Sau bài kiểm tra, giáo viên sẽ cùng em chọn những bước tiếp theo phù
          hợp.
        </Empty>
      )}
    </>
  );
}
const blankQuestion = () => ({
  unitId: "",
  stem: "",
  choices: ["", "", "", ""],
  correct: 0,
  explanation: "",
  weight: 1,
  difficulty: "EASY",
  sourceIds: [],
});
export function Teacher({
  ctx,
  overview = false,
  studentsOnly = false,
  initialSessionId = "",
  sessionsOnly = false,
}: {
  ctx: Context;
  overview?: boolean;
  studentsOnly?: boolean;
  initialSessionId?: string;
  sessionsOnly?: boolean;
}) {
  const [editing, setEditing] = useState<Row | null>(null);
  const [tab, setTab] = useState(sessionsOnly ? "sessions" : "assessments");
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState(initialSessionId);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [session, setSession] = useState<Row | null>(null);
  const [bankChoices, setBankChoices] = useState<Row[]>([]);
  useEffect(() => {
    if (editing && !ctx.preview)
      api<Row[]>("/bank")
        .then(setBankChoices)
        .catch((e) => ctx.notify(e.message));
  }, [!!editing, ctx.preview]);
  const [connection, setConnection] = useState("connecting");
  const [selected, setSelected] = useState("");
  const [profile, setProfile] = useState<Row | null>(null);
  const [path, setPathState] = useState<Row>({ summary: "", items: [] });
  const [lesson, setLesson] = useState("");
  const studentRequest = useRef(0);
  const activeStudent = useRef("");
  const draftKey = (student: string) =>
    supportDraftKey(
      ctx.user.schoolId,
      ctx.user.id,
      ctx.data.subject?.code || "",
      ctx.data.subject?.grade || 6,
      student,
    );
  function setPath(next: Row) {
    setPathState(next);
    if (activeStudent.current)
      ctx.supportDrafts?.set(draftKey(activeStudent.current), "path", next);
  }
  const [studentSearch, setStudentSearch] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [studentPage, setStudentPage] = useState(1);
  useEffect(
    () => () => {
      studentRequest.current++;
      activeStudent.current = "";
    },
    [],
  );
  useEffect(() => {
    if (sessionId) setTab("sessions");
  }, [sessionId]);
  useEffect(() => {
    if (!sessionId) return;
    if (ctx.preview) {
      setSession(ctx.data.sessionDetails?.[sessionId] || null);
      setConnection("preview");
      return;
    }
    if (ctx.prototype) {
      let active = true;
      const update = () =>
        api(`/sessions/${sessionId}`)
          .then((s) => {
            if (active) {
              setSession((previous) => ({
                ...s,
                analytics: previous?.analytics,
              }));
              setConnection("preview");
            }
          })
          .catch((e) => {
            if (active) ctx.notify(e.message);
          });
      void update();
      const timer = setInterval(update, 750);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }
    setConnection("connecting");
    const event = new EventSource(apiUrl(`/sessions/${sessionId}/stream`));
    event.onmessage = (e) => {
      const next = JSON.parse(e.data);
      setConnection("live");
      setSession((previous) => ({
        ...next,
        analytics: previous?.id === next.id ? previous?.analytics : undefined,
      }));
    };
    event.onerror = () => setConnection("reconnecting");
    event.addEventListener("expired", () => {
      setConnection("expired");
      event.close();
      ctx.notify(
        "Quyền truy cập hoặc phiên đăng nhập đã thay đổi. Vui lòng đăng nhập lại.",
        "warning",
      );
    });
    return () => event.close();
  }, [sessionId, ctx.preview]);
  async function run(fn: () => Promise<void>) {
    if (ctx.preview) {
      ctx.notify(
        "Bản xem thiết kế không ghi dữ liệu. Đăng nhập tài khoản thật để sử dụng.",
        "info",
      );
      return;
    }
    setBusy(true);
    try {
      await fn();
      await ctx.reload();
    } catch (e) {
      ctx.notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function selectStudent(id: string, preserveDrafts = false) {
    if (preserveDrafts && activeStudent.current !== id) return;
    const request = ++studentRequest.current;
    if (!preserveDrafts) {
      activeStudent.current = id;
      setSelected(id);
      setProfile(null);
      setPathState(
        ctx.supportDrafts?.get(draftKey(id))?.path || {
          summary: "",
          items: [],
        },
      );
    }
    try {
      const next = ctx.preview
        ? {
            ...previewProfile,
            name:
              ctx.data.students?.find((s: Row) => s.id === id)?.name ||
              previewProfile.name,
          }
        : await api(`/students/${id}/profile`);
      if (request === studentRequest.current) setProfile(next);
    } catch (e) {
      if (request !== studentRequest.current) return;
      if (!preserveDrafts) {
        activeStudent.current = "";
        setSelected("");
      }
      throw e;
    }
  }
  const students: Row[] = ctx.data.students || [];
  const filteredStudents = students.filter(
    (s) =>
      s.name
        .toLocaleLowerCase("vi")
        .includes(studentSearch.toLocaleLowerCase("vi")) &&
      (!studentClass ||
        s.class_ids?.includes(studentClass) ||
        s.class_id === studentClass),
  );
  useEffect(() => {
    setStudentPage(1);
  }, [studentSearch, studentClass]);
  function backToStudents() {
    studentRequest.current++;
    activeStudent.current = "";
    setSelected("");
    setProfile(null);
  }
  return (
    <>
      {confirmEnd && (
        <Modal
          title="Kết thúc và thu bài ngay?"
          busy={busy}
          close={() => setConfirmEnd(false)}
        >
          <p>
            Còn{" "}
            {session?.participants?.filter((p: Row) => !p.submitted_at)
              .length || 0}{" "}
            học sinh chưa nộp. Hệ thống sẽ thu các đáp án đã lưu. Kết quả chưa
            tự công bố.
          </p>
          <button
            className="button danger"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api(`/sessions/${sessionId}/close`, "POST", {});
                setConfirmEnd(false);
              })
            }
          >
            Xác nhận thu bài và kết thúc
          </button>
        </Modal>
      )}
      <div className="sr-only">
        <h1>
          {studentsOnly
            ? "Học sinh"
            : overview
              ? "Tổng quan lớp"
              : sessionsOnly
                ? "Phòng kiểm tra"
                : "Kiểm tra"}
        </h1>
      </div>
      {!studentsOnly && !sessionsOnly && !editing && (
        <div className="workspace-tabs" aria-label="Không gian đánh giá">
          <button
            aria-pressed={tab === "assessments"}
            onClick={() => setTab("assessments")}
          >
            Bài kiểm tra
          </button>
          <button
            aria-pressed={tab === "sessions"}
            onClick={() => setTab("sessions")}
          >
            Phòng kiểm tra
          </button>
        </div>
      )}
      {overview && (
        <div className="metrics">
          <div className="metric">
            <span>
              <Users size={17} />
              Học sinh được phân công
            </span>
            <strong>{students.length}</strong>
            <small>Trong phạm vi giảng dạy</small>
          </div>
          <div className="metric">
            <span>
              <ClipboardCheck size={17} />
              Bài kiểm tra
            </span>
            <strong>{ctx.data.assessments?.length || 0}</strong>
            <small>Bản nháp và đã duyệt</small>
          </div>
          <div className="metric">
            <span>
              <BookOpen size={17} />
              Bài học
            </span>
            <strong>{ctx.data.lessons?.length || 0}</strong>
            <small>
              {ctx.data.subject?.name || "Chương trình được phân công"}
            </small>
          </div>
        </div>
      )}
      {!studentsOnly && !editing && tab === "assessments" && (
        <section className="panel">
          <div className="section-heading">
            <h2>Bài kiểm tra của thầy cô</h2>
            <button
              className="button primary"
              onClick={() =>
                setEditing({
                  title: "",
                  classId: ctx.data.classes?.[0]?.id || "",
                  durationSeconds: 900,
                  questions: [],
                })
              }
            >
              <Plus size={16} />
              Tạo bài kiểm tra
            </button>
          </div>
          {ctx.data.assessments?.length ? (
            <div className="table-scroll">
              <ResponsiveTable className="data-table">
                <thead>
                  <tr>
                    <th>Bài kiểm tra / thời gian</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {ctx.data.assessments.map((a: Row) => (
                    <tr key={a.id}>
                      <td>
                        <div>
                          <strong>{a.title}</strong>
                          <small>{a.duration_seconds / 60} phút</small>
                        </div>
                      </td>
                      <td>{status(a.status)}</td>
                      <td>
                        <div className="row-actions">
                          {a.status === "DRAFT" ? (
                            <button
                              className="button secondary"
                              onClick={() =>
                                run(async () => {
                                  const full = await api(
                                    `/assessments/${a.id}`,
                                  );
                                  setEditing({
                                    ...full,
                                    classId: full.class_id,
                                    durationSeconds: full.duration_seconds,
                                  });
                                })
                              }
                            >
                              Chỉnh sửa
                            </button>
                          ) : (
                            <button
                              className="button secondary"
                              disabled={busy}
                              onClick={() =>
                                run(async () => {
                                  const s = await api(
                                    `/assessments/${a.id}/sessions`,
                                    "POST",
                                    {},
                                  );
                                  setSession(null);
                                  setSessionId(s.id);
                                })
                              }
                            >
                              Mở phòng chờ
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            </div>
          ) : (
            <Empty title="Bắt đầu với một bài kiểm tra">
              Chọn kiến thức, soạn câu hỏi và kiểm tra kỹ trước khi xuất bản.
            </Empty>
          )}
        </section>
      )}
      {editing && tab === "assessments" && (
        <WorkEditor
          title={editing.id ? "Chỉnh sửa bản nháp" : "Soạn bài kiểm tra"}
          busy={busy}
          close={() => setEditing(null)}
        >
          <div className="stack">
            <label>
              Tên bài
              <input
                value={editing.title}
                onChange={(e) =>
                  setEditing({ ...editing, title: e.target.value })
                }
                maxLength={200}
              />
            </label>
            <div className="form-two">
              <label>
                Lớp
                <select
                  value={editing.classId}
                  onChange={(e) =>
                    setEditing({ ...editing, classId: e.target.value })
                  }
                >
                  {ctx.data.classes?.map((c: Row) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Thời gian (phút)
                <NumberInput
                  min={1}
                  max={180}
                  value={editing.durationSeconds / 60}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      durationSeconds: Number(e.target.value) * 60,
                    })
                  }
                />
              </label>
            </div>
            <div className="toolbar">
              <select
                aria-label="Bài học để sinh câu hỏi"
                value={lesson}
                onChange={(e) => setLesson(e.target.value)}
              >
                <option value="">Chọn bài có nguồn đã xuất bản</option>
                {ctx.data.lessons
                  ?.filter((l: Row) => l.content_count)
                  .map((l: Row) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
              </select>
              <button
                className="button secondary"
                disabled={!lesson || busy}
                onClick={() =>
                  run(async () => {
                    const q = await api("/generate-questions", "POST", {
                      lessonId: lesson,
                      count: 3,
                    });
                    setEditing({
                      ...editing,
                      questions: [...editing.questions, ...q],
                    });
                  })
                }
              >
                <Sparkles size={16} />
                AI đề xuất 3 câu
              </button>
            </div>
            <label>
              Thêm câu đã duyệt từ ngân hàng
              <select
                value=""
                onChange={(e) => {
                  const q = bankChoices.find(
                    (q) => q.version_id === e.target.value,
                  );
                  if (q)
                    setEditing({
                      ...editing,
                      questions: [
                        ...editing.questions,
                        { ...q.body, bankVersionId: q.version_id },
                      ],
                    });
                }}
              >
                <option value="">Chọn câu phù hợp lớp đang soạn</option>
                {bankChoices
                  .filter(
                    (q) =>
                      q.status === "READY" && q.class_id === editing.classId,
                  )
                  .map((q) => (
                    <option key={q.version_id} value={q.version_id}>
                      {q.body.stem}
                    </option>
                  ))}
              </select>
            </label>
            {editing.questions.map((q: Row, i: number) =>
              q.bankVersionId ? (
                <article className="question-editor" key={i}>
                  <strong>
                    Câu {i + 1}. {q.stem}
                  </strong>
                  <p>
                    Giữ phiên bản ngân hàng đã duyệt. Muốn sửa, tạo phiên bản
                    mới trong ngân hàng trước.
                  </p>
                  <button
                    className="text-button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        questions: editing.questions.filter(
                          (_: Row, n: number) => n !== i,
                        ),
                      })
                    }
                  >
                    Bỏ khỏi đề
                  </button>
                </article>
              ) : (
                <div className="question-editor" key={i}>
                  <div className="section-heading">
                    <strong>Câu {i + 1}</strong>
                    <div className="inline-list">
                      <button
                        className="text-button"
                        disabled={i === 0}
                        onClick={() => {
                          const qs = [...editing.questions];
                          [qs[i - 1], qs[i]] = [qs[i], qs[i - 1]];
                          setEditing({ ...editing, questions: qs });
                        }}
                      >
                        Lên
                      </button>
                      <button
                        className="text-button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            questions: editing.questions.filter(
                              (_: Row, n: number) => n !== i,
                            ),
                          })
                        }
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                  <label>
                    Nội dung câu hỏi
                    <textarea
                      value={q.stem}
                      onChange={(e) => {
                        const qs = [...editing.questions];
                        qs[i] = { ...q, stem: e.target.value };
                        setEditing({ ...editing, questions: qs });
                      }}
                    />
                  </label>
                  <div className="choice-fields">
                    {q.choices.map((c: string, n: number) => (
                      <label key={n}>
                        Lựa chọn {String.fromCharCode(65 + n)}
                        <input
                          value={c}
                          onChange={(e) => {
                            const qs = [...editing.questions];
                            const choices = [...q.choices];
                            choices[n] = e.target.value;
                            qs[i] = { ...q, choices };
                            setEditing({ ...editing, questions: qs });
                          }}
                        />
                      </label>
                    ))}
                  </div>
                  <div className="form-two">
                    <label>
                      Đáp án đúng
                      <select
                        value={q.correct}
                        onChange={(e) => {
                          const qs = [...editing.questions];
                          qs[i] = { ...q, correct: Number(e.target.value) };
                          setEditing({ ...editing, questions: qs });
                        }}
                      >
                        {["A", "B", "C", "D"].map((l, n) => (
                          <option value={n} key={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Đơn vị kiến thức
                      <select
                        value={q.unitId}
                        onChange={(e) => {
                          const qs = [...editing.questions];
                          qs[i] = { ...q, unitId: e.target.value };
                          setEditing({ ...editing, questions: qs });
                        }}
                      >
                        <option value="">Chọn nội dung được đánh giá</option>
                        {ctx.data.units?.map((u: Row) => (
                          <option key={u.id} value={u.id}>
                            {u.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="form-two">
                    <label>
                      Mức độ
                      <select
                        value={q.difficulty}
                        onChange={(e) => {
                          const qs = [...editing.questions];
                          qs[i] = { ...q, difficulty: e.target.value };
                          setEditing({ ...editing, questions: qs });
                        }}
                      >
                        <option value="EASY">Dễ</option>
                        <option value="MEDIUM">Vừa</option>
                        <option value="HARD">Khó</option>
                      </select>
                    </label>
                    <label>
                      Trọng số
                      <NumberInput
                        min={1}
                        max={100}
                        value={q.weight}
                        onChange={(e) => {
                          const qs = [...editing.questions];
                          qs[i] = { ...q, weight: Number(e.target.value) };
                          setEditing({ ...editing, questions: qs });
                        }}
                      />
                    </label>
                  </div>
                  <label>
                    Giải thích
                    <textarea
                      value={q.explanation}
                      onChange={(e) => {
                        const qs = [...editing.questions];
                        qs[i] = { ...q, explanation: e.target.value };
                        setEditing({ ...editing, questions: qs });
                      }}
                    />
                  </label>
                </div>
              ),
            )}
            <button
              className="button secondary"
              onClick={() =>
                setEditing({
                  ...editing,
                  questions: [...editing.questions, blankQuestion()],
                })
              }
            >
              <Plus size={16} />
              Thêm câu thủ công
            </button>
            <div className="toolbar">
              <button
                className="button secondary"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const saved = await api(
                      editing.id
                        ? `/assessments/${editing.id}`
                        : "/assessments",
                      editing.id ? "PUT" : "POST",
                      {
                        title: editing.title,
                        classId: editing.classId,
                        durationSeconds: editing.durationSeconds,
                        questions: editing.questions,
                      },
                    );
                    setEditing({ ...editing, id: saved.id });
                    ctx.notify("Đã lưu bản nháp.", "success");
                  })
                }
              >
                Lưu bản nháp
              </button>
              <button
                className="button primary"
                disabled={busy || !editing.id}
                onClick={() =>
                  run(async () => {
                    await api(`/assessments/${editing.id}`, "PUT", {
                      title: editing.title,
                      classId: editing.classId,
                      durationSeconds: editing.durationSeconds,
                      questions: editing.questions,
                    });
                    await api(`/assessments/${editing.id}/publish`, "POST", {});
                    setEditing(null);
                    ctx.notify("Đã duyệt và xuất bản bài kiểm tra.", "success");
                  })
                }
              >
                <ShieldCheck size={16} />
                Tôi đã kiểm tra · Xuất bản
              </button>
            </div>
          </div>
        </WorkEditor>
      )}
      {!studentsOnly && tab === "sessions" && !sessionId && (
        <Section title="Các phòng kiểm tra">
          <div className="panel">
            {ctx.data.sessions?.length ? (
              <div className="table-scroll">
                <ResponsiveTable className="data-table">
                  <thead>
                    <tr>
                      <th>Phòng / mã tham gia</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ctx.data.sessions.map((s: Row) => (
                      <tr key={s.id}>
                        <td>
                          <div>
                            <strong>{s.title}</strong>
                            <small>Mã phòng {s.join_code}</small>
                          </div>
                        </td>
                        <td>{status(s.state)}</td>
                        <td>
                          <button
                            className="button secondary"
                            onClick={() => {
                              setSession(null);
                              setSessionId(s.id);
                            }}
                          >
                            Mở
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </ResponsiveTable>
              </div>
            ) : (
              <p className="muted">
                Phòng chờ được mở từ bài kiểm tra đã xuất bản.
              </p>
            )}
          </div>
        </Section>
      )}
      {sessionId && tab === "sessions" && (
        <section className="panel" style={{ marginTop: 20 }}>
          <div className="section-heading">
            <button
              className="text-button"
              onClick={() => {
                setSessionId("");
                setSession(null);
              }}
            >
              ← Danh sách phòng
            </button>
            <Badge
              tone={
                connection === "live"
                  ? "green"
                  : connection === "expired"
                    ? "red"
                    : "blue"
              }
            >
              {{
                connecting: "Đang kết nối",
                live: "Đang cập nhật trực tiếp",
                reconnecting: "Đang kết nối lại",
                expired: "Cần đăng nhập lại",
                preview: "Dữ liệu minh họa",
              }[connection] || connection}
            </Badge>
          </div>
          <h2>{session?.title || "Đang mở phòng…"}</h2>
          {session && (
            <>
              <div className="session-code">{session.join_code}</div>
              {status(session.state)}
              <p className="muted">
                {session.participants?.length || 0} học sinh đã vào phòng
              </p>
              {session.participants?.map((p: Row) => (
                <div className="list-row" key={p.student_id}>
                  <div>
                    <strong>{p.name}</strong>
                    <small>
                      {p.submitted_at ? "Đã nộp" : "Chưa nộp"} · {p.event_count}{" "}
                      sự kiện cần xem xét
                    </small>
                  </div>
                </div>
              ))}
              <div className="toolbar">
                {ctx.prototype && session.state === "WAITING_ROOM" && (
                  <button
                    className="button secondary"
                    disabled={busy || session.accepting === false}
                    onClick={() =>
                      run(async () => {
                        await api(
                          `/sessions/${sessionId}/stop-joining`,
                          "POST",
                          {},
                        );
                      })
                    }
                  >
                    {session.accepting === false
                      ? "Đã ngừng nhận người mới"
                      : "Ngừng nhận người mới"}
                  </button>
                )}
                {session.state === "WAITING_ROOM" && (
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await api(`/sessions/${sessionId}/start`, "POST", {});
                      })
                    }
                  >
                    Bắt đầu kiểm tra
                  </button>
                )}
                {session.state === "IN_PROGRESS" && (
                  <button
                    className="button danger"
                    disabled={busy}
                    onClick={() => setConfirmEnd(true)}
                  >
                    Kết thúc và thu bài ngay
                  </button>
                )}
                {session.state === "COMPLETED" && (
                  <>
                    <button
                      className="button primary"
                      disabled={busy || !!session.released_at}
                      onClick={() =>
                        run(async () => {
                          await api(
                            `/sessions/${sessionId}/release`,
                            "POST",
                            {},
                          );
                        })
                      }
                    >
                      {session.released_at ? "Đã công bố" : "Công bố kết quả"}
                    </button>
                    <button
                      className="button secondary"
                      onClick={() =>
                        ctx.preview
                          ? setSession({
                              ...session,
                              analytics: ctx.data.analytics?.[sessionId],
                            })
                          : run(async () => {
                              const analytics = await api(
                                `/sessions/${sessionId}/analytics`,
                              );
                              setSession({ ...session, analytics });
                            })
                      }
                    >
                      Xem phân tích
                    </button>
                  </>
                )}
              </div>
              {session.analytics && (
                <>
                  <Section title="Kết quả theo nội dung">
                    <div className="bars">
                      {session.analytics.knowledge.map((k: Row) => (
                        <div key={k.id}>
                          <div className="bar-heading">
                            <span>{k.title}</span>
                            <strong>{k.mastery}%</strong>
                          </div>
                          <div className="bar">
                            <span style={{ width: `${k.mastery}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </Section>
                  <Section title="Phân tích từng câu hỏi">
                    <div className="data-table-wrap">
                      <ResponsiveTable className="data-table">
                        <thead>
                          <tr>
                            <th>Câu</th>
                            <th>Nội dung</th>
                            <th>Số bài đã chấm</th>
                            <th>Trả lời đúng</th>
                            <th>Tỷ lệ đúng</th>
                          </tr>
                        </thead>
                        <tbody>
                          {session.analytics.questions?.map((q: Row) => (
                            <tr key={q.id}>
                              <td>{q.position + 1}</td>
                              <td
                                style={{ whiteSpace: "normal", minWidth: 220 }}
                              >
                                <strong>{q.stem}</strong>
                                <small
                                  style={{ display: "block", marginTop: 5 }}
                                >
                                  {q.unit_title}
                                </small>
                              </td>
                              <td>{q.submissions}</td>
                              <td>{q.correct_count}</td>
                              <td>
                                {q.correct_percentage == null
                                  ? "Chưa có bài"
                                  : `${q.correct_percentage}%`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </ResponsiveTable>
                    </div>
                  </Section>
                  <Section title="Sự kiện cần giáo viên xem xét">
                    {session.analytics.events.map((e: Row) => (
                      <div key={e.id} className="list-row">
                        <div>
                          <strong>{e.name}</strong>
                          <small>
                            {e.type} ·{" "}
                            {new Date(e.received_at).toLocaleTimeString(
                              "vi-VN",
                            )}
                          </small>
                        </div>
                      </div>
                    ))}
                    <p className="danger-note">
                      Đây là tín hiệu trình duyệt, không phải kết luận gian lận.
                    </p>
                  </Section>
                </>
              )}
            </>
          )}
        </section>
      )}
      {studentsOnly && !selected && (
        <section className="student-directory" aria-label="Danh sách học sinh">
          <div className="panel student-directory-panel">
            <div className="student-directory-toolbar">
              <label className="search-control">
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Tìm học sinh"
                  placeholder="Tìm theo tên học sinh…"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
              </label>
              {(ctx.data.classes?.length || 0) > 1 && (
                <select
                  aria-label="Lọc học sinh theo lớp"
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                >
                  <option value="">Tất cả lớp được phân công</option>
                  {ctx.data.classes?.map((c: Row) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.year_name ? ` · ${c.year_name}` : ""}
                    </option>
                  ))}
                </select>
              )}
              <span className="muted" role="status">
                {filteredStudents.length} học sinh
              </span>
            </div>
            {filteredStudents.length ? (
              filteredStudents
                .slice((studentPage - 1) * 10, studentPage * 10)
                .map((s) => (
                  <div className="list-row" key={s.id}>
                    <span className="avatar">{s.name.slice(0, 1)}</span>
                    <div>
                      <strong>{s.name}</strong>
                      {(ctx.data.classes?.length || 0) > 1 ? (
                        <small>Lớp {s.class_name}</small>
                      ) : s.student_code ? (
                        <small>Mã HS {s.student_code}</small>
                      ) : null}
                    </div>
                    <button
                      className="button secondary"
                      onClick={() =>
                        selectStudent(s.id).catch((e) => ctx.notify(e.message))
                      }
                    >
                      Xem & hỗ trợ
                      <ArrowRight size={15} />
                    </button>
                  </div>
                ))
            ) : (
              <Empty
                title={
                  studentSearch || studentClass
                    ? "Không tìm thấy học sinh phù hợp"
                    : "Chưa có học sinh trong phạm vi phân công"
                }
              >
                {studentSearch || studentClass
                  ? "Thử thay đổi từ khóa hoặc bộ lọc."
                  : undefined}
              </Empty>
            )}
            {filteredStudents.length > 10 && (
              <div className="table-footer">
                <span>
                  Trang {studentPage}/{Math.ceil(filteredStudents.length / 10)}
                </span>
                <div>
                  <button
                    className="button secondary"
                    disabled={studentPage === 1}
                    onClick={() => setStudentPage(studentPage - 1)}
                  >
                    Trước
                  </button>
                  <button
                    className="button secondary"
                    disabled={studentPage * 10 >= filteredStudents.length}
                    onClick={() => setStudentPage(studentPage + 1)}
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
      {studentsOnly && selected && !profile && (
        <section className="panel">
          <button className="text-button" onClick={backToStudents}>
            ← Danh sách học sinh
          </button>
          <Empty title="Đang đọc hồ sơ học tập…" />
        </section>
      )}
      {studentsOnly && selected && profile && (
        <section className="student-support">
          <p className="muted" role="note">
            Nháp được giữ khi chuyển màn trong tab này. Nháp chưa lưu vào hồ sơ
            học sinh; đăng xuất, tải lại hoặc đóng tab sẽ xóa nháp.
          </p>
          <button className="text-button support-back" onClick={backToStudents}>
            ← Danh sách học sinh
          </button>
          <header className="panel support-identity">
            <span className="support-avatar" aria-hidden="true">
              <Users size={28} />
            </span>
            <div>
              <h2>{profile.name}</h2>
              {students.find((s) => s.id === selected)?.username && (
                <p>{students.find((s) => s.id === selected)?.username}</p>
              )}
            </div>
          </header>
          <section
            className="panel support-evidence"
            aria-label="Bằng chứng học tập"
          >
            <h2>Bằng chứng học tập</h2>
            {!profile.mastery?.length && (
              <Empty title="Chưa có kết quả đánh giá">
                Thầy cô vẫn có thể tạo lộ trình và viết nhận xét bên dưới.
              </Empty>
            )}
            <div className="bars">
              {profile.mastery?.map((m: Row) => (
                <div key={m.unit_id}>
                  <div className="bar-heading">
                    <span>{m.title}</span>
                    <strong>
                      {m.mastery}% · {m.evidence_count} bằng chứng
                    </strong>
                  </div>
                  <div className="bar">
                    <span style={{ width: `${m.mastery}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
          <div className="support-grid">
            <div className="support-paths">
              <Section title="Lộ trình của học sinh">
                {!profile.paths?.length && (
                  <p className="muted">Chưa có lộ trình.</p>
                )}
                {profile.paths?.map((p: Row) => (
                  <div className="support-path-card" key={p.id}>
                    <div>
                      <strong>{p.summary}</strong>
                      <small>{stateNames[p.status]}</small>
                      {p.status === "REASSESSMENT" && (
                        <select
                          aria-label="Chọn phòng đánh giá lại"
                          defaultValue=""
                          onChange={(e) =>
                            run(async () => {
                              await api(`/paths/${p.id}/reassessment`, "PUT", {
                                sessionId: e.target.value,
                              });
                              ctx.notify(
                                "Đã liên kết bài kiểm tra lại đúng phạm vi.",
                                "success",
                              );
                            })
                          }
                        >
                          <option value="">Liên kết phòng đánh giá lại</option>
                          {ctx.data.sessions
                            ?.filter((s: Row) => s.state === "WAITING_ROOM")
                            .map((s: Row) => (
                              <option key={s.id} value={s.id}>
                                {s.title} · {s.join_code}
                              </option>
                            ))}
                        </select>
                      )}
                    </div>
                    {p.status === "TEACHER_REVIEW" && (
                      <div className="support-path-actions">
                        <button
                          className="button secondary"
                          disabled={busy}
                          onClick={() => {
                            setPath({
                              pathId: p.id,
                              summary: p.summary,
                              items: p.items.map((i: Row) => ({
                                lessonId: i.lesson_id,
                                unitId: i.unit_id,
                                title: i.title,
                                reason: i.reason,
                              })),
                            });
                            ctx.notify(
                              "Đã mở lộ trình trong trình soạn bên dưới.",
                              "success",
                            );
                          }}
                        >
                          Chỉnh sửa
                        </button>
                        <button
                          className="button primary"
                          disabled={busy}
                          onClick={() =>
                            run(async () => {
                              await api(`/paths/${p.id}/approve`, "POST", {});
                              await selectStudent(selected, true);
                            })
                          }
                        >
                          Duyệt & giao
                        </button>
                        <button
                          className="button secondary"
                          disabled={busy}
                          onClick={() =>
                            run(async () => {
                              await api(`/paths/${p.id}/reject`, "POST", {});
                              await selectStudent(selected, true);
                            })
                          }
                        >
                          Từ chối
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </Section>
              <Section title="Tạo lộ trình củng cố">
                <div className="toolbar">
                  <button
                    className="button secondary"
                    disabled={busy || !profile.mastery?.length}
                    onClick={() =>
                      run(async () => {
                        const proposal = await api(
                          `/students/${selected}/path-proposal`,
                          "POST",
                          {},
                        );
                        setPath({
                          ...proposal.draft,
                          artifactId: proposal.artifactId,
                        });
                        ctx.notify(
                          "Đề xuất AI cần thầy cô xem và sửa trước khi lưu, duyệt.",
                          "warning",
                        );
                      })
                    }
                  >
                    <Sparkles size={16} />
                    AI đề xuất từ bằng chứng
                  </button>
                </div>
                <label>
                  Mục tiêu
                  <textarea
                    value={path.summary}
                    disabled={busy}
                    onChange={(e) =>
                      setPath({ ...path, summary: e.target.value })
                    }
                  />
                </label>
                {path.items.map((item: Row, i: number) => (
                  <div className="question-editor" key={i}>
                    <label>
                      Bước {i + 1}
                      <input
                        value={item.title}
                        disabled={busy}
                        onChange={(e) => {
                          const items = [...path.items];
                          items[i] = { ...item, title: e.target.value };
                          setPath({ ...path, items });
                        }}
                      />
                    </label>
                    <label>
                      Nội dung
                      <select
                        value={item.unitId}
                        disabled={busy}
                        onChange={(e) => {
                          const unit = ctx.data.units.find(
                            (u: Row) => u.id === e.target.value,
                          );
                          const items = [...path.items];
                          items[i] = {
                            ...item,
                            unitId: unit?.id || "",
                            lessonId: unit?.lesson_id || "",
                          };
                          setPath({ ...path, items });
                        }}
                      >
                        <option value="">Chọn đơn vị kiến thức</option>
                        {ctx.data.units?.map((u: Row) => (
                          <option key={u.id} value={u.id}>
                            {u.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Lý do
                      <textarea
                        value={item.reason}
                        disabled={busy}
                        onChange={(e) => {
                          const items = [...path.items];
                          items[i] = { ...item, reason: e.target.value };
                          setPath({ ...path, items });
                        }}
                      />
                    </label>
                  </div>
                ))}
                <div className="toolbar">
                  <button
                    className="button secondary"
                    disabled={busy}
                    onClick={() =>
                      setPath({
                        ...path,
                        items: [
                          ...path.items,
                          { title: "", lessonId: "", unitId: "", reason: "" },
                        ],
                      })
                    }
                  >
                    <Plus size={15} />
                    Thêm bước
                  </button>
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await api(
                          path.pathId ? `/paths/${path.pathId}` : "/paths",
                          path.pathId ? "PUT" : "POST",
                          {
                            studentId: selected,
                            summary: path.summary,
                            items: path.items,
                            artifactId: path.artifactId || "",
                          },
                        );
                        ctx.supportDrafts?.clearIfUnchanged(
                          draftKey(selected),
                          "path",
                          path,
                        );
                        if (activeStudent.current === selected) {
                          setPathState({ summary: "", items: [] });
                          await selectStudent(selected, true);
                        }
                        ctx.notify(
                          "Đã lưu lộ trình ở trạng thái chờ duyệt.",
                          "success",
                        );
                      })
                    }
                  >
                    Lưu để xem xét
                  </button>
                </div>
              </Section>
            </div>
            <aside className="support-comment">
              <CommentForm
                key={selected}
                ctx={ctx}
                studentId={selected}
                onSaved={() => selectStudent(selected, true)}
              />
            </aside>
          </div>
        </section>
      )}
    </>
  );
}
function CommentForm({
  ctx,
  studentId,
  onSaved,
}: {
  ctx: Context;
  studentId: string;
  onSaved: () => Promise<void>;
}) {
  const key = supportDraftKey(
    ctx.user.schoolId,
    ctx.user.id,
    ctx.data.subject?.code || "",
    ctx.data.subject?.grade || 6,
    studentId,
  );
  const cached = ctx.supportDrafts?.get(key)?.comment;
  const [body, setBody] = useState(cached?.body || "");
  const [artifactId, setArtifactId] = useState(cached?.artifactId || "");
  const [visibility, setVisibility] = useState(
    cached?.visibility || "TEACHER_ONLY",
  );
  function remember(patch: Partial<CommentDraft>) {
    ctx.supportDrafts?.set(key, "comment", {
      body,
      artifactId,
      visibility,
      ...patch,
    });
  }
  const [saving, setSaving] = useState(false);
  const sending = useRef(false);
  return (
    <Section title="Nhận xét của giáo viên">
      {!ctx.preview && (
        <AIFeedback
          key={studentId}
          studentId={studentId}
          disabled={saving}
          onDraft={(text, id) => {
            if (sending.current) return;
            setBody(text);
            setArtifactId(id || "");
            remember({ body: text, artifactId: id || "" });
          }}
        />
      )}
      <form
        className="teacher-comment-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (sending.current) return;
          if (ctx.preview) {
            ctx.notify("Nhận xét minh họa không được lưu.", "info");
            return;
          }
          const form = e.currentTarget;
          const data = new FormData(form);
          const submittedDraft = {
            body: String(data.get("body") || ""),
            artifactId,
            visibility: String(data.get("visibility") || "TEACHER_ONLY"),
          };
          sending.current = true;
          setSaving(true);
          try {
            await api("/comments", "POST", {
              studentId,
              body: data.get("body"),
              artifactId,
              visibility: data.get("visibility"),
            });
            form.reset();
            setBody("");
            setArtifactId("");
            setVisibility("TEACHER_ONLY");
            ctx.supportDrafts?.clearIfUnchanged(key, "comment", submittedDraft);
            await onSaved();
            ctx.notify("Đã lưu nhận xét theo phạm vi hiển thị.", "success");
          } catch (err) {
            ctx.notify((err as Error).message);
          } finally {
            sending.current = false;
            setSaving(false);
          }
        }}
      >
        <label>
          Nội dung
          <textarea
            name="body"
            required
            maxLength={4000}
            disabled={saving}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              remember({ body: e.target.value });
            }}
          />
        </label>
        <label>
          Ai được xem?
          <select
            name="visibility"
            disabled={saving}
            value={visibility}
            onChange={(e) => {
              setVisibility(e.target.value);
              remember({ visibility: e.target.value });
            }}
          >
            <option value="TEACHER_ONLY">Chỉ giáo viên</option>
            <option value="STUDENT_VISIBLE">Học sinh</option>
            <option value="PARENT_VISIBLE">Phụ huynh</option>
            <option value="STUDENT_AND_PARENT_VISIBLE">
              Học sinh và phụ huynh
            </option>
          </select>
        </label>
        <div className="support-actions">
          <button className="button primary" disabled={saving}>
            {saving ? "Đang lưu nhận xét…" : "Lưu nhận xét"}
          </button>
        </div>
      </form>
    </Section>
  );
}
export function Knowledge({
  ctx,
  view = "sources",
}: {
  ctx: Context;
  view?: "sources" | "curriculum";
}) {
  const tab = view;
  const [uploading, setUploading] = useState(false);
  const [books, setBooks] = useState<Row[]>(
    ctx.preview ? ctx.data.knowledge || [] : [],
  );
  const [book, setBook] = useState<Row | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Row | null>(null);
  const [publishTarget, setPublishTarget] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  async function reload() {
    if (ctx.preview) return;
    setBooks(await api("/knowledge"));
    await ctx.reload();
  }
  useEffect(() => {
    reload().catch((e) => ctx.notify(e.message));
  }, [ctx.preview]);
  async function action(id: string, value: string) {
    if (ctx.preview) {
      ctx.notify("Bản xem giao diện không thay đổi trạng thái nguồn.", "info");
      return false;
    }
    setBusy(true);
    try {
      await api(`/knowledge/${id}/${value}`, "POST", {});
      await reload();
      if (book) setBook(await api(`/knowledge/${id}`));
      return true;
    } catch (e) {
      ctx.notify((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {!book && (
        <>
          <div className="sr-only">
            <h1>
              {tab === "curriculum" ? "Chương trình học" : "Nguồn học liệu"}
            </h1>
            {view !== "curriculum" && <p>AI chỉ sử dụng nguồn đã xuất bản.</p>}
          </div>
          <div className="page-actions">
            {tab === "sources" && (
              <button
                className="button primary"
                onClick={() => setUploading(true)}
              >
                <Upload size={17} />
                Thêm nguồn
              </button>
            )}
          </div>
          <div>
            {uploading && (
              <Modal
                title="Thêm nguồn học liệu"
                busy={busy}
                close={() => setUploading(false)}
              >
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (ctx.preview) {
                      ctx.notify(
                        "Không tải lên trong bản xem thiết kế.",
                        "info",
                      );
                      return;
                    }
                    const form = e.currentTarget;
                    setBusy(true);
                    try {
                      await api("/knowledge", "POST", new FormData(form));
                      form.reset();
                      await reload();
                      ctx.notify(
                        "Đã nhận sách. Worker sẽ xử lý và hiển thị kết quả để kiểm tra.",
                        "success",
                      );
                    } catch (err) {
                      ctx.notify((err as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <label>
                    Tên sách
                    <input
                      name="title"
                      defaultValue={ctx.data.subject?.name || ""}
                      required
                      maxLength={200}
                    />
                  </label>
                  <label>
                    Nhà xuất bản
                    <input name="publisher" required maxLength={200} />
                  </label>
                  <label>
                    Bộ sách / tên nguồn
                    <input
                      name="series"
                      required
                      maxLength={200}
                      defaultValue={
                        ctx.data.subject?.code === "TIN6" &&
                        (ctx.data.subject?.grade || 6) === 6
                          ? "Kết nối tri thức với cuộc sống"
                          : ""
                      }
                    />
                  </label>
                  <label>
                    Phiên bản / năm xuất bản
                    <input name="version" required maxLength={80} />
                  </label>
                  <label>
                    PDF sách giáo khoa (dưới 32 MB)
                    <FileInput
                      accept="application/pdf,.pdf"
                      name="file"
                      required
                    />
                  </label>
                  <button className="button primary" disabled={busy}>
                    <Upload size={17} />
                    {busy ? "Đang tải…" : "Tải lên để xử lý"}
                  </button>
                </form>
              </Modal>
            )}
            {tab === "sources" && (
              <section className="panel">
                <div className="section-heading">
                  <h2>Phiên bản sách</h2>
                  <button
                    className="text-button"
                    onClick={() => reload().catch((e) => ctx.notify(e.message))}
                  >
                    Làm mới
                  </button>
                </div>
                {books.length ? (
                  <div className="table-scroll">
                    <ResponsiveTable className="data-table">
                      <thead>
                        <tr>
                          <th>Nguồn / phiên bản</th>
                          <th>Trạng thái</th>
                          <th>Xử lý</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {books.map((b) => (
                          <tr key={b.id}>
                            <td>
                              <strong>
                                {b.title} · {b.version_label}
                              </strong>
                            </td>
                            <td>{status(b.status)}</td>
                            <td>
                              <p className="muted">
                                {b.chunk_count} đoạn · {b.book_series}
                              </p>
                              {b.error && (
                                <p className="danger-note">{b.error}</p>
                              )}
                            </td>
                            <td>
                              <div className="row-actions">
                                <button
                                  className="button secondary"
                                  onClick={() =>
                                    ctx.preview
                                      ? setBook(b)
                                      : api(`/knowledge/${b.id}`)
                                          .then(setBook)
                                          .catch((e) => ctx.notify(e.message))
                                  }
                                >
                                  Kiểm tra nội dung
                                </button>
                                {b.status === "PROCESSING_FAILED" && (
                                  <button
                                    className="button secondary"
                                    disabled={busy}
                                    onClick={() => action(b.id, "retry")}
                                  >
                                    Thử xử lý lại
                                  </button>
                                )}
                                {b.status === "READY_FOR_REVIEW" && (
                                  <button
                                    className="button primary"
                                    disabled={busy}
                                    onClick={() => setPublishTarget(b)}
                                  >
                                    Duyệt & xuất bản
                                  </button>
                                )}
                                {b.status === "PUBLISHED" && (
                                  <details className="row-more">
                                    <summary>Thao tác khác</summary>
                                    <button
                                      className="text-button danger-text"
                                      disabled={busy}
                                      onClick={() => setArchiveTarget(b)}
                                    >
                                      Lưu trữ phiên bản
                                    </button>
                                  </details>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </ResponsiveTable>
                  </div>
                ) : (
                  <Empty title="Chưa có sách được tải lên" />
                )}
              </section>
            )}
          </div>
          {tab === "curriculum" && (
            <Section title="Cấu trúc bài học">
              <div className="table-scroll">
                <ResponsiveTable className="data-table">
                  <thead>
                    <tr>
                      <th>Bài học</th>
                      <th>Chương / chủ đề</th>
                      <th>Nội dung</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(ctx.data.lessons || []).map((l: Row) => (
                      <tr key={l.id}>
                        <td>{l.title}</td>
                        <td>{l.chapter}</td>
                        <td>
                          {l.content_count ? "Đã có học liệu" : "Chờ học liệu"}
                        </td>
                      </tr>
                    ))}
                    {!ctx.data.lessons?.length && (
                      <tr>
                        <td colSpan={3}>Chưa có bài học.</td>
                      </tr>
                    )}
                  </tbody>
                </ResponsiveTable>
              </div>
              <FormLauncher title="Thêm bài học">
                <p className="muted">
                  Nhập đúng tên chương/bài và đơn vị kiến thức theo sách nguồn
                  thực tế.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (ctx.preview) {
                      ctx.notify(
                        "Bản thiết kế không chỉnh sửa chương trình.",
                        "info",
                      );
                      return;
                    }
                    const f = e.currentTarget;
                    const d = new FormData(f);
                    try {
                      await api("/curriculum", "POST", {
                        title: d.get("title"),
                        chapter: d.get("chapter"),
                        position: Number(d.get("position")),
                        units: String(d.get("units"))
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      });
                      f.reset();
                      await reload();
                      ctx.notify(
                        "Đã tạo bài học và đơn vị kiến thức.",
                        "success",
                      );
                    } catch (err) {
                      ctx.notify((err as Error).message);
                    }
                  }}
                >
                  <div className="form-two">
                    <label>
                      Chương / chủ đề
                      <input name="chapter" required />
                    </label>
                    <label>
                      Tên bài
                      <input name="title" required />
                    </label>
                  </div>
                  <label>
                    Thứ tự
                    <input name="position" type="number" min={1} required />
                  </label>
                  <label>
                    Đơn vị kiến thức (mỗi dòng một nội dung)
                    <textarea name="units" required />
                  </label>
                  <button className="button secondary">
                    <Plus size={16} />
                    Thêm bài học
                  </button>
                </form>
              </FormLauncher>
            </Section>
          )}
        </>
      )}
      {book && (
        <WorkEditor
          title={`Kiểm tra: ${book.title}`}
          busy={busy}
          close={() => setBook(null)}
        >
          <div className="panel review-list">
            {["UPLOADED", "PROCESSING_FAILED", "READY_FOR_REVIEW"].includes(
              book.status,
            ) && (
              <details>
                <summary>Chỉnh sửa thông tin nguồn trước khi xuất bản</summary>
                <form
                  style={{ marginTop: 18 }}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (ctx.preview) {
                      ctx.notify("Bản minh họa không sửa nguồn thật.", "info");
                      return;
                    }
                    setBusy(true);
                    try {
                      await api(
                        `/knowledge/${book.id}`,
                        "PUT",
                        Object.fromEntries(
                          new FormData(e.currentTarget).entries(),
                        ),
                      );
                      await reload();
                      setBook(await api(`/knowledge/${book.id}`));
                      ctx.notify("Đã cập nhật thông tin nguồn.", "success");
                    } catch (err) {
                      ctx.notify((err as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <label>
                    Tên nguồn
                    <input
                      name="title"
                      defaultValue={book.title}
                      required
                      maxLength={200}
                    />
                  </label>
                  <label>
                    Bộ sách / tên nguồn
                    <input
                      name="series"
                      defaultValue={book.book_series}
                      required
                      maxLength={200}
                    />
                  </label>
                  <div className="form-two">
                    <label>
                      Nhà xuất bản
                      <input
                        name="publisher"
                        defaultValue={book.publisher}
                        required
                        maxLength={200}
                      />
                    </label>
                    <label>
                      Phiên bản
                      <input
                        name="version"
                        defaultValue={book.version_label}
                        required
                        maxLength={80}
                      />
                    </label>
                  </div>
                  <button className="button primary" disabled={busy}>
                    Lưu thông tin nguồn
                  </button>
                </form>
              </details>
            )}
            {ctx.preview || ctx.prototype ? (
              <button
                className="button secondary"
                onClick={() =>
                  ctx.notify(
                    "PDF gốc sẽ được cung cấp sau khi nhà trường tải lên nguồn thật.",
                    "info",
                  )
                }
              >
                Mở PDF gốc để đối chiếu
              </button>
            ) : (
              <a
                className="button secondary"
                href={apiUrl(`/knowledge/${book.id}/original`)}
                target="_blank"
                rel="noreferrer"
              >
                Mở PDF gốc để đối chiếu
              </a>
            )}
            <p className="muted">
              Gán bài học cho các đoạn nội dung trước khi xuất bản.
            </p>
            {book.chunks?.map((c: Row) => (
              <div className="chunk-row" key={c.id}>
                <Badge tone="blue">
                  Trang {c.page} · Đoạn {c.position + 1}
                </Badge>
                <p className="chunk-preview">{c.content}</p>
                <select
                  aria-label={`Bài học cho đoạn ${c.position + 1}`}
                  disabled={book.status !== "READY_FOR_REVIEW"}
                  value={c.lesson_id || ""}
                  onChange={async (e) => {
                    const lessonId = e.target.value;
                    if (!lessonId) return;
                    try {
                      await api(`/chunks/${c.id}`, "PUT", { lessonId });
                      setBook(await api(`/knowledge/${book.id}`));
                    } catch (err) {
                      ctx.notify((err as Error).message);
                    }
                  }}
                >
                  <option value="">Chọn bài học</option>
                  {ctx.data.lessons?.map((l: Row) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </WorkEditor>
      )}
      {publishTarget && (
        <Modal
          title="Xuất bản học liệu?"
          busy={busy}
          close={() => setPublishTarget(null)}
        >
          <p>
            Xuất bản “{publishTarget.title}” ({publishTarget.version_label})?
            Nội dung này sẽ được dùng cho học tập và tạo câu hỏi trong phạm vi
            môn học đã chọn.
          </p>
          <div className="toolbar practice-confirm-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setPublishTarget(null)}
            >
              Quay lại
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={async () => {
                if (await action(publishTarget.id, "publish")) {
                  setPublishTarget(null);
                  ctx.notify("Đã xuất bản học liệu.", "success");
                }
              }}
            >
              Xác nhận xuất bản
            </button>
          </div>
        </Modal>
      )}
      {archiveTarget && (
        <Modal
          title="Lưu trữ phiên bản"
          busy={busy}
          close={() => setArchiveTarget(null)}
        >
          <p>
            Lưu trữ nguồn “{archiveTarget.title}”? Nguồn này sẽ không còn được
            dùng cho nội dung học tập mới.
          </p>
          <button
            className="button danger"
            disabled={busy}
            onClick={async () => {
              if (await action(archiveTarget.id, "archive"))
                setArchiveTarget(null);
            }}
          >
            Xác nhận lưu trữ
          </button>
        </Modal>
      )}
    </>
  );
}
