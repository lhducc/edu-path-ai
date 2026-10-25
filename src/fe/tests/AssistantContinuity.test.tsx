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
import { AssistantChat } from "../src/features/assistant/PracticeAssistant";
import { Lesson, type Context } from "../src/app/App";
import { PublishedLesson } from "../src/features/knowledge/PublishedLesson";

function elements(node: ReactNode): ReactElement<any>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const element = node as ReactElement<any>;
  return [element, ...elements(element.props.children)];
}
afterEach(() => {
  hooks.slots = [];
  hooks.cursor = 0;
});

it("uses the outer back action for sections, resets book scroll and keeps the same assistant", () => {
  const ctx = { preview: false, navigate: vi.fn() } as unknown as Context;
  function view() {
    hooks.cursor = 0;
    return elements(Lesson({ ctx, id: "lesson" }));
  }
  let tree = view();
  const section = tree.find((e) => e.type === "select");
  expect(section).toBeUndefined();
  hooks.slots[2] = {
    title: "Bài học",
    sections: [{ id: "part", title: "Phần 1" }],
    chunks: [],
  };
  tree = view();
  tree
    .find((e) => e.type === PublishedLesson)!
    .props.onSectionChange("Phần 1", "part");
  tree = view();
  const back = tree.find((e) => e.props.className?.includes("study-back"))!;
  expect(back.props.children).toContain("Các phần học");
  const assistant = tree.find((e) => e.props.lessonId === "lesson")!;
  const scrollTo = vi.fn();
  tree.find(
    (e) => e.props.className === "reading-grid study-reading-grid",
  )!.props.ref.current = { querySelector: () => ({ scrollTo }), closest: () => ({ scrollTo }) };
  back.props.onClick();
  expect(ctx.navigate).not.toHaveBeenCalled();
  expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
  expect(scrollTo).toHaveBeenCalledTimes(2);
  tree = view();
  expect(
    tree.find((e) => e.type === PublishedLesson)!.props.activeSectionId,
  ).toBe("");
  expect(tree.find((e) => e.props.lessonId === "lesson")!.key).toBe(
    assistant.key,
  );
  expect(tree.find((e) => e.props.lessonId === "lesson")!.props.sectionId).toBe(
    "",
  );
  tree.find((e) => e.props.className?.includes("study-back"))!.props.onClick();
  expect(ctx.navigate).toHaveBeenCalledWith("map");
});

it("keeps lesson messages and the unsent draft across section/list transitions, with scoped conversations", async () => {
  const respond = vi.fn().mockResolvedValue({
    text: "Gợi ý thứ nhất",
    conversationId: "conversation-a",
  });
  function view(contextId: string, context: string) {
    hooks.cursor = 0;
    return elements(
      AssistantChat({
        contextId,
        context,
        welcome: "Học cùng AI",
        placeholder: "Hỏi",
        suggestion: "Gợi ý",
        respond,
      }),
    );
  }
  let tree = view("lesson:section-a", "Phần A");
  await tree
    .find((e) => e.props.className === "chat-suggestion")!
    .props.onClick();
  tree = view("lesson:section-a", "Phần A");
  tree
    .find((e) => e.type === "textarea")!
    .props.onChange({ target: { value: "Mình vẫn chưa hiểu" } });
  tree = view("lesson:", "Các phần học");
  expect(tree.find((e) => e.type === "textarea")!.props.value).toBe(
    "Mình vẫn chưa hiểu",
  );
  expect(
    tree.filter((e) => e.props.className === "practice-chat-message assistant"),
  ).toHaveLength(1);
  tree = view("lesson:section-b", "Phần B");
  expect(tree.find((e) => e.type === "textarea")!.props.value).toBe(
    "Mình vẫn chưa hiểu",
  );
  // A follow-up in A reuses A's conversation after visiting another section.
  tree = view("lesson:section-a", "Phần A");
  tree.find((e) => e.type === "form")!.props.onSubmit({ preventDefault() {} });
  await vi.waitFor(() => expect(respond).toHaveBeenCalledTimes(2));
  expect(respond.mock.calls[1]).toEqual([
    "Mình vẫn chưa hiểu",
    { conversationId: "conversation-a", mode: "HINT" },
  ]);
  await vi.waitFor(() => expect(hooks.slots[0]).toHaveLength(4));
  expect(hooks.slots[0].map((m: any) => m.contextId)).toEqual(
    Array(4).fill("lesson:section-a"),
  );
});
