import { correctChoices } from "./choiceAnswers";
import type { StructuredQuestion, QuestionResponse } from "./questionResponses";

export function ResponseReview({
  question: q,
  response: r,
  answer,
  selections = [],
  correct = false,
  answerKeyOnly = false,
}: {
  question: StructuredQuestion;
  response?: QuestionResponse;
  answer?: number;
  selections?: number[];
  correct?: boolean;
  answerKeyOnly?: boolean;
}) {
  const selection = (text: string, key: string) => (
    <div className="review-selection" key={key}>
      <small>{key}</small>
      <p>{text || "Chưa trả lời"}</p>
    </div>
  );
  if (q.kind === "TRUE_FALSE")
    return (
      <>
        {q.statements?.map((p) => (
          <div
            className={`review-selection ${answerKeyOnly ? "correct" : ""}`}
            key={p.id}
          >
            <strong>{p.text}</strong>
            <p>
              {!answerKeyOnly && (
                <>
                  Em chọn:{" "}
                  {r?.statements?.[p.id] === undefined
                    ? "Chưa trả lời"
                    : r.statements[p.id]
                      ? "Đúng"
                      : "Sai"}{" "}
                  ·{" "}
                </>
              )}
              Đáp án: <strong>{p.correct ? "Đúng" : "Sai"}</strong>
            </p>
          </div>
        ))}
      </>
    );
  if (q.kind === "MATCHING")
    return (
      <>
        {q.left?.map((p) => (
          <div
            className={`review-selection ${answerKeyOnly ? "correct" : ""}`}
            key={p.id}
          >
            <strong>{p.text}</strong>
            {!answerKeyOnly && (
              <p>
                Em chọn: {q.choices[r?.matches?.[p.id] ?? -1] || "Chưa trả lời"}
              </p>
            )}
            <p>
              Đáp án:{" "}
              <strong>{q.choices[q.correctMatches?.[p.id] ?? -1]}</strong>
            </p>
          </div>
        ))}
      </>
    );
  if (q.kind === "SHORT_ANSWER" || q.kind === "ESSAY")
    return (
      <>
        {!answerKeyOnly && selection(r?.text || "", "Bài làm của em")}
        {q.kind === "SHORT_ANSWER" &&
          !correct &&
          selection(q.acceptedAnswers?.join("; ") || "", "Đáp án chấp nhận")}
      </>
    );
  return (
    <>
      {selection(
        (selections.length ? selections : answer === undefined ? [] : [answer])
          .map((i) => q.choices[i])
          .join("; "),
        correct ? "Em đã chọn đúng" : "Lựa chọn của em",
      )}
      {!correct && (
        <div className="review-selection correct">
          <small>Đáp án đúng</small>
          <p>
            {correctChoices(q)
              .map((i) => q.choices[i])
              .join("; ")}
          </p>
        </div>
      )}
    </>
  );
}
