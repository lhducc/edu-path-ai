import { expect, it, vi } from "vitest";
import {
  createSupportDrafts,
  supportDraftKey,
  warnSupportReload,
} from "../src/features/learning/supportDrafts";

it("requests a browser unload warning only while session drafts remain", () => {
  const store = createSupportDrafts();
  const event = { preventDefault: vi.fn(), returnValue: "untouched" };
  warnSupportReload(store, event);
  expect(event.preventDefault).not.toHaveBeenCalled();
  store.set("key", "path", { summary: "Unsaved", items: [] });
  warnSupportReload(store, event);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(event.returnValue).toBe("");
  store.clear();
  event.preventDefault.mockClear();
  warnSupportReload(store, event);
  expect(event.preventDefault).not.toHaveBeenCalled();
});

it("isolates teacher, school, subject, grade and student scopes", () => {
  const store = createSupportDrafts();
  const values = ["school", "teacher", "TIN6", 6, "student"] as const;
  const key = supportDraftKey(...values);
  store.set(key, "path", { summary: "Keep this", items: [{ title: "Step" }] });
  for (const next of [
    ["other", "teacher", "TIN6", 6, "student"],
    ["school", "other", "TIN6", 6, "student"],
    ["school", "teacher", "TOAN6", 6, "student"],
    ["school", "teacher", "TIN6", 7, "student"],
    ["school", "teacher", "TIN6", 6, "other"],
  ] as [string, string, string, number, string][])
    expect(store.get(supportDraftKey(...next))).toBeUndefined();
  expect(createSupportDrafts().hasDrafts()).toBe(false);
  store.clear();
  expect(store.hasDrafts()).toBe(false);
});

it("keeps independent path and comment drafts, including visibility and AI provenance", () => {
  const store = createSupportDrafts();
  const path = {
    summary: "Review",
    items: [{ title: "Read" }],
    artifactId: "path-ai",
  };
  const comment = {
    body: "Draft comment",
    artifactId: "comment-ai",
    visibility: "PARENT_VISIBLE",
  };
  store.set("key", "path", path);
  store.set("key", "comment", comment);
  path.items[0].title = "Changed outside store";
  expect(store.get("key")?.path?.items[0].title).toBe("Read");
  store.clearIfUnchanged("key", "comment", comment);
  expect(store.get("key")?.path?.summary).toBe("Review");
  expect(store.get("key")?.comment).toBeUndefined();
  store.set("key", "path", { summary: "", items: [] });
  expect(store.hasDrafts()).toBe(false);
});

it("does not erase a newer draft when an older save completes", () => {
  const store = createSupportDrafts();
  const old = { body: "Submitted", artifactId: "", visibility: "TEACHER_ONLY" };
  store.set("key", "comment", old);
  store.set("key", "comment", { ...old, body: "New unsaved edit" });
  store.clearIfUnchanged("key", "comment", old);
  expect(store.get("key")?.comment?.body).toBe("New unsaved edit");
  store.set("key", "comment", {
    body: "",
    artifactId: "",
    visibility: "TEACHER_ONLY",
  });
  expect(store.hasDrafts()).toBe(false);
});
