export type ChoiceQuestion = {
  correct?: number;
  correctAnswers?: number[];
  multiple?: boolean;
};
export const isMultipleChoice = (q: ChoiceQuestion) =>
  !!q.multiple || !!q.correctAnswers?.length;
export const correctChoices = (q: ChoiceQuestion) =>
  isMultipleChoice(q)
    ? q.correctAnswers || []
    : q.correct === undefined || q.correct < 0
      ? []
      : [q.correct];
export function matchesChoices(
  q: ChoiceQuestion,
  answer: number | undefined,
  selections: number[] = [],
) {
  if (!isMultipleChoice(q)) return answer !== undefined && answer === q.correct;
  const expected = q.correctAnswers || [];
  return (
    expected.length >= 2 &&
    selections.length === expected.length &&
    new Set(selections).size === selections.length &&
    expected.every((i) => selections.includes(i))
  );
}
export function answeredChoices(
  answers: Record<string, number>,
  selections: Record<string, number[]> = {},
) {
  // Values are used only by question navigation; grading always uses the actual selections.
  return {
    ...answers,
    ...Object.fromEntries(
      Object.entries(selections)
        .filter(([, values]) => values.length)
        .map(([id]) => [id, 0]),
    ),
  };
}
export function validChoiceQuestion(q: ChoiceQuestion & { choices: string[] }) {
  const keys = correctChoices(q);
  return (
    q.choices.length >= 2 &&
    q.choices.length <= 26 &&
    q.choices.every((c) => c.trim() && c.length <= 2000) &&
    new Set(q.choices.map((c) => c.trim())).size === q.choices.length &&
    keys.length >= (isMultipleChoice(q) ? 2 : 1) &&
    new Set(keys).size === keys.length &&
    keys.every((i) => Number.isInteger(i) && i >= 0 && i < q.choices.length)
  );
}
