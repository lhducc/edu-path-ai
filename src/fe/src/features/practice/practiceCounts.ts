import type { Row } from "../../shared/api/api";
import {
  responseOutcome,
  type StructuredQuestion,
} from "../../shared/quiz/questionResponses";

export function practiceCounts(attempt: Row) {
  if (
    [attempt.correctCount, attempt.wrongCount, attempt.unansweredCount].every(
      Number.isInteger,
    )
  )
    return {
      correctCount: attempt.correctCount as number,
      wrongCount: attempt.wrongCount as number,
      unansweredCount: attempt.unansweredCount as number,
    };
  if (
    attempt.questions?.length &&
    (attempt.answers || attempt.selections || attempt.responses)
  ) {
    let correctCount = 0,
      wrongCount = 0,
      unansweredCount = 0;
    for (const question of attempt.questions as StructuredQuestion[]) {
      const outcome = responseOutcome(
        question,
        attempt.answers?.[question.id],
        attempt.selections?.[question.id],
        attempt.responses?.[question.id],
      );
      if (outcome === "CORRECT") correctCount++;
      else if (outcome === "UNANSWERED") unansweredCount++;
      else wrongCount++;
    }
    return { correctCount, wrongCount, unansweredCount };
  }
  // Legacy score stores a count of correct questions, never weighted points.
  const correctCount = Number(attempt.score || 0),
    unansweredCount = Number(attempt.unansweredCount || 0);
  return {
    correctCount,
    wrongCount: Math.max(
      0,
      Number(attempt.total || 0) - correctCount - unansweredCount,
    ),
    unansweredCount,
  };
}
export function practiceCountLabel(attempt: Row) {
  const counts = practiceCounts(attempt);
  return `${counts.correctCount} đúng · ${counts.wrongCount} sai · ${counts.unansweredCount} chưa trả lời`;
}
