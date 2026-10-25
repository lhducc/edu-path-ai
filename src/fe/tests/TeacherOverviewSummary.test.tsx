import { afterEach, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";
import type { Context } from "../src/app/App";

const hooks = vi.hoisted(() => ({
  slots: [] as any[],
  effect: (() => () => {}) as () => () => void,
  cursor: 0,
}));
const transport = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState(initial: unknown) {
    const index = hooks.cursor++;
    if (!(index in hooks.slots)) hooks.slots[index] = initial;
    return [
      hooks.slots[index],
      (value: unknown) => {
        hooks.slots[index] = value;
      },
    ];
  },
  useEffect(effect: () => () => void) {
    hooks.effect = effect;
  },
}));
vi.mock("../src/shared/api/api", async (original) => ({
  ...(await original<typeof import("../src/shared/api/api")>()),
  api: transport,
}));
import { TeacherOverview } from "../src/features/practice/QuizWorkspace";

function elements(node: ReactNode): ReactElement<any>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const element = node as ReactElement<any>;
  return [element, ...elements(element.props.children)];
}
function context() {
  return {
    user: { name: "QA teacher", id: "teacher", assignments: [] },
    data: {
      classes: [],
      subject: { name: "Tin học" },
      sessions: [
        { id: "stale", title: "Old cached room", state: "WAITING_ROOM" },
      ],
    },
    navigate: vi.fn(),
    notify: vi.fn(),
  } as unknown as Context;
}
function render(ctx: Context) {
  hooks.cursor = 0;
  return elements(TeacherOverview({ ctx }));
}
function rooms(ctx: Context) {
  return render(ctx).filter(
    (e) => e.props.className === "panel teacher-live-session",
  );
}
afterEach(() => {
  hooks.slots = [];
  hooks.cursor = 0;
  transport.mockReset();
});

it("reads fresh room summaries on entry and navigates to the matching session", async () => {
  const ctx = context();
  transport.mockImplementation((path: string) =>
    Promise.resolve(
      path === "/overview"
        ? {
            sessions: [
              { id: "fresh", title: "New room", state: "WAITING_ROOM" },
              { id: "done", title: "Finished room", state: "COMPLETED" },
            ],
          }
        : [],
    ),
  );
  expect(rooms(ctx)).toHaveLength(0);
  const cleanup = hooks.effect();
  await vi.waitFor(() => expect(rooms(ctx)).toHaveLength(1));
  expect(rooms(ctx)[0].key).toBe("fresh");
  const open = render(ctx).find(
    (e) => e.type === "button" && e.props.children === "Mở phòng",
  )!;
  open.props.onClick();
  expect(ctx.navigate).toHaveBeenCalledWith("test-room", "fresh");
  expect(transport.mock.calls.map((c) => c[0])).toEqual([
    "/decks",
    "/deliveries",
    "/overview",
  ]);
  cleanup();
});

it("ignores an earlier response after context changes", async () => {
  const ctx = context();
  let first!: (value: unknown) => void;
  let second!: (value: unknown) => void;
  const firstResponse = new Promise((resolve) => {
    first = resolve;
  });
  const pending = [
    firstResponse,
    new Promise((resolve) => {
      second = resolve;
    }),
  ];
  transport.mockImplementation((path: string) =>
    path === "/overview" ? pending.shift() : Promise.resolve([]),
  );
  render(ctx);
  const oldCleanup = hooks.effect();
  oldCleanup();
  const next = { ...ctx, data: { ...ctx.data, subject: { name: "Toán" } } };
  render(next);
  const cleanup = hooks.effect();
  expect(rooms(next)).toHaveLength(0);
  second({
    sessions: [{ id: "new-scope", title: "New scope", state: "IN_PROGRESS" }],
  });
  await vi.waitFor(() => expect(rooms(next)[0]?.key).toBe("new-scope"));
  first({
    sessions: [{ id: "old-scope", title: "Old scope", state: "WAITING_ROOM" }],
  });
  await firstResponse;
  await Promise.resolve();
  expect(rooms(next)[0]?.key).toBe("new-scope");
  cleanup();
});

it("clears a populated summary while fetching a different scope", async () => {
  const ctx = context();
  transport.mockImplementation((path: string) =>
    Promise.resolve(
      path === "/overview"
        ? {
            sessions: [
              { id: "old", state: "WAITING_ROOM", title: "Old scope" },
            ],
          }
        : [],
    ),
  );
  render(ctx);
  const oldCleanup = hooks.effect();
  await vi.waitFor(() => expect(rooms(ctx)[0]?.key).toBe("old"));
  oldCleanup();
  let finish!: (value: unknown) => void;
  transport.mockImplementation((path: string) =>
    path === "/overview"
      ? new Promise((resolve) => {
          finish = resolve;
        })
      : Promise.resolve([]),
  );
  const next = { ...ctx, data: { ...ctx.data, subject: { name: "Toán" } } };
  render(next);
  const cleanup = hooks.effect();
  expect(rooms(next)).toHaveLength(0);
  finish({ sessions: [] });
  await Promise.resolve();
  cleanup();
});

it("reports refresh failure without presenting a cached room as current", async () => {
  const ctx = context();
  transport.mockImplementation((path: string) =>
    path === "/overview"
      ? Promise.reject(Error("Không đọc được tổng quan"))
      : Promise.resolve([]),
  );
  render(ctx);
  const cleanup = hooks.effect();
  await vi.waitFor(() =>
    expect(ctx.notify).toHaveBeenCalledWith("Không đọc được tổng quan"),
  );
  expect(rooms(ctx)).toHaveLength(0);
  cleanup();
});
