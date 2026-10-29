import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { api, type Row } from "../../shared/api/api";
import { LearningText } from "../assistant/LearningText";
import "./PracticeExplanation.css";

export function TeacherExplanationEditor({
  question,
  onChange,
}: {
  question: Row;
  onChange: (text: string, origin: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [draft, setDraft] = useState<{ signature: string; text: string } | null>(
      null,
    ),
    [error, setError] = useState("");
  const signature = JSON.stringify([
    question.id,
    question.stem,
    question.choices,
    question.correct,
    question.correctAnswers,
    question.unitId,
    question.kind,
    question.statements,
    question.acceptedAnswers,
    question.left,
    question.correctMatches,
    question.rubric,
  ]);
  const latest = useRef(signature);
  latest.current = signature;
  useEffect(() => {
    setDraft(null);
    setError("");
  }, [signature]);
  async function generate() {
    const requested = signature;
    setBusy(true);
    setError("");
    setDraft(null);
    try {
      const reply = await api<Row>("/question-explanations/draft", "POST", {
        question: {
          stem: question.stem,
          choices: question.choices,
          correct: question.correct,
          correctAnswers: question.correctAnswers,
          kind: question.kind,
          statements: question.statements,
          acceptedAnswers: question.acceptedAnswers,
          left: question.left,
          correctMatches: question.correctMatches,
          rubric: question.rubric,
          unitId: question.unitId,
          weight: question.weight || 1,
          difficulty: question.difficulty || "EASY",
        },
      });
      if (latest.current === requested)
        setDraft({ signature: requested, text: reply.text });
    } catch (error) {
      if (latest.current === requested) setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="teacher-explanation-editor">
      <div className="teacher-explanation-heading">
        <label>
          Giải thích <span>Không bắt buộc</span>
          <textarea
            aria-label="Giải thích không bắt buộc"
            value={question.explanation || ""}
            maxLength={4000}
            placeholder="Thầy cô có thể tự viết hoặc để trống."
            onChange={(e) =>
              onChange(e.target.value, question.explanationOrigin || "MANUAL")
            }
          />
        </label>
      </div>
      <button
        type="button"
        className="text-button"
        disabled={busy || !question.unitId || !question.stem?.trim()}
        onClick={() => void generate()}
      >
        <Sparkles size={16} />
        {busy ? "AI đang tạo gợi ý…" : "Nhờ AI gợi ý giải thích"}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {draft?.signature === signature && (
        <section className="teacher-explanation-draft">
          <strong>Gợi ý AI · Chưa áp dụng</strong>
          <LearningText text={draft.text} />
          <div className="toolbar">
            <button
              type="button"
              className="button secondary"
              onClick={() => setDraft(null)}
            >
              Bỏ qua
            </button>
            <button
              type="button"
              className="button primary"
              onClick={() => {
                onChange(draft.text, "AI_ASSISTED");
                setDraft(null);
              }}
            >
              Dùng giải thích này
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
