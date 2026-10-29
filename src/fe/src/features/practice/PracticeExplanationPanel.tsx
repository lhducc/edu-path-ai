import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, MessageCircle } from "lucide-react";
import { api, type Row } from "../../shared/api/api";
import {
  AssistantMascot,
  PracticeAssistant,
} from "../assistant/PracticeAssistant";
import { QuestionExplanation } from "../../shared/quiz/QuestionExplanation";
import "./PracticeExplanation.css";

export function PracticeExplanationPanel({
  runId,
  deliveryId,
  question,
  number,
  initialExplanation,
}: {
  runId: string;
  deliveryId: string;
  question: { id: string; stem: string };
  number: number;
  initialExplanation?: { text: string; source: string };
}) {
  const [opened, setOpened] = useState<Record<string, Row>>(() =>
    initialExplanation ? { [question.id]: initialExplanation } : {},
  );
  const [openingChat, setOpeningChat] = useState(false);
  const [chatFor, setChatFor] = useState<string | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const result = opened[question.id];
  async function explain() {
    const id = question.id;
    if (opened[id]?.loading || opened[id]?.text) return;
    setOpened((old) => ({ ...old, [id]: { loading: true } }));
    try {
      const reply = await api<Row>(
        `/practice-runs/${runId}/explanation`,
        "POST",
        { questionId: id },
      );
      if (mounted.current)
        setOpened((old) => ({ ...old, [id]: { ...reply, recorded: true } }));
    } catch (error) {
      if (mounted.current)
        setOpened((old) => ({
          ...old,
          [id]: { error: (error as Error).message },
        }));
    }
  }
  if (chatFor === question.id && result?.text)
    return (
      <div className="practice-explanation-stage">
        <button
          className="text-button practice-explanation-back"
          onClick={() => setChatFor(null)}
        >
          <ArrowLeft size={16} />
          Quay lại giải thích
        </button>
        <PracticeAssistant
          key={`${runId}:${question.id}`}
          question={question}
          questionNumber={number}
          deliveryId={deliveryId}
          runId={runId}
          initialExplanation={result.text}
        />
      </div>
    );
  return (
    <section
      className="practice-chat practice-explanation"
      aria-label="AI giải thích"
    >
      {result?.text && (
        <header className="practice-chat-heading">
          <AssistantMascot />
          <div>
            <h2>AI giải thích</h2>
            <small>Cùng em hiểu câu {number}</small>
          </div>
        </header>
      )}
      <div className="practice-explanation-body">
        {result?.text ? (
          <>
            <span className="practice-explanation-source">
              {result.source === "TEACHER"
                ? "Giải thích của giáo viên"
                : result.source === "TEACHER_REVIEWED_AI"
                  ? "AI hỗ trợ · Giáo viên đã duyệt"
                  : "Giải thích do AI tạo"}
            </span>
            <QuestionExplanation text={result.text} animate />
          </>
        ) : (
          <>
            <button
              className="practice-explain-trigger"
              aria-label="AI giải thích"
              aria-busy={!!result?.loading}
              onClick={() => void explain()}
              disabled={result?.loading}
            >
              <AssistantMascot />
              <span>
                <strong>
                  {result?.loading ? "Đang mở giải thích…" : "AI giải thích"}
                </strong>
                <small>Cùng em hiểu rõ câu {number}</small>
              </span>
              <ChevronRight size={19} />
            </button>
            {result?.error && (
              <p className="form-error" role="alert">
                {result.error}
              </p>
            )}
          </>
        )}
      </div>
      {result?.text && (
        <footer className="practice-explanation-footer">
          <p>Vẫn còn chỗ chưa rõ?</p>
          <button
            className="button secondary"
            disabled={openingChat}
            onClick={async () => {
              if (result.recorded) {
                setChatFor(question.id);
                return;
              }
              const id = question.id;
              setOpeningChat(true);
              try {
                const reply = await api<Row>(
                  `/practice-runs/${runId}/explanation`,
                  "POST",
                  { questionId: id },
                );
                if (mounted.current) {
                  setOpened((old) => ({
                    ...old,
                    [id]: { ...reply, recorded: true },
                  }));
                  setChatFor(id);
                }
              } catch (error) {
                if (mounted.current)
                  setOpened((old) => ({
                    ...old,
                    [id]: { ...old[id], error: (error as Error).message },
                  }));
              } finally {
                if (mounted.current) setOpeningChat(false);
              }
            }}
          >
            <MessageCircle size={17} />
            Mình vẫn chưa hiểu
          </button>
          {result.error && (
            <p className="form-error" role="alert">
              {result.error}
            </p>
          )}
        </footer>
      )}
    </section>
  );
}
