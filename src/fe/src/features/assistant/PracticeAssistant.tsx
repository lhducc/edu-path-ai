import { useEffect, useRef, useState, type Ref } from "react";
import { Send } from "lucide-react";
import { LearningText } from "./LearningText";
import { api, isPrototype } from "../../shared/api/api";

export function AssistantMascot() {
  return (
    <svg
      className="assistant-mascot"
      viewBox="0 0 64 64"
      role="img"
      aria-label="Mascot robot EduPath"
    >
      <rect width="64" height="64" rx="20" fill="#e1f6ff" />
      <path
        d="M32 17v-5"
        stroke="#069fcd"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M32 13c-1-7 5-8 8-8 0 6-3 9-8 8" fill="#ffcb64" />
      <rect x="10" y="27" width="6" height="13" rx="3" fill="#45bfdf" />
      <rect x="48" y="27" width="6" height="13" rx="3" fill="#45bfdf" />
      <rect
        x="15"
        y="18"
        width="34"
        height="30"
        rx="12"
        fill="white"
        stroke="#079dcc"
        strokeWidth="2"
      />
      <rect x="20" y="25" width="24" height="15" rx="7" fill="#164966" />
      <path
        d="M25 31h2m10 0h2"
        stroke="#65e1ff"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M29 35q3 3 6 0"
        fill="none"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M22 51q5-2 10 1 5-3 10-1v7q-5-2-10 0-5-2-10 0z"
        fill="white"
        stroke="#079dcc"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M32 52v6" stroke="#079dcc" strokeWidth="2" />
    </svg>
  );
}

export type AssistantReply = {
  text: string;
  conversationId?: string;
  solutionUnlocked?: boolean;
  sources?: { id?: string; title: string; page?: number }[];
};
type Message = {
  role: "user" | "assistant";
  text: string;
  context: string;
  contextId: string;
  sources?: AssistantReply["sources"];
};
export function AssistantChat({
  context,
  contextId,
  welcome,
  placeholder,
  suggestion,
  suggestions,
  disabled = false,
  respond,
  sectionRef,
}: {
  context: string;
  contextId: string;
  welcome: string;
  placeholder: string;
  suggestion?: string;
  suggestions?: string[];
  disabled?: boolean;
  respond: (
    text: string,
    options?: { conversationId?: string; mode: string },
  ) => Promise<AssistantReply>;
  sectionRef?: Ref<HTMLElement>;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const sending = useRef(false),
    feed = useRef<HTMLDivElement>(null);
  const conversations = useRef<
    Record<string, { id?: string; unlocked?: boolean }>
  >({});
  const unlocked = !!conversations.current[contextId]?.unlocked;
  useEffect(() => {
    feed.current?.scrollTo({
      top: feed.current.scrollHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [messages, busy]);
  async function send(text: string, mode = "HINT") {
    const trimmed = text.trim();
    if (!trimmed || sending.current || disabled) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const sentContext = context;
    try {
      const reply = await respond(trimmed, {
        conversationId: conversations.current[contextId]?.id,
        mode,
      });
      if (!reply.text?.trim())
        throw Error("Chưa nhận được phản hồi. Bạn thử gửi lại nhé.");
      conversations.current[contextId] = {
        id: reply.conversationId,
        unlocked: reply.solutionUnlocked,
      };
      setMessages((previous) => [
        ...previous,
        { role: "user", text: trimmed, context: sentContext, contextId },
        {
          role: "assistant",
          text: reply.text,
          context: sentContext,
          contextId,
          sources: reply.sources,
        },
      ]);
      setDraft("");
    } catch (e) {
      setDraft(trimmed);
      setError((e as Error).message);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="practice-chat" aria-label="Trợ lí AI" ref={sectionRef}>
      <header className="practice-chat-heading">
        <AssistantMascot />
        <div>
          <h2>Trợ lí AI</h2>
          <small>{context}</small>
        </div>
      </header>
      <div
        className="practice-chat-feed"
        ref={feed}
        role="log"
        aria-label="Hội thoại học tập"
        aria-live="polite"
        aria-relevant="additions"
      >
        <div className="chat-welcome">
          <p>{welcome}</p>
          {!messages.length &&
            (suggestions || (suggestion ? [suggestion] : [])).map((prompt) => (
              <button
                type="button"
                className="chat-suggestion"
                key={prompt}
                disabled={busy || disabled}
                onClick={() => send(prompt)}
              >
                {prompt}
              </button>
            ))}
        </div>
        {messages.map((message, i) => (
          <div key={i} className={`practice-chat-message ${message.role}`}>
            {message.role === "assistant" && <AssistantMascot />}
            <div>
              <small>
                {message.role === "user" ? "Bạn" : "Trợ lí AI"} ·{" "}
                {message.context}
              </small>
              <LearningText text={message.text} />
              {!!message.sources?.length && (
                <div className="citations">
                  {message.sources
                    .filter(
                      (source, n, all) =>
                        all.findIndex(
                          (s) =>
                            s.title === source.title && s.page === source.page,
                        ) === n,
                    )
                    .map((source, n) => (
                      <span key={source.id || n}>
                        {source.title}
                        {source.page &&
                        !source.title
                          .toLowerCase()
                          .includes(`trang ${source.page}`)
                          ? ` · Trang ${source.page}`
                          : ""}
                      </span>
                    ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <p role="status" className="assistant-pending">
            Mình đang tìm hiểu…
          </p>
        )}
      </div>
      <form
        className="practice-chat-composer"
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
      >
        {unlocked && (
          <button
            type="button"
            className="text-button"
            disabled={busy || disabled}
            onClick={() =>
              void send(
                draft.trim() ||
                  "Mình muốn xem lời giải từng bước cho phần vừa hỏi.",
                "SOLUTION",
              )
            }
          >
            Xem lời giải từng bước
          </button>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="chat-input-row">
          <textarea
            aria-label="Tin nhắn cho Trợ lí AI"
            placeholder={placeholder}
            rows={2}
            maxLength={1500}
            value={draft}
            disabled={busy || disabled}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                void send(draft);
              }
            }}
          />
          <button
            className="button primary"
            aria-label="Gửi tin nhắn"
            disabled={busy || disabled || !draft.trim()}
          >
            <Send size={19} />
          </button>
        </div>
      </form>
    </section>
  );
}
export function PracticeAssistant({
  question,
  questionNumber,
  sectionRef,
  deliveryId,
  runId,
  initialExplanation,
}: {
  question: { id: string; stem: string };
  questionNumber: number;
  sectionRef?: Ref<HTMLElement>;
  deliveryId?: string;
  runId?: string;
  initialExplanation?: string;
}) {
  return (
    <AssistantChat
      contextId={question.id}
      context={`Cùng bạn học · Đang xem câu ${questionNumber}`}
      welcome={
        initialExplanation
          ? `${initialExplanation}\nEm chưa rõ chỗ nào? Mình sẽ cùng em làm rõ nhé.`
          : "Chào bạn! Mình ở đây để cùng bạn tìm cách làm. Bạn đang vướng ở đâu?"
      }
      placeholder="Bạn muốn hỏi gì về câu này?"
      suggestion={initialExplanation ? undefined : "Gợi ý từng bước"}
      sectionRef={sectionRef}
      respond={async (message, options) => {
        if (!isPrototype()) {
          const reply = await api("/assistant", "POST", {
            message,
            deliveryId,
            runId,
            questionId: question.id,
            ...options,
          });
          return {
            text: reply.answer,
            sources: reply.sources,
            conversationId: reply.conversationId,
            solutionUnlocked: reply.solutionUnlocked,
          };
        }
        return {
          text: `Mình đang cùng bạn xem câu ${questionNumber}: “${question.stem}”\nBạn thử xác định từ khóa chính và nói vì sao bạn nghiêng về một phương án nhé. Mình sẽ cùng bạn đi từng bước.`,
        };
      }}
    />
  );
}
