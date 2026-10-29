import { NumberInput } from "../../shared/ui/NumberInput";
import { useEffect, useRef, useState } from "react";
import { ClipboardCheck, FileText, Sparkles } from "lucide-react";
import { api, type Row } from "../../shared/api/api";
import { Badge, Empty, Modal, WorkEditor } from "../../shared/ui/components";
import { pointsLabel } from "../../shared/quiz/questionPoints";
import "./EssayGrading.css";

export function EssayGrading({
  sessionId,
  close,
}: {
  sessionId: string;
  close: () => void;
}) {
  const [data, setData] = useState<Row | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [studentId, setStudent] = useState(""),
    [qid, setQuestion] = useState(""),
    [score, setScore] = useState(""),
    [comment, setComment] = useState("");
  const [query, setQuery] = useState(""),
    [onlyPending, setOnlyPending] = useState(true),
    [textFilter, setTextFilter] = useState("ALL"),
    [shortLimit, setShortLimit] = useState(20);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [savedMessage, setSavedMessage] = useState("");
  const [suggestion, setSuggestion] = useState<Row | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestionError, setSuggestionError] = useState("");
  const [acceptedSuggestion, setAcceptedSuggestion] = useState("");
  const suggestionVersion = useRef(0);
  const mounted = useRef(true);
  const loadVersion = useRef(0);
  async function load() {
    const version = ++loadVersion.current;
    try {
      const next = await api<Row>(`/sessions/${sessionId}/grading`);
      if (!mounted.current || version !== loadVersion.current) return;
      setData(next);
      setStudent((old) => old || next.students[0]?.student_id || "");
      setQuestion((old) => old || next.questions[0]?.id || "");
      setError("");
    } catch (e) {
      if (mounted.current) setError((e as Error).message);
    }
  }
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
      suggestionVersion.current++;
    };
  }, [sessionId]);
  const student = data?.students.find((s: Row) => s.student_id === studentId),
    question = data?.questions.find((q: Row) => q.id === qid);
  const grade = data?.grades.find(
    (g: Row) => g.student_id === studentId && g.question_id === qid,
  );
  const answer = (sid: string) =>
    data?.answers.find(
      (a: Row) => a.student_id === sid && a.question_id === qid,
    )?.response?.text || "";
  const baseline = JSON.stringify([
    grade?.score === undefined ? "" : String(grade.score),
    grade?.comment || "",
  ]);
  const dirty =
    JSON.stringify([score, comment]) !== baseline || !!acceptedSuggestion;
  useEffect(() => {
    setScore(grade?.score === undefined ? "" : String(grade.score));
    setComment(grade?.comment || "");
    setError("");
    setSuggestion(null);
    setSuggestionError("");
    setSuggesting(false);
    setAcceptedSuggestion("");
    suggestionVersion.current++;
  }, [studentId, qid, grade?.revision]);
  useEffect(() => setSavedMessage(""), [studentId, qid]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function request(action: () => void) {
    if (busy) return;
    if (dirty) setPendingAction(() => action);
    else action();
  }
  const students =
    data?.students.filter((s: Row) => {
      if (s.student_id === studentId) return true;
      const text = answer(s.student_id).trim(),
        length = [...text].length;
      return (
        (!onlyPending || s.pending_count > 0) &&
        `${s.name} ${s.username}`
          .toLocaleLowerCase("vi")
          .includes(query.toLocaleLowerCase("vi")) &&
        (textFilter === "ALL" ||
          (textFilter === "BLANK"
            ? !length
            : length > 0 && length < shortLimit))
      );
    }) || [];
  async function save() {
    if (busy || !question || !student || !score.trim()) return;
    setBusy(true);
    setError("");
    setSavedMessage("");
    try {
      await api(
        `/sessions/${sessionId}/essay-grades/${studentId}/${qid}`,
        "PUT",
        {
          score: Number(score),
          comment,
          revision: grade?.revision || 0,
          suggestionId: acceptedSuggestion || undefined,
        },
      );
      const next = await api<Row>(`/sessions/${sessionId}/grading`);
      if (mounted.current) {
        setData(next);
        setSavedMessage("Đã lưu điểm và nhận xét.");
      }
    } catch (e) {
      if (mounted.current) setError((e as Error).message);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  async function draft() {
    if (suggesting || busy || !question || !student || data?.published) return;
    const version = ++suggestionVersion.current;
    setSuggesting(true);
    setSuggestionError("");
    try {
      const next = await api<Row>(
        `/sessions/${sessionId}/essay-suggestions/${studentId}/${qid}`,
        "POST",
        {},
      );
      if (mounted.current && version === suggestionVersion.current)
        setSuggestion(next);
    } catch (e) {
      if (mounted.current && version === suggestionVersion.current)
        setSuggestionError((e as Error).message);
    } finally {
      if (mounted.current && version === suggestionVersion.current)
        setSuggesting(false);
    }
  }
  function acceptSuggestion() {
    if (!suggestion || !question || !student) return;
    request(() => {
      setScore(String(suggestion.suggestion.score));
      const draft = suggestion.suggestion;
      setComment(
        [
          draft.reason,
          ...draft.achieved.map((s: string) => `Đã đạt: ${s}`),
          ...draft.missing.map((s: string) => `Cần bổ sung: ${s}`),
        ]
          .join("\n")
          .slice(0, 4000),
      );
      setAcceptedSuggestion(suggestion.artifactId);
      setSavedMessage("");
    });
  }
  const valid =
    score.trim() !== "" &&
    Number.isFinite(Number(score)) &&
    Number(score) >= 0 &&
    Number(score) <= Number(question?.weight) &&
    Math.abs(Number(score) * 10000 - Math.round(Number(score) * 10000)) <
      0.000001;
  return (
    <WorkEditor
      title="Chấm tự luận"
      close={() => request(close)}
      busy={busy}
      closeLabel="Quay lại phiên"
    >
      {!data ? (
        error ? (
          <div role="alert">
            <p>{error}</p>
            <button className="button secondary" onClick={() => void load()}>
              Thử lại
            </button>
          </div>
        ) : (
          <p role="status">Đang tải bài chấm…</p>
        )
      ) : !data.questions.length ? (
        <Empty title="Phiên này không có câu tự luận" />
      ) : (
        <>
          <header className="essay-grading-heading">
            <span className="essay-grading-icon">
              <ClipboardCheck size={25} />
            </span>
            <div>
              <h3>{data.title}</h3>
              <p>
                {data.students.length} bài đã thu ·{" "}
                {data.students.reduce(
                  (n: number, s: Row) => n + Number(s.pending_count || 0),
                  0,
                )}{" "}
                câu chờ chấm
              </p>
            </div>
            <Badge tone={data.published ? "green" : "blue"}>
              {data.published
                ? "Đã công bố"
                : data.state === "COMPLETED"
                  ? "Đã chấm xong"
                  : "Đang chấm"}
            </Badge>
          </header>
          <div className="essay-grading-controls">
            <label>
              Tìm học sinh
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tên hoặc mã học sinh…"
              />
            </label>
            <label>
              Bài làm
              <select
                value={textFilter}
                onChange={(e) => setTextFilter(e.target.value)}
              >
                <option value="ALL">Tất cả bài làm</option>
                <option value="BLANK">Bỏ trống</option>
                <option value="SHORT">Ít chữ</option>
              </select>
            </label>
            {textFilter === "SHORT" && (
              <label>
                Ít hơn bao nhiêu ký tự
                <NumberInput
                  min={1}
                  max={500}
                  value={shortLimit}
                  onChange={(e) =>
                    setShortLimit(
                      Math.max(1, Math.min(500, Number(e.target.value) || 1)),
                    )
                  }
                />
              </label>
            )}
            <label className="confirmation-label">
              <input
                type="checkbox"
                checked={onlyPending}
                onChange={(e) => setOnlyPending(e.target.checked)}
              />
              Chỉ hiện bài còn chờ chấm
            </label>
          </div>
          <div className="essay-grading-selectors">
            <label>
              Học sinh
              <select
                disabled={busy}
                value={studentId}
                onChange={(e) => {
                  const id = e.target.value;
                  request(() => setStudent(id));
                }}
              >
                {students.map((s: Row) => (
                  <option value={s.student_id} key={s.student_id}>
                    {s.name} · {s.pending_count} câu chờ chấm
                  </option>
                ))}
              </select>
            </label>
            <label>
              Câu tự luận
              <select
                disabled={busy}
                value={qid}
                onChange={(e) => {
                  const id = e.target.value;
                  request(() => setQuestion(id));
                }}
              >
                {data.questions.map((q: Row) => (
                  <option value={q.id} key={q.id}>
                    Câu {q.position + 1} · {pointsLabel(q.weight)} điểm
                  </option>
                ))}
              </select>
            </label>
          </div>
          {question && student ? (
            <div className="essay-grading-grid">
              <section className="panel essay-student-answer">
                <div className="card-heading">
                  <h3>
                    <FileText size={20} />
                    Bài làm của {student.name}
                  </h3>
                  <Badge tone={grade ? "green" : "amber"}>
                    {grade ? "Đã chấm" : "Chờ chấm"}
                  </Badge>
                </div>
                <h4>{question.stem}</h4>
                {answer(studentId).trim() ? (
                  <p className="essay-answer-text">{answer(studentId)}</p>
                ) : (
                  <div className="essay-answer-empty">
                    Học sinh chưa viết câu trả lời.
                  </div>
                )}
                <small>{[...answer(studentId).trim()].length} ký tự</small>
                {question.rubric && (
                  <div className="essay-rubric">
                    <strong>Đáp án tham chiếu của thầy cô</strong>
                    <p>{question.rubric}</p>
                  </div>
                )}
              </section>
              <section className="panel essay-grade-form">
                <h3>Điểm và nhận xét</h3>
                {Number(student.auto_max_score) > 0 ? (
                  <p>
                    Phần tự chấm:{" "}
                    <strong>
                      {pointsLabel(Number(student.auto_score))}/
                      {pointsLabel(Number(student.auto_max_score))}
                    </strong>
                  </p>
                ) : (
                  <p>Bài toàn tự luận</p>
                )}
                <label>
                  Điểm câu này{" "}
                  <span className="muted">
                    Tối đa {pointsLabel(question.weight)}
                  </span>
                  <NumberInput
                    aria-label="Điểm tự luận"
                    disabled={busy || data.published}
                    min={0}
                    max={question.weight}
                    step={0.0001}
                    value={score}
                    onChange={(e) => {
                      setScore(e.target.value);
                      setSavedMessage("");
                    }}
                    placeholder="Chưa chấm"
                  />
                </label>
                <label>
                  Nhận xét
                  <textarea
                    rows={5}
                    disabled={busy || data.published}
                    maxLength={4000}
                    value={comment}
                    onChange={(e) => {
                      setComment(e.target.value);
                      setSavedMessage("");
                    }}
                    placeholder="Nhận xét cho học sinh…"
                  />
                </label>
                {!data.published && (
                  <section
                    className="essay-ai-draft"
                    aria-label="Gợi ý chấm của AI"
                  >
                    <div className="card-heading">
                      <strong>
                        <Sparkles size={18} /> AI gợi ý chấm
                      </strong>
                      <button
                        className="button secondary"
                        disabled={
                          busy || suggesting || !question.rubric?.trim()
                        }
                        onClick={() => void draft()}
                      >
                        {suggesting
                          ? "Đang đối chiếu…"
                          : suggestion
                            ? "Tạo lại gợi ý"
                            : "Nhờ AI gợi ý"}
                      </button>
                    </div>
                    {!question.rubric?.trim() && (
                      <p>Câu này chưa có đáp án tham chiếu. Thầy cô chấm tay.</p>
                    )}
                    {suggestionError && (
                      <p className="form-error" role="alert">
                        {suggestionError}
                      </p>
                    )}
                    {suggestion && (
                      <>
                        <Badge tone="blue">Gợi ý · Chưa lưu điểm</Badge>
                        <p>
                          <strong>
                            {pointsLabel(suggestion.suggestion.score)}/
                            {pointsLabel(question.weight)} điểm
                          </strong>
                        </p>
                        <p>{suggestion.suggestion.reason}</p>
                        {!!suggestion.suggestion.achieved.length && (
                          <div>
                            <strong>Ý đã đạt</strong>
                            <ul>
                              {suggestion.suggestion.achieved.map(
                                (s: string, i: number) => (
                                  <li key={i}>{s}</li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}
                        {!!suggestion.suggestion.missing.length && (
                          <div>
                            <strong>Ý thiếu hoặc chưa đúng</strong>
                            <ul>
                              {suggestion.suggestion.missing.map(
                                (s: string, i: number) => (
                                  <li key={i}>{s}</li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}
                        <div className="essay-ai-actions">
                          <button
                            className="button secondary"
                            disabled={busy}
                            onClick={acceptSuggestion}
                          >
                            Điền gợi ý vào ô chấm
                          </button>
                        </div>
                      </>
                    )}
                  </section>
                )}
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                    <button
                      className="text-button"
                      onClick={() => request(() => void load())}
                    >
                      Tải lại điểm
                    </button>
                  </p>
                )}
                {savedMessage && (
                  <p className="essay-saved" role="status">
                    {savedMessage}
                  </p>
                )}
                <div className="toolbar essay-grading-actions">
                  <button
                    className="button primary"
                    disabled={busy || data.published || !valid || !dirty}
                    onClick={() => void save()}
                  >
                    {busy ? "Đang lưu…" : "Lưu điểm"}
                  </button>
                </div>
                {grade && <small>Phiên bản chấm {grade.revision}</small>}
              </section>
            </div>
          ) : (
            <Empty title="Chưa có bài đã thu để chấm" />
          )}
        </>
      )}
      {pendingAction && (
        <Modal
          title="Điểm đang sửa chưa được lưu"
          close={() => setPendingAction(null)}
        >
          <p>
            Giữ lại để tiếp tục chấm, hoặc bỏ thay đổi trước khi thực hiện thao
            tác.
          </p>
          <div className="toolbar practice-confirm-actions">
            <button
              className="button secondary"
              onClick={() => {
                setScore(grade?.score === undefined ? "" : String(grade.score));
                setComment(grade?.comment || "");
                setAcceptedSuggestion("");
                pendingAction();
                setPendingAction(null);
              }}
            >
              Bỏ thay đổi
            </button>
            <button
              className="button primary"
              onClick={() => setPendingAction(null)}
            >
              Tiếp tục chấm
            </button>
          </div>
        </Modal>
      )}
    </WorkEditor>
  );
}
