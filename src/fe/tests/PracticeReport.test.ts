import { expect, it } from "vitest";
import { createPrototype } from "../src/preview/prototype";
import { navigationParent } from "../src/app/navigation";

it("keeps test authoring under the test workspace", () => {
  expect(navigationParent("exam-author")).toBe("test-plans");
  expect(navigationParent("teacher")).toBe("teacher");
});

it("delivers separate snapshots per class and reports the latest completion without inventing zeros", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const overview = p.overview();
  const decks = await p.request("/decks");
  const practice = decks.find((d: any) => d.intendedUse === "PRACTICE");
  const before = await p.request("/deliveries");
  await p.request("/deliveries", "POST", {
    deckId: practice.id,
    type: "PRACTICE",
    classIds: overview.classes.map((c: any) => c.id),
  });
  const deliveries = (await p.request("/deliveries")).slice(before.length);
  expect(deliveries.length).toBe(overview.classes.length);
  expect(deliveries.every((d: any) => d.classIds.length === 1)).toBe(true);
  const delivery = deliveries.find((d: any) =>
    d.classIds.includes("preview-6a"),
  );
  let report = await p.request(`/deliveries/${delivery.id}/report`);
  expect(report.completed).toBe(0);
  expect(report.students.every((s: any) => s.score === null)).toBe(true);
  p.role("STUDENT");
  await expect(
    p.request(`/deliveries/${delivery.id}/report`),
  ).rejects.toThrow();
  await p.request("/quiz-attempts", "POST", {
    deliveryId: delivery.id,
    answers: Object.fromEntries(
      delivery.questions.map((q: any) => [q.id, q.correct]),
    ),
  });
  await p.request("/quiz-attempts", "POST", {
    deliveryId: delivery.id,
    answers: Object.fromEntries(
      delivery.questions.map((q: any) => [
        q.id,
        (q.correct + 1) % q.choices.length,
      ]),
    ),
  });
  p.role("TEACHER");
  report = await p.request(`/deliveries/${delivery.id}/report`);
  expect(report.completed).toBe(1);
  expect(report.students.find((s: any) => s.attemptId).score).toBe(0);
});
