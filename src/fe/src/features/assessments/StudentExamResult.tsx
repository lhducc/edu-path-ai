import { Check, CircleHelp, ClipboardCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Row } from "../../shared/api/api";
import { Modal } from "../../shared/ui/components";
import "./StudentExamResult.css";
import { QuestionExplanation } from "../../shared/quiz/QuestionExplanation";
import { ResponseReview } from "../../shared/quiz/ResponseReview";
import type { StructuredQuestion } from "../../shared/quiz/questionResponses";

export type ExamResult = {
  total: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  partial_count?: number;
  pending_count?: number;
  questions: {
    id: string;
    position: number;
    stem: string;
    outcome: "CORRECT" | "INCORRECT" | "UNANSWERED" | "PARTIAL" | "PENDING";
  }[];
};

const outcomes = {
  CORRECT: { label: "Đúng", tone: "green", icon: Check },
  INCORRECT: { label: "Sai", tone: "red", icon: X },
  UNANSWERED: { label: "Chưa trả lời", tone: "gray", icon: CircleHelp },
  PARTIAL: { label: "Đúng một phần", tone: "amber", icon: CircleHelp },
  PENDING: { label: "Chờ giáo viên chấm", tone: "blue", icon: CircleHelp },
};

export function StudentExamResult({
  session,
}: {
  session: Row & { result: ExamResult };
}) {
  const result = session.result;
  const pending = Number(session.pending_count || result.pending_count || 0);
  const max = Number(pending ? session.auto_max_score : session.max_score);
  const score = Number(pending ? session.auto_score : session.score);
  const hasEssay =
    session.auto_max_score !== undefined &&
    Number(session.auto_max_score) < Number(session.max_score);
  const score10 =
    max > 0 && Number.isFinite(score)
      ? Number(
          (pending ? score : (score / max) * 10).toFixed(2),
        ).toLocaleString("vi-VN")
      : "—";
  return (
    <section className="student-exam-report" aria-label="Báo cáo bài kiểm tra">
      <header className="student-exam-report-heading">
        <div>
          <span className="student-result-heading-icon" aria-hidden="true">
            <ClipboardCheck size={25} />
          </span>
          <span className="badge blue">
            {pending
              ? "Chờ giáo viên chấm"
              : session.released_at
                ? "Giáo viên đã công bố"
                : "Đã nộp bài"}
          </span>
          <h3>{session.title}</h3>
          <p>{result.total} câu hỏi</p>
        </div>
        <div className="student-exam-report-score">
          <span>
            {session.released_at
              ? "Điểm bài kiểm tra"
              : !pending && hasEssay
                ? "Điểm đã chấm"
                : "Điểm phần tự chấm"}
          </span>
          <div
            className="student-exam-score-ring"
            style={{
              background: `conic-gradient(#14a7df ${max > 0 ? Math.min(100, Math.max(0, (score / max) * 100)) : 0}%,#dceef7 0)`,
            }}
          >
            <strong>
              {score10}
              {max > 0 && (
                <small>/{pending ? max.toLocaleString("vi-VN") : 10}</small>
              )}
            </strong>
          </div>
        </div>
      </header>
      <dl className="student-exam-report-counts">
        {!!pending && (
          <div className="student-result-metric is-pending">
            <dt>
              <CircleHelp size={19} />
              Chờ giáo viên chấm
            </dt>
            <dd>{pending}</dd>
          </div>
        )}
        {!!result.partial_count && (
          <div className="student-result-metric is-partial">
            <dt>
              <CircleHelp size={19} />
              Đúng một phần
            </dt>
            <dd>{result.partial_count}</dd>
          </div>
        )}
        <div className="student-result-metric is-correct">
          <dt>
            <Check size={19} />
            Đúng
          </dt>
          <dd>{result.correct_count}</dd>
        </div>
        <div className="student-result-metric is-incorrect">
          <dt>
            <X size={19} />
            Sai
          </dt>
          <dd>{result.incorrect_count}</dd>
        </div>
        <div className="student-result-metric is-unanswered">
          <dt>
            <CircleHelp size={19} />
            Chưa trả lời
          </dt>
          <dd>{result.unanswered_count}</dd>
        </div>
      </dl>
      {!!session.review_released_at && (
        <section className="panel student-exam-report-questions">
          <h2>Kết quả từng câu</h2>
          <ol>
            {result.questions.map((q) => {
              const status = outcomes[q.outcome];
              const detail = session.review?.find(
                (item: Row) => item.id === q.id,
              );
              return (
                <li key={q.id}>
                  <div>
                    <span className="student-exam-report-number">
                      Câu {q.position + 1}
                    </span>
                    <h3>{q.stem}</h3>
                  </div>
                  <span className={`badge ${status.tone}`}>
                    <status.icon size={16} aria-hidden="true" />
                    {status.label}
                  </span>
                  {detail && (
                    <div className="student-exam-review-detail">
                      <ResponseReview
                        question={
                          {
                            ...detail,
                            correct: detail.correctChoices?.[0],
                            correctAnswers:
                              detail.correctChoices?.length > 1
                                ? detail.correctChoices
                                : undefined,
                            multiple: detail.correctChoices?.length > 1,
                          } as StructuredQuestion
                        }
                        response={detail.response}
                        selections={detail.selectedChoices}
                        correct={q.outcome === "CORRECT"}
                      />
                      {detail.kind === "ESSAY" && (
                        <div className="review-selection correct">
                          <small>Giáo viên đã chấm</small>
                          <p>
                            {Number(detail.earned).toLocaleString("vi-VN")}/
                            {Number(detail.possible).toLocaleString("vi-VN")}{" "}
                            điểm
                          </p>
                          {detail.teacherComment && (
                            <p>{detail.teacherComment}</p>
                          )}
                        </div>
                      )}
                      {detail.explanation && (
                        <QuestionExplanation text={detail.explanation} />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </section>
  );
}

export function StudentExamResultModal({
  sessionId,
  session,
  close,
}: {
  sessionId?: string;
  session?: Row & { result: ExamResult };
  close: () => void;
}) {
  const [loaded, setLoaded] = useState<(Row & { result: ExamResult }) | null>(
      null,
    ),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (session) return;
    let current = true;
    setLoaded(null);
    setError("");
    if (sessionId)
      api<Row & { result: ExamResult }>(`/sessions/${sessionId}`)
        .then((data) => {
          if (current) setLoaded(data);
        })
        .catch((e) => {
          if (current) setError(e.message);
        });
    return () => {
      current = false;
    };
  }, [sessionId, session, retry]);
  const data = session || loaded;
  return (
    <Modal
      title="Kết quả kiểm tra"
      close={close}
      footer={
        <button className="button primary" onClick={close}>
          Đóng
        </button>
      }
    >
      <div className="student-exam-result-modal">
        {error ? (
          <div role="alert">
            <p>{error}</p>
            <button
              className="button secondary"
              onClick={() => setRetry((n) => n + 1)}
            >
              Thử lại
            </button>
          </div>
        ) : !data ? (
          <p role="status">Đang tải kết quả…</p>
        ) : data.result ? (
          <StudentExamResult session={data} />
        ) : (
          <p>Chưa có kết quả để hiển thị.</p>
        )}
      </div>
    </Modal>
  );
}
