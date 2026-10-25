import { afterEach, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";
import type { Context } from "../src/app/App";

const hooks = vi.hoisted(() => ({
  slots: [] as any[],
  cursor: 0,
  effect: (() => {}) as () => void | (() => void),
}));
const transport = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState(initial: unknown) {
    const index = hooks.cursor++;
    if (!(index in hooks.slots)) hooks.slots[index] = initial;
    return [
      hooks.slots[index],
      (value: any) => {
        hooks.slots[index] =
          typeof value === "function" ? value(hooks.slots[index]) : value;
      },
    ];
  },
  useEffect(effect: typeof hooks.effect) {
    hooks.effect = effect;
  },
}));
vi.mock("../src/shared/api/api", async (original) => ({
  ...(await original<typeof import("../src/shared/api/api")>()),
  api: transport,
}));
import { Profile } from "../src/features/learning/Workspace";
import { ApiError } from "../src/shared/api/api";

function elements(node: ReactNode): ReactElement<any>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const element = node as ReactElement<any>;
  return [element, ...elements(element.props.children)];
}
const ctx = {
  user: { id: "student", assignments: [{ role: "STUDENT" }] },
  data: {},
  notify: vi.fn(),
  navigate: vi.fn(),
} as unknown as Context;
function view(studentId = "student") {
  hooks.cursor = 0;
  return elements(Profile({ ctx, studentId }));
}
function error() {
  return view().find((e) => e.props.role === "alert");
}
afterEach(() => {
  hooks.slots = [];
  hooks.cursor = 0;
  transport.mockReset();
});

it("replaces a failed load with a retry and recovers fresh profile data", async () => {
  transport.mockRejectedValueOnce(new Error("Mất kết nối QA"));
  view();
  const cleanup = hooks.effect();
  await vi.waitFor(() =>
    expect(error()?.props.children).toContain("Chưa kết nối được hệ thống"),
  );
  const retry = view().find(
    (e) => e.type === "button" && e.props.children === "Thử lại",
  )!;
  retry.props.onClick();
  cleanup?.();
  let resolve!: (value: unknown) => void;
  transport.mockImplementationOnce(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  view();
  const recoveredCleanup = hooks.effect();
  expect(error()).toBeUndefined();
  resolve({ name: "Recovered student", results: [], mastery: [], paths: [] });
  await vi.waitFor(() =>
    expect(view().some((e) => e.props.className === "profile-workspace")).toBe(
      true,
    ),
  );
  expect(transport.mock.calls.map((c) => c[0])).toEqual([
    "/students/student/profile",
    "/students/student/profile",
  ]);
  recoveredCleanup?.();
});

it("ignores a failed request from a previous student after switching context", async () => {
  let reject!: (reason: Error) => void;
  transport.mockImplementationOnce(
    () =>
      new Promise((_, r) => {
        reject = r;
      }),
  );
  view("previous");
  const cleanup = hooks.effect();
  cleanup?.();
  transport.mockResolvedValueOnce({
    name: "Current student",
    results: [],
    mastery: [],
    paths: [],
  });
  view("student");
  const currentCleanup = hooks.effect();
  await vi.waitFor(() =>
    expect(view().some((e) => e.props.className === "profile-workspace")).toBe(
      true,
    ),
  );
  reject(new Error("Stale failure"));
  await Promise.resolve();
  await Promise.resolve();
  expect(error()).toBeUndefined();
  currentCleanup?.();
});

it("does not request a profile without a linked student", () => {
  const tree = view("");
  hooks.effect();
  expect(tree[0].props.title).toBe("Chưa có học sinh được liên kết");
  expect(transport).not.toHaveBeenCalled();
});

it("keeps the server's permission message and does not show stale cached results", async () => {
  transport.mockRejectedValueOnce(
    new ApiError("Bạn không có quyền xem học sinh này.", 403, "FORBIDDEN"),
  );
  view();
  const cleanup = hooks.effect();
  await vi.waitFor(() =>
    expect(error()?.props.children).toBe(
      "Bạn không có quyền xem học sinh này.",
    ),
  );
  expect(view().some((e) => e.props.className === "profile-workspace")).toBe(
    false,
  );
  cleanup?.();
});
