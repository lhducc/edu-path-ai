import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SessionCollectionSettings } from "../src/features/assessments/SessionCollectionSettings";
import {
  sessionTitle,
  type TestPlan,
  type TestRoom,
} from "../src/features/assessments/testModel";

it("shows editable custom counts before start and a read-only rule afterwards", () => {
  const render = (state: TestRoom["state"]) =>
    renderToStaticMarkup(
      <SessionCollectionSettings
        room={{ state, autoCollectAfter: 2 } as TestRoom}
        busy={false}
        save={async () => true}
        onPendingChange={() => {}}
      />,
    );
  expect(render("WAITING_ROOM")).toContain('aria-label="Số lần rời màn hình"');
  expect(render("WAITING_ROOM")).toContain('value="2"');
  for (const state of [
    "IN_PROGRESS",
    "GRADING",
    "COMPLETED",
    "CANCELLED",
  ] as const) {
    expect(render(state)).not.toContain('type="number"');
    expect(render(state)).toContain("Quy tắc đã khóa");
  }
});
it("names legacy class sessions and preserves the new stored session title", () => {
  const plan = { title: "Kiểm tra thường xuyên" } as TestPlan;
  expect(sessionTitle(plan, { name: "6A4" } as TestRoom)).toBe(
    "Kiểm tra thường xuyên - 6A4",
  );
  expect(
    sessionTitle(plan, {
      name: "6A7",
      config: { title: "Kiểm tra thường xuyên - 6A7" },
    } as TestRoom),
  ).toBe("Kiểm tra thường xuyên - 6A7");
});
