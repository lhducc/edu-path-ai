import { useEffect, useRef, useState, type Ref } from "react";
import { Send } from "lucide-react";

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
  respond,
  sectionRef,
}: {
  context: string;
  contextId: string;
  welcome: string;
  placeholder: string;
  suggestion?: string;
  respond: (text: string) => Promise<AssistantReply>;
  sectionRef?: Ref<HTMLElement>;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const sending = useRef(false),
    feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    feed.current?.scrollTo({
      top: feed.current.scrollHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [messages, busy]);
  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const sentContext = context;
    try {
      const reply = await respond(trimmed);
      if (!reply.text?.trim())
        throw Error("Chưa nhận được phản hồi. Bạn thử gửi lại nhé.");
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
          {!messages.length && suggestion && (
            <button
              type="button"
              className="chat-suggestion"
              disabled={busy}
              onClick={() => send(suggestion)}
            >
              {suggestion}
            </button>
          )}
        </div>
        {messages.map((message, i) => (
          <div key={i} className={`practice-chat-message ${message.role}`}>
            {message.role === "assistant" && <AssistantMascot />}
            <div>
              <small>
                {message.role === "user" ? "Bạn" : "Trợ lí AI"} ·{" "}
                {message.context}
              </small>
              <p>{message.text}</p>
              {!!message.sources?.length && (
                <div className="citations">
                  {message.sources.map((source, n) => (
                    <span key={source.id || n}>
                      {source.title}
                      {source.page ? ` · Trang ${source.page}` : ""}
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
            disabled={busy}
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
            disabled={busy || !draft.trim()}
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
}: {
  question: { id: string; stem: string };
  questionNumber: number;
  sectionRef?: Ref<HTMLElement>;
}) {
  return (
    <AssistantChat
      contextId={question.id}
      context={`Cùng bạn học · Đang xem câu ${questionNumber}`}
      welcome="Chào bạn! Mình ở đây để cùng bạn tìm cách làm. Bạn đang vướng ở đâu?"
      placeholder="Bạn muốn hỏi gì về câu này?"
      suggestion="Gợi ý từng bước"
      sectionRef={sectionRef}
      respond={async () => {
        // shortcut: local practice demonstration; replace with approved scoped AI context before provider integration.
        return {
          text: `Mình đang cùng bạn xem câu ${questionNumber}: “${question.stem}”\nBạn thử xác định từ khóa chính và nói vì sao bạn nghiêng về một phương án nhé. Mình sẽ cùng bạn đi từng bước.`,
        };
      }}
    />
  );
}
