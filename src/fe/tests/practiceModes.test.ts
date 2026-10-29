import { expect, it } from "vitest";
import { createPrototype } from "../src/preview/prototype";

it("keeps self-test runs separate from submitted results and from study reports", async () => {
  const p = createPrototype();
  const delivery = (await p.request("/deliveries"))[0];
  const input = {
    deliveryId: delivery.id,
    requestId: "self-test-abandon",
    mode: "SELF_TEST",
  };
  const abandoned = await p.request("/practice-runs", "POST", input);
  expect((await p.request("/practice-runs", "POST", input)).id).toBe(
    abandoned.id,
  );
  await expect(
    p.request("/assistant", "POST", { message: "Hỗ trợ em" }),
  ).rejects.toThrow("Tự kiểm tra");
  await p.request(`/practice-runs/${abandoned.id}/abandon`, "POST", {});
  expect(await p.request("/quiz-attempts")).toEqual([]);
  const run = await p.request("/practice-runs", "POST", {
    ...input,
    requestId: "self-test-submit",
  });
  const attempt = {
    deliveryId: delivery.id,
    runId: run.id,
    requestId: run.requestId,
    answers: {},
    selections: {},
  };
  const result = await p.request("/quiz-attempts", "POST", attempt);
  expect(result.score).toBe(0);
  expect(result.mode).toBe("SELF_TEST");
  expect(result.questions.length).toBe(delivery.questions.length);
  expect((await p.request("/quiz-attempts", "POST", attempt)).id).toBe(
    result.id,
  );
  expect(await p.request("/practice-runs/current")).toEqual({});
  p.role("TEACHER");
  expect(
    (await p.request(`/deliveries/${delivery.id}/report?mode=STUDY`)).completed,
  ).toBe(0);
  expect(
    (await p.request(`/deliveries/${delivery.id}/report?mode=SELF_TEST`))
      .completed,
  ).toBe(1);
});
