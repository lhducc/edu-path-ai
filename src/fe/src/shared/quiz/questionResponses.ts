import {
  answeredChoices,
  matchesChoices,
  type ChoiceQuestion,
} from "./choiceAnswers";

export type QuestionResponse = {
  statements?: Record<string, boolean>;
  matches?: Record<string, number>;
  text?: string;
};
export type StructuredQuestion = ChoiceQuestion & {
  id: string;
  stem: string;
  choices: string[];
  kind?: "CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER" | "MATCHING" | "ESSAY";
  statements?: { id: string; text: string; correct?: boolean }[];
  left?: { id: string; text: string }[];
  correctMatches?: Record<string, number>;
  acceptedAnswers?: string[];
};
export const isStructured = (q: { kind?: string }) =>
  !!q.kind && q.kind !== "CHOICE";
export const normalizeShortAnswer = (s: string) =>
  s.trim().replace(/\s+/gu, " ").toLowerCase().normalize("NFC");
export function responseAnswered(r?: QuestionResponse) {
  return !!(
    Object.keys(r?.statements || {}).length ||
    Object.keys(r?.matches || {}).length ||
    r?.text?.trim()
  );
}
export function responseComplete(q: StructuredQuestion, r?: QuestionResponse) {
  switch (q.kind) {
    case "TRUE_FALSE":
      return (
        !!q.statements?.length &&
        q.statements.every((p) => typeof r?.statements?.[p.id] === "boolean")
      );
    case "MATCHING":
      return (
        !!q.left?.length &&
        q.left.every((p) => r?.matches?.[p.id] !== undefined)
      );
    case "SHORT_ANSWER":
    case "ESSAY":
      return !!r?.text?.trim();
    default:
      return false;
  }
}
export function answeredQuestions(
  answers: Record<string, number>,
  selections: Record<string, number[]> = {},
  responses: Record<string, QuestionResponse> = {},
) {
  return {
    ...answeredChoices(answers, selections),
    ...Object.fromEntries(
      Object.entries(responses)
        .filter(([, r]) => responseAnswered(r))
        .map(([id]) => [id, 0]),
    ),
  };
}
// Used only in submitted review and the isolated preview; official scoring is server-owned.
export function responseOutcome(
  q: StructuredQuestion,
  answer?: number,
  selected: number[] = [],
  r?: QuestionResponse,
) {
  if (!isStructured(q))
    return matchesChoices(q, answer, selected)
      ? "CORRECT"
      : answer !== undefined || selected.length
        ? "INCORRECT"
        : "UNANSWERED";
  if (q.kind === "ESSAY") return "PENDING";
  if (!responseAnswered(r)) return "UNANSWERED";
  let correct = 0,
    total = 1;
  if (q.kind === "TRUE_FALSE") {
    total = q.statements?.length || 0;
    correct =
      q.statements?.filter(
        (p) =>
          typeof r?.statements?.[p.id] === "boolean" &&
          r.statements[p.id] === p.correct,
      ).length || 0;
  }
  if (q.kind === "MATCHING") {
    total = q.left?.length || 0;
    correct =
      q.left?.filter(
        (p) =>
          r?.matches?.[p.id] !== undefined &&
          r.matches[p.id] === q.correctMatches?.[p.id],
      ).length || 0;
  }
  if (q.kind === "SHORT_ANSWER")
    correct = q.acceptedAnswers?.some(
      (s) => normalizeShortAnswer(s) === normalizeShortAnswer(r?.text || ""),
    )
      ? 1
      : 0;
  return total > 0 && correct === total
    ? "CORRECT"
    : correct > 0
      ? "PARTIAL"
      : "INCORRECT";
}

export function responsePoints(
  q: StructuredQuestion & { weight?: number },
  answer?: number,
  selected: number[] = [],
  r?: QuestionResponse,
) {
  const outcome = responseOutcome(q, answer, selected, r);
  if (outcome === "CORRECT") return q.weight || 1;
  if (outcome !== "PARTIAL") return 0;
  const total =
    q.kind === "TRUE_FALSE" ? q.statements?.length || 0 : q.left?.length || 0;
  const correct =
    q.kind === "TRUE_FALSE"
      ? q.statements?.filter(
          (p) =>
            typeof r?.statements?.[p.id] === "boolean" &&
            r.statements[p.id] === p.correct,
        ).length || 0
      : q.left?.filter(
          (p) =>
            r?.matches?.[p.id] !== undefined &&
            r.matches[p.id] === q.correctMatches?.[p.id],
        ).length || 0;
  return Math.round((((q.weight || 1) * correct) / total) * 10000) / 10000;
}
export function validResponse(q: StructuredQuestion, r?: QuestionResponse) {
  if (!r) return false;
  if (q.kind === "TRUE_FALSE")
    return (
      !r.text &&
      !Object.keys(r.matches || {}).length &&
      Object.entries(r.statements || {}).every(
        ([id, v]) =>
          q.statements?.some((p) => p.id === id) && typeof v === "boolean",
      )
    );
  if (q.kind === "MATCHING")
    return (
      !r.text &&
      !Object.keys(r.statements || {}).length &&
      Object.entries(r.matches || {}).every(
        ([id, v]) =>
          q.left?.some((p) => p.id === id) &&
          Number.isInteger(v) &&
          v >= 0 &&
          v < q.choices.length,
      )
    );
  if (q.kind === "SHORT_ANSWER")
    return (
      !Object.keys(r.matches || {}).length &&
      !Object.keys(r.statements || {}).length &&
      typeof (r.text || "") === "string" &&
      [...(r.text || "")].length <= 2000 &&
      !(r.text || "").includes("\0")
    );
  return false;
}
export function publicTakingQuestion(q: StructuredQuestion) {
  return {
    id: q.id,
    stem: q.stem,
    kind: q.kind || "CHOICE",
    choices: q.choices,
    multiple: !!q.multiple || !!q.correctAnswers?.length,
    ...(q.kind === "TRUE_FALSE"
      ? { statements: q.statements?.map(({ id, text }) => ({ id, text })) }
      : {}),
    ...(q.kind === "MATCHING" ? { left: q.left } : {}),
  };
}
