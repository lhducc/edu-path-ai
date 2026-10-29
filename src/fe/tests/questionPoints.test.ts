import { expect, it } from "vitest";
import { pointsTotal, toTenPoints } from "../src/shared/quiz/questionPoints";
import { createPrototype } from "../src/preview/prototype";

it("allocates exactly10 with four decimal places and retains source values", () => {
  for (const count of [1, 3, 7, 40, 50]) {
    const source = Array.from({ length: count }, (_, i) => ({
      id: String(i),
      weight: 1,
    }));
    const allocated = toTenPoints(source, true);
    expect(pointsTotal(allocated)).toBe(10);
    expect(allocated.every((q) => q.weight > 0)).toBe(true);
    expect(source.every((q) => q.weight === 1)).toBe(true);
  }
  expect(
    toTenPoints([{ weight: 1 }, { weight: 3 }]).map((q) => q.weight),
  ).toEqual([2.5, 7.5]);
  expect(pointsTotal([{ weight: 0.25 }, { weight: 9.75 }])).toBe(10);
  expect(pointsTotal([{ weight: 0.00001 }])).toBeNaN();
});
it("keeps incomplete points as draft and rejects review until the full10 is allocated", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const q = p.question(1);
  const draft = {
    title: "Point allocation fixture",
    subject: "TIN6",
    grade: 6,
    intendedUse: "TEST",
    scoringMode: "POINTS_10",
    reviewed: false,
    questions: [{ ...q, weight: 0.25 }],
  };
  const saved = await p.request("/decks", "POST", draft);
  expect(saved.scoringMode).toBe("POINTS_10");
  await expect(
    p.request("/decks", "POST", { ...saved, reviewed: true }),
  ).rejects.toThrow("10 điểm");
  expect(
    (
      await p.request("/decks", "POST", {
        ...saved,
        reviewed: true,
        questions: [{ ...q, weight: 10 }],
      })
    ).reviewed,
  ).toBe(true);
});
