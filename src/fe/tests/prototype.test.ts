import { afterEach, expect, it, vi } from "vitest";
import { api, setLocalTransport } from "../src/shared/api/api";
import { createPrototype } from "../src/preview/prototype";
import { draftPrototypeQuestions } from "../src/features/practice/QuizWorkspace";

afterEach(() => {
  setLocalTransport();
  vi.unstubAllGlobals();
});

it("runs setup writes in memory and never falls through to fetch, even for unknown routes", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const p = createPrototype();
  p.role("ADMIN");
  setLocalTransport(p.request);
  await api("/admin/classes", "POST", {
    name: "6A11",
    grade: 6,
    yearId: "preview-year",
  });
  const cls = p
    .overview()
    .management.classes.find((c: any) => c.name === "6A11");
  await api(`/admin/classes/${cls.id}`, "PUT", {
    name: "6A12",
    grade: 6,
    yearId: "preview-year",
  });
  expect(
    p.overview().management.classes.find((c: any) => c.id === cls.id).name,
  ).toBe("6A12");
  await expect(api("/not-implemented", "POST", {})).rejects.toThrow(
    "Không có yêu cầu nào",
  );
  expect(fetch).not.toHaveBeenCalled();
  await api("/users", "POST", {
    name: "Giáo viên mẫu",
    username: "teacher.sample",
    password: "not-a-real-secret",
    role: "TEACHER",
  });
  expect(
    p.overview().users.find((u: any) => u.username === "teacher.sample")
      .password,
  ).toBeUndefined();
  p.reset();
  expect(
    p.overview().management.classes.some((c: any) => c.id === cls.id),
  ).toBe(false);
});

it("validates intake twice and preserves identity without duplicate codes", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  const input = {
    cohortId: "k26",
    classId: "preview-6a",
    rows: [{ code: "000099", name: "Nguyễn An" }],
  };
  expect((await p.request("/admin/intake", "POST", input)).valid).toBe(true);
  await p.request("/admin/intake", "POST", { ...input, confirm: true });
  const s = p.overview().students.find((s: any) => s.student_code === "000099");
  expect(s.username).toBe("hs.k26.000099");
  expect((await p.request(`/students/${s.id}/enrollments`))[0].class_name).toBe(
    "6A1",
  );
  await expect(
    p.request("/admin/intake", "POST", { ...input, confirm: true }),
  ).rejects.toThrow("sửa lỗi");
});

it("keeps practice snapshots stable and never changes official results or mastery", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const before = p.overview().profile;
  const deck = (await p.request("/decks"))[0];
  const delivery = await p.request("/deliveries", "POST", {
    deckId: deck.id,
    type: "PRACTICE",
    classIds: ["preview-6a"],
  });
  await p.request("/decks", "POST", {
    ...deck,
    questions: deck.questions.map((q: any) => ({
      ...q,
      stem: "Nội dung đã sửa",
    })),
  });
  expect(
    (await p.request("/deliveries")).find((d: any) => d.id === delivery.id)
      .questions[0].stem,
  ).toBe(deck.questions[0].stem);
  await expect(
    p.request("/deliveries", "POST", {
      deckId: deck.id,
      type: "PRACTICE",
      classIds: ["preview-7a"],
    }),
  ).rejects.toThrow("phân công");
  p.role("STUDENT");
  const answers = Object.fromEntries(
    delivery.questions.map((q: any) => [q.id, q.correct]),
  );
  const attempt = await p.request("/quiz-attempts", "POST", {
    deliveryId: delivery.id,
    answers,
  });
  expect(attempt.score).toBe(delivery.questions.length);
  expect(p.overview().profile).toEqual(before);
  await expect(p.request("/decks", "POST", deck)).rejects.toThrow("Vai trò");
});

it("requires teacher review and matching grade before assignment", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const draft = await p.request("/decks", "POST", {
    title: "Đề mẫu",
    subject: "TIN6",
    grade: 6,
    questions: [p.question(1)],
    reviewed: false,
  });
  await expect(
    p.request("/deliveries", "POST", {
      deckId: draft.id,
      type: "PRACTICE",
      classIds: ["preview-6a"],
    }),
  ).rejects.toThrow("Duyệt");
  await expect(
    p.request("/decks", "POST", { ...draft, grade: 7 }),
  ).rejects.toThrow("môn/khối");
});

it("does not allow drafting after all teaching assignments are removed", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  const assignments = p
    .overview()
    .management.assignments.filter((a: any) => a.user_id === "preview-teacher");
  for (const a of assignments)
    await p.request("/admin/assignments/remove", "POST", {
      userId: a.user_id,
      role: a.role,
      subject: a.subject,
      classId: a.class_id,
    });
  p.role("TEACHER");
  await expect(
    p.request("/decks", "POST", {
      title: "Đề mẫu",
      subject: "TIN6",
      grade: 6,
      questions: [p.question(1)],
      reviewed: true,
    }),
  ).rejects.toThrow("môn/khối");
});

it("keeps proposed paths hidden from family until a teacher approves them", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const path = await p.request("/paths", "POST", {
    studentId: "preview-student",
    summary: "Ôn lại bài",
    items: [
      {
        lessonId: "p2",
        unitId: "p2",
        title: "Xử lí thông tin",
        reason: "Kịch bản mẫu",
      },
    ],
  });
  p.role("STUDENT");
  expect(p.overview().profile.paths).toHaveLength(0);
  p.role("PARENT");
  expect(
    (await p.request("/students/preview-student/profile")).paths,
  ).toHaveLength(0);
  p.role("TEACHER");
  await p.request(`/paths/${path.id}/approve`, "POST", {});
  p.role("STUDENT");
  expect(p.overview().profile.paths[0].status).toBe("ASSIGNED");
  p.role("TEACHER");
  const other = await p.request("/paths", "POST", {
    studentId: "preview-student-1",
    summary: "Lộ trình khác",
    items: [{ lessonId: "p2", unitId: "p2", title: "Ôn lại", reason: "Mẫu" }],
  });
  await p.request(`/paths/${other.id}/approve`, "POST", {});
  p.role("STUDENT");
  expect(p.overview().profile.paths).toHaveLength(1);
  await expect(
    p.request(`/paths/${other.id}/start`, "POST", {}),
  ).rejects.toThrow("không thuộc");
});

it("composes distinct questions by lesson and difficulty and refuses unsupported script counts", () => {
  const p = createPrototype();
  const bank = [p.question(1), p.question(3)];
  const plan = [{ id: "p1", easy: 1, medium: 1 }];
  const draft = draftPrototypeQuestions(plan, "mixed", [], bank);
  expect(draft.map((q) => q.unitId)).toEqual(["p1", "p1"]);
  expect(new Set(draft.map((q) => q.stem)).size).toBe(2);
  expect(draft.every((q) => q.origin === "BANK")).toBe(true);
  expect(() =>
    draftPrototypeQuestions([{ id: "p1", easy: 6, medium: 0 }], "ai", [], []),
  ).toThrow("chưa đủ câu");
  expect(() => draftPrototypeQuestions(plan, "bank", draft, bank)).toThrow(
    "chưa đủ câu",
  );
});

it("separates stop-joining, start, collect and release without exposing answers before start", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const a = await p.request("/assessments", "POST", {
    title: "Kiểm tra mẫu",
    classId: "preview-6a",
    durationSeconds: 900,
    questions: [p.question(1)],
  });
  await p.request(`/assessments/${a.id}/publish`, "POST", {});
  const s = await p.request(`/assessments/${a.id}/sessions`, "POST", {});
  p.role("STUDENT");
  await p.request("/sessions/join", "POST", { code: s.join_code });
  expect((await p.request(`/sessions/${s.id}`)).questions).toEqual([]);
  p.role("TEACHER");
  await p.request(`/sessions/${s.id}/stop-joining`, "POST", {});
  expect((await p.request(`/sessions/${s.id}`)).state).toBe("WAITING_ROOM");
  await p.request(`/sessions/${s.id}/start`, "POST", {});
  p.role("STUDENT");
  const active = await p.request(`/sessions/${s.id}`);
  expect(active.questions[0].correct).toBeUndefined();
  await p.request(
    `/sessions/${s.id}/answers/${active.questions[0].id}`,
    "PUT",
    { choice: 1, revision: 1 },
  );
  await p.request(
    `/sessions/${s.id}/answers/${active.questions[0].id}`,
    "DELETE",
    {},
  );
  expect((await p.request(`/sessions/${s.id}`)).answers).toEqual([]);
  await p.request(
    `/sessions/${s.id}/answers/${active.questions[0].id}`,
    "PUT",
    { choice: 1, revision: 2 },
  );
  p.role("TEACHER");
  await expect(
    p.request(
      `/sessions/${s.id}/answers/${active.questions[0].id}`,
      "DELETE",
      {},
    ),
  ).rejects.toThrow();
  await p.request(`/sessions/${s.id}/close`, "POST", {});
  p.role("STUDENT");
  await expect(
    p.request(
      `/sessions/${s.id}/answers/${active.questions[0].id}`,
      "DELETE",
      {},
    ),
  ).rejects.toThrow("không còn nhận đáp án");
  expect((await p.request(`/sessions/${s.id}`)).score).toBeUndefined();
  p.role("TEACHER");
  await p.request(`/sessions/${s.id}/release`, "POST", {});
  p.role("STUDENT");
  expect((await p.request(`/sessions/${s.id}`)).score).toBe(1);
  p.role("TEACHER");
  const analytics = await p.request(`/sessions/${s.id}/analytics`);
  expect(analytics.questions[0].correct_percentage).toBe(100);
  expect(analytics.knowledge[0].mastery).toBe(100);
});
