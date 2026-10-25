import { ArrowLeft, Check, CircleHelp, X } from "lucide-react";
import type { Row } from "../../shared/api/api";
import "./StudentExamResult.css";

export type ExamResult = {
  total: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  questions: {
    id: string;
    position: number;
    stem: string;
    outcome: "CORRECT" | "INCORRECT" | "UNANSWERED";
  }[];
};

const outcomes = {
  CORRECT: { label: "Đúng", tone: "green", icon: Check },
  INCORRECT: { label: "Sai", tone: "red", icon: X },
  UNANSWERED: { label: "Chưa trả lời", tone: "gray", icon: CircleHelp },
};

export function StudentExamResult({
  session,
  onBack,
}: {
  session: Row & { result: ExamResult };
  onBack: () => void;
}) {
  const result = session.result;
  const max = Number(session.max_score);
  const score = Number(session.score);
  const score10 =
    max > 0 && Number.isFinite(score)
      ? Number(((score / max) * 10).toFixed(2)).toLocaleString("vi-VN")
      : "—";
  return (
    <section className="student-exam-report" aria-label="Báo cáo bài kiểm tra">
      <button className="text-button" onClick={onBack}>
        <ArrowLeft size={18} /> Tiến bộ của em
      </button>
      <header className="panel student-exam-report-heading">
        <div>
          <span className="badge blue">Giáo viên đã công bố</span>
          <h1>{session.title}</h1>
          <p>{result.total} câu hỏi</p>
        </div>
        <div className="student-exam-report-score">
          <span>Điểm bài kiểm tra</span>
          <strong>
            {score10}
            <small>/10</small>
          </strong>
          <small>
            Điểm gốc: {session.score}/{session.max_score}
          </small>
        </div>
      </header>
      <dl className="student-exam-report-counts">
        <div className="panel">
          <dt>
            <Check size={19} />
            Đúng
          </dt>
          <dd>{result.correct_count}</dd>
        </div>
        <div className="panel">
          <dt>
            <X size={19} />
            Sai
          </dt>
          <dd>{result.incorrect_count}</dd>
        </div>
        <div className="panel">
          <dt>
            <CircleHelp size={19} />
            Chưa trả lời
          </dt>
          <dd>{result.unanswered_count}</dd>
        </div>
      </dl>
      <section className="panel student-exam-report-questions">
        <h2>Kết quả từng câu</h2>
        <p>
          Thứ tự câu theo đề em đã làm. Báo cáo không hiển thị đáp án đúng hoặc
          lời giải.
        </p>
        <ol>
          {result.questions.map((q) => {
            const status = outcomes[q.outcome];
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
              </li>
            );
          })}
        </ol>
      </section>
    </section>
  );
}
