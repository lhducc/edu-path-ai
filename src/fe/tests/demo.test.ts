import { afterEach, expect, it, vi } from "vitest";
import { createPrototype } from "../src/preview/prototype";
import { api, setLocalTransport } from "../src/shared/api/api";
import {
  knowledgeImage,
  knowledgeOriginal,
} from "../src/shared/api/knowledgeAssets";
import seed from "../src/preview/demoSeed.json";

afterEach(() => {
  setLocalTransport();
  vi.unstubAllGlobals();
});
const demo = () => createPrototype({ demo: true });

it("uses the production AI draft and feedback contracts without network calls", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const p = demo();
  p.role("TEACHER");
  setLocalTransport(p.request);
  const questions = await api("/generate-questions", "POST", {
    lessonId: "p3",
    count: 5,
  });
  expect(questions).toHaveLength(5);
  expect(
    questions.every((q: any) => q.lessonId === "p3" && q.sourceIds.length),
  ).toBe(true);
  expect(new Set(questions.map((q: any) => q.stem)).size).toBe(5);
  await expect(
    api("/generate-questions", "POST", { lessonId: "p3", count: 11 }),
  ).rejects.toThrow();
  p.role("STUDENT");
  await expect(
    api("/generate-questions", "POST", { lessonId: "p3", count: 1 }),
  ).rejects.toThrow("Vai trò");
  const feedback = await api("/ai-feedback", "POST", {
    attemptId: "demo-practice-attempt",
  });
  expect(feedback.text).toContain("đúng 2 câu");
  expect(feedback.text).not.toContain("/10");
  expect(fetch).not.toHaveBeenCalled();
});

it("ships published textbook pages for all 17 lessons without production identity fields", async () => {
  const p = demo();
  setLocalTransport(p.request);
  expect(seed.names).toHaveLength(68);
  expect(seed.units).toHaveLength(79);
  const serialized = JSON.stringify(seed);
  for (const key of [
    "password",
    "username",
    "school_id",
    "student_id",
    "embedding",
    "token",
    "created_at",
  ])
    expect(serialized).not.toContain(`"${key}`);
  for (const l of seed.lessons) {
    const lesson = await api(`/lessons/${l.id}`);
    expect(lesson.sections.length).toBeGreaterThan(0);
    expect(lesson.sectionPages.length).toBeGreaterThan(0);
    expect(lesson.chunks.length).toBeGreaterThan(0);
    for (const page of lesson.sectionPages)
      expect(knowledgeImage(page)).toMatch(
        /^\/demo\/textbook\/page-\d+\.webp$/,
      );
  }
  p.role("TEACHER");
  const workspace = await api("/knowledge-workspace");
  expect(workspace.sources).toHaveLength(71);
  expect(knowledgeOriginal(workspace.sources[0])).toMatch(
    /^\/demo\/textbook\/page-\d+\.pdf$/,
  );
  expect(
    (await api(`/knowledge/${workspace.sources[0].id}/pages`))[0].imageUrl,
  ).toBeTruthy();
});

it("keeps teacher → student → grading → publication → parent entirely in memory", async () => {
  const fetch = vi.fn(() => {
    throw Error("Network forbidden");
  });
  vi.stubGlobal("fetch", fetch);
  const p = demo();
  setLocalTransport(p.request);
  p.role("STUDENT");
  const joined = await api("/sessions/join", "POST", { code: "123456" });
  expect((await api(`/sessions/${joined.id}`)).questions).toEqual([]);
  p.role("TEACHER");
  let plans = await api("/test-plans");
  let plan = plans.find((p: any) =>
    p.rooms.some((r: any) => r.id === joined.id),
  );
  expect(
    plan.rooms[0].participants.find((s: any) => s.id === "preview-student")
      .joined,
  ).toBe(true);
  await api(`/test-plans/${plan.id}/rooms/${joined.id}`, "POST", {
    action: "START",
  });
  p.role("STUDENT");
  const session = await api(`/sessions/${joined.id}`);
  expect(session.questions).toHaveLength(4);
  expect(session.questions[0].correct).toBeUndefined();
  await api(
    `/sessions/${joined.id}/answers/${session.questions[0].id}`,
    "PUT",
    { choice: 0, revision: 1 },
  );
  await api(`/sessions/${joined.id}/submit`, "POST", {});
  p.role("TEACHER");
  plans = await api("/test-plans");
  plan = plans.find((p: any) => p.id === plan.id);
  expect(
    plan.rooms[0].participants.find((s: any) => s.id === "preview-student")
      .submitted,
  ).toBe(true);
  await api(`/test-plans/${plan.id}/rooms/${joined.id}`, "POST", {
    action: "CLOSE",
  });
  await api(`/test-plans/${plan.id}/rooms/${joined.id}`, "POST", {
    action: "RELEASE",
  });
  await api(`/sessions/${joined.id}/record-grades`, "POST", {
    semester: 1,
    category: "REGULAR",
  });
  const entry = (await api("/gradebook")).find(
    (g: any) => g.session_id === joined.id,
  );
  expect(entry.score).toBe(2.5);
  p.role("PARENT");
  const card = await api("/report-card?studentId=preview-student");
  expect(card.courses.map((c: any) => c.subject)).toEqual(["TIN6"]);
  expect(card.entries.some((g: any) => g.id === entry.id)).toBe(false);
  p.role("TEACHER");
  await api(`/gradebook/${entry.id}/publish`, "POST", {
    revision: entry.revision,
  });
  p.role("PARENT");
  expect(
    (await api("/report-card?studentId=preview-student")).entries.find(
      (g: any) => g.id === entry.id,
    ).score,
  ).toBe(2.5);
  expect(fetch).not.toHaveBeenCalled();
});

it("creates grade drafts through a validated, idempotent local import", async () => {
  const p = demo();
  p.role("TEACHER");
  const input = {
    classId: "preview-6a",
    title: "Nhập điểm demo",
    semester: 1,
    category: "REGULAR",
    rows: [{ code: "DEMO001", score: 8, maxScore: 10 }],
  };
  const check = await p.request("/grade-imports", "POST", input);
  expect(check.valid).toBe(true);
  await p.request("/grade-imports", "POST", {
    ...input,
    confirm: true,
    batchId: check.batchId,
  });
  await p.request("/grade-imports", "POST", {
    ...input,
    confirm: true,
    batchId: check.batchId,
  });
  expect(
    (await p.request("/gradebook")).filter((g: any) => g.title === input.title),
  ).toHaveLength(1);
  const invalid = await p.request("/grade-imports", "POST", {
    ...input,
    rows: [{ code: "UNKNOWN", score: 8, maxScore: 10 }],
  });
  expect(invalid.valid).toBe(false);
});

it("restores the original seed in a new page instance and keeps teacher writes scoped", async () => {
  const p = demo();
  p.role("ADMIN");
  await p.request("/admin/settings", "POST", { name: "Trường vừa tạo" });
  expect(p.overview().school.name).toBe("Trường vừa tạo");
  const fresh = demo();
  expect(fresh.overview().school.name).not.toBe("Trường vừa tạo");
  expect(fresh.overview().profile.paths).toHaveLength(1);
  await expect(
    fresh.request("/admin/settings", "POST", { name: "Không hợp lệ" }),
  ).rejects.toThrow("Vai trò");
});

it("supports teacher-approved late admission and collects only the student reaching the departure limit", async () => {
  const p = demo();
  p.role("TEACHER");
  const plan = (await p.request("/test-plans")).find(
    (p: any) => p.id === "demo-waiting",
  );
  const room = plan.rooms[0];
  const command = (action: string, studentId = "", value = "") =>
    p.request(`/test-plans/${plan.id}/rooms/${room.id}`, "POST", {
      action,
      studentId,
      value,
    });
  await command("JOIN", "preview-student-2");
  await command("SET_COLLECTION_RULE", "", "2");
  await command("START");
  p.role("STUDENT");
  await p.request("/sessions/join", "POST", { code: "123456" });
  expect((await p.request(`/sessions/${room.id}`)).admission_status).toBe(
    "PENDING",
  );
  p.role("TEACHER");
  await command("APPROVE_LATE", "preview-student");
  p.role("STUDENT");
  expect((await p.request(`/sessions/${room.id}`)).questions).toHaveLength(4);
  await expect(
    p.request("/assistant", "POST", { lessonId: "p3", message: "Giải thích" }),
  ).rejects.toThrow("tạm dừng");
  const event = (id: string, type: string) =>
    p.request(`/sessions/${room.id}/events`, "POST", { id, type });
  await event("one", "TAB_BLUR");
  await event("one", "TAB_BLUR");
  expect(
    (await p.request(`/sessions/${room.id}`)).submitted_at,
  ).toBeUndefined();
  await event("return", "FOCUS_RETURN");
  await event("two", "TAB_BLUR");
  expect((await p.request(`/sessions/${room.id}`)).submitted_at).toBeTruthy();
  p.role("TEACHER");
  const updated = await p.request(`/test-plans/${plan.id}`);
  expect(
    updated.rooms[0].participants.find((p: any) => p.id === "preview-student-2")
      .submitted,
  ).toBe(false);
});

it("connects an assigned improvement path to the reassessment and completes it only after release", async () => {
  const p = demo();
  await p.request("/paths/demo-path/start", "POST", {});
  await expect(
    p.request("/paths/demo-path/reassessment", "POST", {}),
  ).rejects.toThrow("Hoàn thành");
  await p.request("/path-items/demo-path-read/complete", "POST", {});
  await p.request("/path-items/demo-path-practice/complete", "POST", {});
  await p.request("/paths/demo-path/reassessment", "POST", {});
  p.role("TEACHER");
  await p.request("/paths/demo-path/reassessment", "PUT", {
    sessionId: "demo-waiting-0",
  });
  await p.request("/test-plans/demo-waiting/rooms/demo-waiting-0", "POST", {
    action: "JOIN",
    studentId: "preview-student",
  });
  await p.request("/test-plans/demo-waiting/rooms/demo-waiting-0", "POST", {
    action: "START",
  });
  await p.request("/test-plans/demo-waiting/rooms/demo-waiting-0", "POST", {
    action: "CLOSE",
  });
  expect(
    (await p.request("/students/preview-student/profile")).paths[0].status,
  ).toBe("REASSESSMENT");
  await p.request("/test-plans/demo-waiting/rooms/demo-waiting-0", "POST", {
    action: "RELEASE",
  });
  expect(
    (await p.request("/students/preview-student/profile")).paths[0].status,
  ).toBe("COMPLETED");
});
