import { Trash2 } from "lucide-react";
import type { Row } from "../api/api";
import { ChoiceEditor } from "./ChoiceEditor";
import { normalizeShortAnswer } from "./questionResponses";
import { validChoiceQuestion } from "./choiceAnswers";
import "./StructuredResponse.css";
import "./QuestionEditor.css";

export const questionKindNames: Record<string, string> = {
  CHOICE: "Trắc nghiệm",
  TRUE_FALSE: "Đúng / Sai nhiều ý",
  SHORT_ANSWER: "Trả lời ngắn / Điền khuyết",
  MATCHING: "Ghép nối",
  ESSAY: "Tự luận",
};
export function validQuestionContent(q: Row) {
  if (!q.kind || q.kind === "CHOICE") return validChoiceQuestion(q as any);
  const text = (s: unknown) =>
    typeof s === "string" && !!s.trim() && [...s].length <= 2000;
  if (q.kind === "ESSAY")
    return !q.choices?.length && [...(q.rubric || "")].length <= 4000;
  if (q.kind === "TRUE_FALSE")
    return (
      q.statements?.length >= 2 &&
      q.statements.length <= 12 &&
      q.statements.every((p: Row) => text(p.text))
    );
  if (q.kind === "SHORT_ANSWER")
    return (
      q.acceptedAnswers?.length >= 1 &&
      q.acceptedAnswers.length <= 20 &&
      q.acceptedAnswers.every((s: string) => text(s) && [...s].length <= 500) &&
      new Set(q.acceptedAnswers.map(normalizeShortAnswer)).size ===
        q.acceptedAnswers.length
    );
  if (q.kind === "MATCHING")
    return (
      q.left?.length >= 2 &&
      q.left.length <= 26 &&
      q.choices?.length >= q.left.length &&
      q.choices.length <= 26 &&
      q.left.every(
        (p: Row) =>
          text(p.text) &&
          Number.isInteger(q.correctMatches?.[p.id]) &&
          q.correctMatches[p.id] >= 0 &&
          q.correctMatches[p.id] < q.choices.length,
      ) &&
      q.choices.every(text) &&
      new Set(q.choices.map((s: string) => s.trim())).size ===
        q.choices.length &&
      new Set(q.left.map((p: Row) => q.correctMatches[p.id])).size ===
        q.left.length
    );
  return false;
}
export function QuestionEditor({
  question: q,
  update,
  allowEssay = false,
}: {
  question: Row;
  update: (patch: Row) => void;
  allowEssay?: boolean;
}) {
  const kind = q.kind || "CHOICE";
  function changeKind(next: string) {
    const reset: Row = {
      kind: next,
      choices: [],
      correct: 0,
      correctAnswers: [],
      multiple: false,
      statements: [],
      acceptedAnswers: [],
      left: [],
      correctMatches: {},
      rubric: "",
    };
    if (next === "CHOICE") reset.choices = ["", ""];
    if (next === "TRUE_FALSE")
      reset.statements = [
        { id: "a", text: "", correct: true },
        { id: "b", text: "", correct: false },
      ];
    if (next === "SHORT_ANSWER") reset.acceptedAnswers = [""];
    if (next === "MATCHING") {
      reset.left = [
        { id: "a", text: "" },
        { id: "b", text: "" },
      ];
      reset.choices = ["", ""];
      reset.correctMatches = { a: 0, b: 1 };
    }
    update(reset);
  }
  return (
    <div className={`structured-question-editor kind-${kind.toLowerCase()}`}>
      <label>
        Dạng câu hỏi
        <select value={kind} onChange={(e) => changeKind(e.target.value)}>
          {Object.entries(questionKindNames)
            .filter(([v]) => v !== "ESSAY" || allowEssay || kind === "ESSAY")
            .map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
        </select>
      </label>
      {kind === "CHOICE" && (
        <ChoiceEditor question={q} update={update} showPoints={allowEssay} />
      )}
      {kind === "ESSAY" && (
        <>
          <p className="question-editor-rule">
            Giáo viên chấm và quyết định điểm.{" "}
            {allowEssay
              ? "AI đối chiếu ý nghĩa bài làm với đáp án tham chiếu để gợi ý điểm."
              : "Chọn phạm vi Kiểm tra để dùng câu tự luận."}
          </p>
          <label className="essay-reference-answer">
            Đáp án tham chiếu <small>Không bắt buộc khi chấm tay</small>
            <textarea
              rows={4}
              maxLength={4000}
              value={q.rubric || ""}
              placeholder="Nhập đáp án hoặc các ý cần đạt. Thầy cô có thể bổ sung điểm từng ý…"
              onChange={(e) => update({ rubric: e.target.value })}
            />
          </label>
        </>
      )}
      {kind === "TRUE_FALSE" && (
        <>
          <p className="question-editor-rule">
            {allowEssay
              ? "Điểm chia đều cho từng ý trả lời đúng."
              : "Câu trả lời đúng khi tất cả các ý đều đúng."}
          </p>
          {q.statements.map((p: Row, i: number) => (
            <section className="panel" key={p.id}>
              <label>
                Ý {i + 1}
                <textarea
                  value={p.text}
                  maxLength={2000}
                  onChange={(e) =>
                    update({
                      statements: q.statements.map((v: Row, j: number) =>
                        j === i ? { ...v, text: e.target.value } : v,
                      ),
                    })
                  }
                />
              </label>
              <div className="toolbar">
                <label>
                  Đáp án
                  <select
                    value={String(p.correct)}
                    onChange={(e) =>
                      update({
                        statements: q.statements.map((v: Row, j: number) =>
                          j === i
                            ? { ...v, correct: e.target.value === "true" }
                            : v,
                        ),
                      })
                    }
                  >
                    <option value="true">Đúng</option>
                    <option value="false">Sai</option>
                  </select>
                </label>
                <button
                  type="button"
                  className="text-button danger-text"
                  disabled={q.statements.length <= 2}
                  onClick={() =>
                    update({
                      statements: q.statements.filter(
                        (_: Row, j: number) => j !== i,
                      ),
                    })
                  }
                >
                  Bỏ ý {i + 1}
                </button>
              </div>
            </section>
          ))}
          <div className="toolbar practice-confirm-actions">
            <button
              type="button"
              className="button secondary"
              disabled={q.statements.length >= 12}
              onClick={() =>
                update({
                  statements: [
                    ...q.statements,
                    { id: crypto.randomUUID(), text: "", correct: true },
                  ],
                })
              }
            >
              Thêm ý
            </button>
          </div>
        </>
      )}
      {kind === "SHORT_ANSWER" && (
        <>
          <p className="question-editor-rule">
            Chấp nhận các đáp án dưới đây, bỏ khác biệt chữ hoa và khoảng trắng
            thừa, vẫn phân biệt dấu tiếng Việt.
          </p>
          {q.acceptedAnswers.map((s: string, i: number) => (
            <section className="panel" key={i}>
              <label>
                Đáp án chấp nhận {i + 1}
                <input
                  value={s}
                  maxLength={500}
                  onChange={(e) =>
                    update({
                      acceptedAnswers: q.acceptedAnswers.map(
                        (v: string, j: number) =>
                          j === i ? e.target.value : v,
                      ),
                    })
                  }
                />
              </label>
              <div className="toolbar practice-confirm-actions">
                <button
                  type="button"
                  className="text-button danger-text"
                  disabled={q.acceptedAnswers.length <= 1}
                  onClick={() =>
                    update({
                      acceptedAnswers: q.acceptedAnswers.filter(
                        (_: string, j: number) => j !== i,
                      ),
                    })
                  }
                >
                  Bỏ đáp án {i + 1}
                </button>
              </div>
            </section>
          ))}
          <div className="toolbar practice-confirm-actions">
            <button
              type="button"
              className="button secondary"
              disabled={q.acceptedAnswers.length >= 20}
              onClick={() =>
                update({ acceptedAnswers: [...q.acceptedAnswers, ""] })
              }
            >
              Thêm đáp án chấp nhận
            </button>
          </div>
        </>
      )}
      {kind === "MATCHING" && (
        <>
          <p className="question-editor-rule">
            {allowEssay
              ? "Điểm chia đều cho từng cặp nối đúng."
              : "Câu trả lời đúng khi ghép đúng tất cả các cặp."}{" "}
            Mỗi đáp án đúng chỉ dùng cho một vế trái.
          </p>
          <div className="matching-editor-columns">
            <section className="matching-editor-side">
              <h4>Phương án bên phải</h4>
              {q.choices.map((s: string, i: number) => (
                <label key={i}>
                  Phương án {String.fromCharCode(65 + i)}
                  <input
                    value={s}
                    maxLength={2000}
                    onChange={(e) =>
                      update({
                        choices: q.choices.map((v: string, j: number) =>
                          j === i ? e.target.value : v,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <div className="toolbar practice-confirm-actions">
                <button
                  type="button"
                  className="button secondary"
                  disabled={q.choices.length >= 26}
                  onClick={() => update({ choices: [...q.choices, ""] })}
                >
                  Thêm phương án
                </button>
              </div>
            </section>
            <section className="matching-editor-side">
              <h4>Vế trái và cặp đúng</h4>
              {q.left.map((p: Row, i: number) => (
                <section className="panel" key={p.id}>
                  <label>
                    Vế trái {i + 1}
                    <textarea
                      value={p.text}
                      maxLength={2000}
                      onChange={(e) =>
                        update({
                          left: q.left.map((v: Row, j: number) =>
                            j === i ? { ...v, text: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    Nối với
                    <select
                      value={q.correctMatches?.[p.id] ?? ""}
                      onChange={(e) => {
                        const matches = { ...q.correctMatches };
                        if (e.target.value === "") delete matches[p.id];
                        else matches[p.id] = Number(e.target.value);
                        update({ correctMatches: matches });
                      }}
                    >
                      <option value="">Chọn cặp đúng</option>
                      {q.choices.map((s: string, j: number) => (
                        <option value={j} key={j}>
                          {String.fromCharCode(65 + j)}.{" "}
                          {s || "Chưa nhập nội dung"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="toolbar practice-confirm-actions">
                    <button
                      type="button"
                      className="text-button danger-text"
                      aria-label={`Bỏ vế trái ${i + 1}`}
                      title={`Bỏ vế trái ${i + 1}`}
                      disabled={q.left.length <= 2}
                      onClick={() => {
                        const matches = { ...q.correctMatches };
                        delete matches[p.id];
                        update({
                          left: q.left.filter((_: Row, j: number) => i !== j),
                          correctMatches: matches,
                        });
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </section>
              ))}
              <div className="toolbar practice-confirm-actions">
                <button
                  type="button"
                  className="button secondary"
                  disabled={q.left.length >= 26}
                  onClick={() =>
                    update({
                      left: [...q.left, { id: crypto.randomUUID(), text: "" }],
                      ...(q.left.length === q.choices.length
                        ? { choices: [...q.choices, ""] }
                        : {}),
                    })
                  }
                >
                  Thêm vế trái
                </button>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
