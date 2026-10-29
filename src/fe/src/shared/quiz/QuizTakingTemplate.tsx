import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUp,
  ChevronDown,
  Grid2X2,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { Modal, Empty } from "../ui/components";
import { isMultipleChoice } from "./choiceAnswers";
import {
  answeredQuestions,
  isStructured,
  type StructuredQuestion,
  type QuestionResponse,
} from "./questionResponses";
import { StructuredResponse } from "./StructuredResponse";
import {
  AssistantMascot,
  PracticeAssistant,
} from "../../features/assistant/PracticeAssistant";
import {
  QuestionActions,
  QuestionNavigation,
  QuestionStepControls,
} from "./QuestionNavigation";

export type QuizKind = "practice" | "exam" | "mini" | "path" | "self-study";
type Question = StructuredQuestion;

// Presentation only: callers retain timing, permissions, persistence, grading and submission rules.
export function QuizTakingTemplate({
  kind,
  questions,
  index,
  answers,
  flags,
  onQuestionChange,
  onAnswer,
  onClear,
  onFlag,
  disabled = false,
  summary,
  submitAction,
  saveStatus,
  monitoringEnabled = false,
  assistantAvailable = true,
  assistantLockedMessage,
  answerFeedback,
  answerState,
  assistantContent,
  deliveryId,
  selections = {},
  onSelections,
  responses = {},
  onResponse,
  onResponseCommit,
}: {
  kind: QuizKind;
  questions: Question[];
  index: number;
  answers: Record<string, number>;
  flags: Record<string, boolean>;
  onQuestionChange: (index: number) => void;
  onAnswer: (id: string, choice: number) => void;
  onClear?: () => void;
  onFlag: () => void;
  disabled?: boolean;
  summary: ReactNode;
  submitAction: ReactNode;
  saveStatus?: ReactNode;
  monitoringEnabled?: boolean;
  assistantAvailable?: boolean;
  assistantLockedMessage?: string;
  answerFeedback?: ReactNode;
  answerState?: "correct" | "incorrect";
  assistantContent?: ReactNode;
  deliveryId?: string;
  selections?: Record<string, number[]>;
  onSelections?: (id: string, choices: number[]) => void;
  responses?: Record<string, QuestionResponse>;
  onResponse?: (id: string, response: QuestionResponse) => void;
  onResponseCommit?: (id: string, response: QuestionResponse) => void;
}) {
  const [mapOpen, setMapOpen] = useState(false);
  const questionPanel = useRef<HTMLElement>(null),
    questionScroll = useRef<HTMLDivElement>(null),
    assistant = useRef<HTMLElement>(null);
  const question = questions[index];
  const answered = answeredQuestions(answers, selections, responses);
  const locked = kind === "exam";
  const scrollTo = (element: HTMLElement | null) =>
    element?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  useEffect(() => {
    questionScroll.current?.scrollTo({ top: 0 });
  }, [index]);
  function selectQuestion(next: number) {
    onQuestionChange(next);
    setMapOpen(false);
    if (window.matchMedia("(max-width: 900px)").matches)
      scrollTo(questionPanel.current);
  }
  if (!question) return <Empty title="Chưa có câu hỏi" />;
  const questionMap = (
    <QuestionNavigation
      questions={questions}
      answers={answered}
      flags={flags}
      index={index}
      showControls={false}
      onChange={selectQuestion}
    />
  );
  return (
    <div className="quiz-taking-template" data-quiz-kind={kind}>
      <div className="quiz-layout">
        <section className="panel quiz-questions" ref={questionPanel}>
          <div className="quiz-summary">{summary}</div>
          <QuestionActions
            answered={answered[question.id] !== undefined}
            flagged={!!flags[question.id]}
            onClear={onClear}
            onFlag={onFlag}
            disabled={disabled}
          />
          <div className="quiz-question-scroll" ref={questionScroll}>
            <fieldset
              className="quiz-question"
              data-answer-state={
                kind === "practice" && assistantAvailable
                  ? answerState
                  : undefined
              }
              key={question.id}
              disabled={disabled}
            >
              <legend>
                <span>
                  Câu {index + 1} / {questions.length}
                </span>
                {question.stem}
              </legend>
              {isMultipleChoice(question) && (
                <p className="quiz-choice-instruction">
                  Chọn tất cả đáp án đúng.
                </p>
              )}
              {isStructured(question) ? (
                <StructuredResponse
                  question={question}
                  value={responses[question.id]}
                  disabled={disabled}
                  onChange={(r) => onResponse?.(question.id, r)}
                  onCommit={(r) => onResponseCommit?.(question.id, r)}
                />
              ) : (
                question.choices.map((choice, i) => (
                  <label
                    className={`quiz-choice ${(isMultipleChoice(question) ? selections[question.id]?.includes(i) : answers[question.id] === i) ? "selected" : ""}`}
                    key={i}
                  >
                    <input
                      type={isMultipleChoice(question) ? "checkbox" : "radio"}
                      name={`quiz-${question.id}`}
                      checked={
                        isMultipleChoice(question)
                          ? !!selections[question.id]?.includes(i)
                          : answers[question.id] === i
                      }
                      onChange={(e) =>
                        isMultipleChoice(question)
                          ? onSelections?.(
                              question.id,
                              e.target.checked
                                ? [...(selections[question.id] || []), i].sort(
                                    (a, b) => a - b,
                                  )
                                : (selections[question.id] || []).filter(
                                    (v) => v !== i,
                                  ),
                            )
                          : onAnswer(question.id, i)
                      }
                    />
                    <span>{String.fromCharCode(65 + i)}</span>
                    {choice}
                  </label>
                ))
              )}
            </fieldset>
            {kind === "practice" && assistantAvailable && answerFeedback}
          </div>
          <div className="practice-question-actions">
            {submitAction}
            <QuestionStepControls
              index={index}
              total={questions.length}
              onChange={selectQuestion}
            />
          </div>
        </section>
        <aside className="panel quiz-helper practice-side">
          <div className="practice-question-map">
            <h2>Các câu hỏi</h2>
            {questionMap}
          </div>
          {saveStatus && <div className="quiz-save-region">{saveStatus}</div>}
          {locked && monitoringEnabled && (
            <details className="exam-monitoring-info">
              <summary>
                <ShieldCheck size={20} aria-hidden="true" />
                <span>
                  <strong>Giám sát phòng kiểm tra</strong>
                  <small>Ghi nhận chuyển tab và kết nối</small>
                </span>
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <p>
                Chuyển tab và gián đoạn kết nối được ghi nhận để giáo viên xem
                xét. Đây không phải kết luận gian lận.
              </p>
            </details>
          )}
          {locked || !assistantAvailable ? (
            <section
              className="practice-chat assistant-locked"
              ref={assistant}
              aria-label="Trợ lí AI đã khóa"
            >
              <header className="practice-chat-heading">
                <AssistantMascot />
                <div>
                  <h2>Trợ lí AI</h2>
                  <small>
                    <LockKeyhole size={13} />{" "}
                    {locked || assistantLockedMessage
                      ? "Tạm khóa trong bài kiểm tra"
                      : "Chưa sẵn sàng"}
                  </small>
                </div>
              </header>
              <div className="assistant-encouragement">
                <p>
                  {locked
                    ? "Bạn cứ bình tĩnh, đọc kỹ câu hỏi nhé. Mình sẽ hỗ trợ bạn sau khi kết thúc bài kiểm tra!"
                    : assistantLockedMessage ||
                      "Bạn hãy tự thử sức với câu hỏi này nhé."}
                </p>
              </div>
              {!locked && (
                <div className="practice-chat-composer locked-composer">
                  <LockKeyhole size={17} />
                  <span>
                    {assistantLockedMessage
                      ? "Trợ lí AI tạm khóa"
                      : "Trợ lí AI chưa được kết nối"}
                  </span>
                </div>
              )}
            </section>
          ) : assistantContent ? (
            <section className="practice-assistant-content" ref={assistant}>
              {assistantContent}
            </section>
          ) : (
            <PracticeAssistant
              deliveryId={deliveryId}
              question={question}
              questionNumber={index + 1}
              sectionRef={assistant}
            />
          )}
        </aside>
      </div>
      <nav
        className="mobile-study-jumps"
        aria-label="Chuyển nhanh trong bài ôn"
      >
        <button onClick={() => scrollTo(questionPanel.current)}>
          <ArrowUp size={18} />
          Câu hỏi
        </button>
        <button onClick={() => setMapOpen(true)} aria-haspopup="dialog">
          <Grid2X2 size={18} />
          Lưới câu
        </button>
        <button onClick={() => scrollTo(assistant.current)}>
          <MessageCircle size={18} />
          {locked ? "Động viên" : "Trợ lí AI"}
        </button>
      </nav>
      {mapOpen && (
        <Modal title="Các câu hỏi" close={() => setMapOpen(false)}>
          <div className="mobile-question-picker">{questionMap}</div>
        </Modal>
      )}
    </div>
  );
}
