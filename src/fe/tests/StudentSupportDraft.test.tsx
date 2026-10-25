import { afterEach, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";

const hooks = vi.hoisted(() => ({ slots: [] as any[], cursor: 0 }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState(initial: unknown) {
    const index = hooks.cursor++;
    if (!(index in hooks.slots))
      hooks.slots[index] = typeof initial === "function" ? initial() : initial;
    return [
      hooks.slots[index],
      (next: any) => {
        hooks.slots[index] =
          typeof next === "function" ? next(hooks.slots[index]) : next;
      },
    ];
  },
  useRef(initial: unknown) {
    const index = hooks.cursor++;
    return (hooks.slots[index] ||= { current: initial });
  },
  useEffect() {},
}));
import { Teacher } from "../src/features/learning/Workspace";
import { createSupportDrafts } from "../src/features/learning/supportDrafts";
import type { Context } from "../src/app/App";
const transport = vi.hoisted(() => vi.fn());
vi.mock("../src/shared/api/api", async (original) => ({
  ...(await original<typeof import("../src/shared/api/api")>()),
  api: transport,
}));
function elements(node: ReactNode): ReactElement<any>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const element = node as ReactElement<any>;
  return [element, ...elements(element.props.children)];
}
afterEach(() => {
  ctx.supportDrafts = undefined;
  hooks.slots = [];
  hooks.cursor = 0;
  vi.unstubAllGlobals();
});

it("restores a student path after leaving and remounting the support workspace", async () => {
  ctx.supportDrafts = createSupportDrafts();
  transport.mockResolvedValue(profile("a"));
  target(await choose()).props.onChange({
    target: { value: "Session-only path" },
  });
  hooks.slots = [];
  hooks.cursor = 0;
  expect(target(await choose()).props.value).toBe("Session-only path");
  expect(ctx.supportDrafts.hasDrafts()).toBe(true);
});

const ctx = {
  preview: false,
  prototype: false,
  user: {
    id: "teacher",
    assignments: [{ role: "TEACHER", classId: "class", subject: "TIN6" }],
  },
  data: {
    students: [
      { id: "a", name: "QA A" },
      { id: "b", name: "QA B" },
    ],
    classes: [{ id: "class", name: "6QA" }],
    units: [],
    sessions: [],
  },
  notify: vi.fn(),
  reload: vi.fn().mockResolvedValue(undefined),
  navigate: vi.fn(),
} as unknown as Context;
const profile = (id: string) => ({
  name: `QA ${id.toUpperCase()}`,
  mastery: [],
  paths: [],
});
function view() {
  hooks.cursor = 0;
  return elements(Teacher({ ctx, studentsOnly: true }));
}
function comment(tree: ReactElement<any>[]) {
  return tree.find(
    (e) => typeof e.type === "function" && e.type.name === "CommentForm",
  )!;
}

it("locks duplicate comment submissions and retains the draft after a failed request", async () => {
  transport.mockImplementation(() => Promise.resolve(profile("a")));
  const element = comment(await choose());
  const Form = element.type as (props: any) => ReactElement;
  hooks.slots = [];
  const saved = vi.fn().mockResolvedValue(undefined);
  function render() {
    hooks.cursor = 0;
    return elements(Form({ ...element.props, onSaved: saved }));
  }
  const reset = vi.fn();
  const event = { preventDefault: vi.fn(), currentTarget: { reset } };
  vi.stubGlobal(
    "FormData",
    class {
      get(key: string) {
        return key === "body" ? "Keep this draft" : "TEACHER_ONLY";
      }
    },
  );
  let tree = render();
  tree
    .find((e) => e.type === "textarea")!
    .props.onChange({ target: { value: "Keep this draft" } });
  tree = render();
  let fail!: (reason: Error) => void;
  transport.mockClear();
  transport.mockImplementation(
    () =>
      new Promise((_resolve, reject) => {
        fail = reject;
      }),
  );
  const submit = tree.find((e) => e.type === "form")!.props.onSubmit;
  const pending = submit(event);
  await submit(event);
  expect(transport).toHaveBeenCalledTimes(1);
  const locked = render();
  expect(
    locked
      .filter((e) =>
        ["textarea", "select", "button"].includes(e.type as string),
      )
      .every((e) => e.props.disabled),
  ).toBe(true);
  // A response from an already-running AI request must not replace a submitted draft.
  locked
    .find((e) => typeof e.type === "function" && e.type.name === "AIFeedback")!
    .props.onDraft("Late AI draft", "artifact");
  fail(Error("Network unavailable"));
  await pending;
  tree = render();
  expect(tree.find((e) => e.type === "textarea")!.props.value).toBe(
    "Keep this draft",
  );
  expect(tree.find((e) => e.type === "select")!.props.disabled).toBe(false);
  expect(saved).not.toHaveBeenCalled();
  expect(reset).not.toHaveBeenCalled();
  transport.mockResolvedValue({});
  await tree.find((e) => e.type === "form")!.props.onSubmit(event);
  expect(saved).toHaveBeenCalledTimes(1);
  expect(reset).toHaveBeenCalledTimes(1);
  expect(render().find((e) => e.type === "textarea")!.props.value).toBe("");
});
function target(tree: ReactElement<any>[]) {
  return tree.find((e) => e.type === "textarea" && "value" in e.props)!;
}
async function choose(index = 0) {
  const tree = view();
  await tree
    .filter(
      (e) =>
        e.type === "button" &&
        Array.isArray(e.props.children) &&
        e.props.children.includes("Xem & hỗ trợ"),
    )
    [index].props.onClick();
  return view();
}
it("refreshes comments without clearing a neighboring path draft, including refresh errors", async () => {
  transport.mockImplementation((path: string) =>
    Promise.resolve(profile(path.includes("/b/") ? "b" : "a")),
  );
  let tree = await choose();
  target(tree).props.onChange({ target: { value: "Keep my unsaved path" } });
  tree = view();
  await comment(tree).props.onSaved();
  expect(target(view()).props.value).toBe("Keep my unsaved path");
  transport.mockRejectedValueOnce(new Error("Refresh unavailable"));
  await expect(comment(view()).props.onSaved()).rejects.toThrow(
    "Refresh unavailable",
  );
  tree = view();
  expect(target(tree).props.value).toBe("Keep my unsaved path");
  expect(tree.some((e) => e.type === "h2" && e.props.children === "QA A")).toBe(
    true,
  );
});
it("clears drafts on student change and ignores the previous student's late refresh", async () => {
  transport.mockImplementation((path: string) =>
    Promise.resolve(profile(path.includes("/b/") ? "b" : "a")),
  );
  let tree = await choose();
  target(tree).props.onChange({ target: { value: "Only student A" } });
  let resolveRefresh!: (value: unknown) => void;
  transport.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveRefresh = resolve;
      }),
  );
  const pending = comment(view()).props.onSaved();
  tree = view();
  tree
    .find(
      (e) =>
        e.type === "button" && e.props.className === "text-button support-back",
    )!
    .props.onClick();
  tree = await choose(1);
  expect(target(tree).props.value).toBe("");
  resolveRefresh(profile("a"));
  await pending;
  expect(
    view().some((e) => e.type === "h2" && e.props.children === "QA B"),
  ).toBe(true);
});

it("does not return to a student when their comment save finishes after navigating away", async () => {
  transport.mockImplementation((path: string) =>
    Promise.resolve(profile(path.includes("/b/") ? "b" : "a")),
  );
  const a = await choose();
  const finishedSavingA = comment(a).props.onSaved;
  a.find(
    (e) =>
      e.type === "button" && e.props.className === "text-button support-back",
  )!.props.onClick();
  const b = await choose(1);
  target(b).props.onChange({ target: { value: "Student B draft" } });
  const callsBefore = transport.mock.calls.length;
  await finishedSavingA();
  expect(transport.mock.calls).toHaveLength(callsBefore);
  expect(target(view()).props.value).toBe("Student B draft");
  expect(
    view().some((e) => e.type === "h2" && e.props.children === "QA B"),
  ).toBe(true);
});

it("keeps the comment component mounted when saving a path and only clears the saved path", async () => {
  transport.mockImplementation((_url: string, method: string) =>
    Promise.resolve(method === "POST" ? {} : profile("a")),
  );
  let tree = await choose();
  const originalComment = comment(tree);
  target(tree).props.onChange({ target: { value: "Saved path" } });
  tree = view();
  let resolveRefresh!: (value: unknown) => void;
  transport
    .mockImplementationOnce(() => Promise.resolve({}))
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );
  const saving = tree
    .find((e) => e.type === "button" && e.props.children === "Lưu để xem xét")!
    .props.onClick();
  await vi.waitFor(() => expect(resolveRefresh).toBeTypeOf("function"));
  expect(comment(view()).key).toBe(originalComment.key);
  expect(target(view()).props.value).toBe("");
  resolveRefresh(profile("a"));
  await saving;
  expect(comment(view()).key).toBe(originalComment.key);
});
