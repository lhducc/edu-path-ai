import type { Row } from "../api/api";
import { correctChoices, isMultipleChoice } from "./choiceAnswers";
import { Trash2 } from "lucide-react";

export function ChoiceEditor({
  question: q,
  update,
  showPoints = true,
}: {
  question: Row;
  showPoints?: boolean;
  update: (patch: Row) => void;
}) {
  const multiple = isMultipleChoice(q),
    keys = correctChoices(q);
  function remove(index: number) {
    const choices = q.choices.filter((_: string, i: number) => i !== index);
    const next = keys
      .filter((i) => i !== index)
      .map((i) => (i > index ? i - 1 : i));
    update({
      choices,
      correct: next[0] ?? -1,
      correctAnswers: multiple ? next : [],
    });
  }
  return (
    <div className="choice-editor">
      <label>
        Dạng trắc nghiệm
        <select
          value={multiple ? "MULTIPLE" : "SINGLE"}
          onChange={(e) => {
            const multi = e.target.value === "MULTIPLE";
            update({
              multiple: multi,
              correct: keys[0] ?? -1,
              correctAnswers: multi ? keys : [],
            });
          }}
        >
          <option value="SINGLE">Một đáp án đúng</option>
          <option value="MULTIPLE">Nhiều đáp án đúng</option>
        </select>
      </label>
      <p>
        {multiple
          ? `Đánh dấu tất cả đáp án đúng. Học sinh phải chọn đủ và không chọn thừa${showPoints ? " để có điểm" : " để câu trả lời được tính đúng"}.`
          : "Đánh dấu một đáp án đúng."}{" "}
        · {q.choices.length} phương án
      </p>
      {q.choices.map((choice: string, i: number) => (
        <div
          className={`choice-editor-row ${keys.includes(i) ? "is-correct" : ""}`}
          key={i}
        >
          <label className="choice-editor-key" title="Đánh dấu đáp án đúng">
            <input
              type={multiple ? "checkbox" : "radio"}
              name={`correct-${q.id}`}
              checked={keys.includes(i)}
              onChange={(e) => {
                const next = multiple
                  ? e.target.checked
                    ? [...keys, i].sort((a, b) => a - b)
                    : keys.filter((v) => v !== i)
                  : [i];
                update({
                  correct: next[0] ?? -1,
                  correctAnswers: multiple ? next : [],
                });
              }}
            />
            <span aria-hidden="true">{String.fromCharCode(65 + i)}</span>
            <span className="sr-only">
              Đáp án đúng {String.fromCharCode(65 + i)}
            </span>
          </label>
          <label className="choice-editor-content">
            <span className="sr-only">
              Phương án {String.fromCharCode(65 + i)}
            </span>
            <textarea
              rows={1}
              value={choice}
              maxLength={2000}
              onChange={(e) =>
                update({
                  choices: q.choices.map((c: string, j: number) =>
                    j === i ? e.target.value : c,
                  ),
                })
              }
            />
          </label>
          <button
            type="button"
            className="icon-button danger-text"
            aria-label={`Bỏ phương án ${String.fromCharCode(65 + i)}`}
            title={`Bỏ phương án ${String.fromCharCode(65 + i)}`}
            disabled={q.choices.length <= 2}
            onClick={() => remove(i)}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="button secondary"
        disabled={q.choices.length >= 26}
        onClick={() => update({ choices: [...q.choices, ""] })}
      >
        Thêm phương án
      </button>
    </div>
  );
}
