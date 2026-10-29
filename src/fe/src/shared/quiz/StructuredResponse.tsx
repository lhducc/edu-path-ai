import type { QuestionResponse, StructuredQuestion } from "./questionResponses";
import "./StructuredResponse.css";

export function StructuredResponse({
  question: q,
  value = {},
  onChange,
  onCommit,
  disabled = false,
}: {
  question: StructuredQuestion;
  value?: QuestionResponse;
  onChange: (r: QuestionResponse) => void;
  onCommit?: (r: QuestionResponse) => void;
  disabled?: boolean;
}) {
  if (q.kind === "TRUE_FALSE")
    return (
      <div className="structured-responses">
        {q.statements?.map((p, i) => (
          <div className="statement-response" key={p.id}>
            <p>
              <span className="response-part-number">
                {String.fromCharCode(97 + i)}
              </span>
              {p.text}
            </p>
            <div role="group" aria-label={`Ý ${i + 1}: ${p.text}`}>
              {[true, false].map((v) => (
                <label
                  className={value.statements?.[p.id] === v ? "selected" : ""}
                  key={String(v)}
                >
                  <input
                    type="radio"
                    name={`${q.id}-${p.id}`}
                    checked={value.statements?.[p.id] === v}
                    disabled={disabled}
                    onChange={() => {
                      const next = {
                        statements: { ...value.statements, [p.id]: v },
                      };
                      onChange(next);
                      onCommit?.(next);
                    }}
                  />
                  {v ? "Đúng" : "Sai"}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  if (q.kind === "MATCHING")
    return (
      <div className="structured-responses matching-responses">
        <p className="quiz-choice-instruction">
          Chọn nội dung phù hợp với từng ý.
        </p>
        {q.left?.map((p, i) => (
          <label className="matching-response" key={p.id}>
            <span>
              <span className="response-part-number">{i + 1}</span>
              {p.text}
            </span>
            <select
              aria-label={`Ghép ${p.text}`}
              disabled={disabled}
              value={value.matches?.[p.id] ?? ""}
              onChange={(e) => {
                const matches = { ...value.matches };
                if (e.target.value === "") delete matches[p.id];
                else matches[p.id] = Number(e.target.value);
                onChange({ matches });
                onCommit?.({ matches });
              }}
            >
              <option value="">Chọn đáp án</option>
              {q.choices.map((c, j) => (
                <option value={j} key={j}>
                  {String.fromCharCode(65 + j)}. {c}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    );
  return (
    <label className="text-response">
      <span>
        {q.kind === "ESSAY" ? "Bài làm của em" : "Câu trả lời của em"}
      </span>
      <textarea
        rows={q.kind === "ESSAY" ? 7 : 3}
        maxLength={q.kind === "ESSAY" ? 10000 : 2000}
        value={value.text || ""}
        disabled={disabled}
        onChange={(e) => onChange({ text: e.target.value })}
        onBlur={(e) => onCommit?.({ text: e.target.value })}
        placeholder={
          q.kind === "ESSAY" ? "Trình bày bài làm…" : "Nhập câu trả lời…"
        }
      />
    </label>
  );
}
