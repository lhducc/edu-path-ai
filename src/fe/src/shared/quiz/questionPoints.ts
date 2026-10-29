import type { Row } from "../api/api";

const scale = 10000;
const totalUnits = 10 * scale;
export function pointsTotal(questions: Row[]): number {
  let units = 0;
  for (const q of questions) {
    const n = Number(q.weight);
    if (
      !Number.isFinite(n) ||
      n < 0.0001 ||
      n > 100 ||
      Math.abs(n * scale - Math.round(n * scale)) > 0.000001
    )
      return NaN;
    units += Math.round(n * scale);
  }
  return units / scale;
}

// Preserve legacy ratios until the teacher edits points; equal allocation is an explicit action.
export function toTenPoints(questions: Row[], equal = false): Row[] {
  if (!questions.length) return [];
  const weights = questions.map((q) => (equal ? 1 : Number(q.weight ?? 1)));
  if (weights.some((n) => !Number.isFinite(n) || n <= 0))
    throw Error("Điểm câu hỏi cần là số dương hợp lệ.");
  const sum = weights.reduce((n, w) => n + w, 0);
  const units = weights.map((w) =>
    Math.max(1, Math.floor((w / sum) * totalUnits)),
  );
  const largest = weights.indexOf(Math.max(...weights));
  units[largest] += totalUnits - units.reduce((n, w) => n + w, 0);
  return questions.map((q, i) => ({ ...q, weight: units[i] / scale }));
}
export const pointsLabel = (n: number) =>
  Number.isFinite(n)
    ? n.toLocaleString("vi-VN", { maximumFractionDigits: 4 })
    : "—";
