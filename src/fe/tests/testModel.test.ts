import { expect, it } from "vitest";
import {
  createTestPlan,
  generateVariants,
  needsAttention,
  participantScore,
  testFixtureDecks,
  testFixtureRoster,
  updateTestRoom,
  validateVariants,
  type TestConfig,
} from "../src/features/assessments/testModel";
import { createPrototype } from "../src/preview/prototype";
import type { Row } from "../src/shared/api/api";

it("assigns one code to a selected group atomically and rejects unknown students or non-waiting states", () => {
  let next = plan();
  next.allocation = "MANUAL";
  expect(() =>
    updateTestRoom(next, "test-0", "ASSIGN_MANY", "", "101", Date.now(), [
      "bad",
    ]),
  ).toThrow();
  next = updateTestRoom(next, "test-0", "OPEN");
  const ids = next.rooms[0].participants.slice(0, 3).map((p) => p.id);
  expect(() =>
    updateTestRoom(next, "test-0", "ASSIGN_MANY", "", "101", Date.now(), [
      ...ids,
      "bad",
    ]),
  ).toThrow("hợp lệ");
  expect(next.rooms[0].participants.every((p) => !p.variant)).toBe(true);
  const saved = updateTestRoom(
    next,
    "test-0",
    "ASSIGN_MANY",
    "",
    "101",
    Date.now(),
    ids,
  );
  expect(
    saved.rooms[0].participants.filter((p) => p.variant === "101"),
  ).toHaveLength(3);
  expect(saved.rooms[1]).toEqual(next.rooms[1]);
  expect(() =>
    updateTestRoom(
      { ...next, allocation: "BALANCED" },
      "test-0",
      "ASSIGN_MANY",
      "",
      "101",
      Date.now(),
      ids,
    ),
  ).toThrow();
  expect(() =>
    updateTestRoom(next, "test-0", "ASSIGN_MANY", "", "404", Date.now(), ids),
  ).toThrow();
});

it("passes batch assignments through the isolated adapter without changing unselected students", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const saved = await p.request("/test-plans", "POST", {
    config: { ...config, allocation: "MANUAL" },
    variants: [{ code: "101", questions: decks[0].questions }],
    sourceIds: [decks[0].id],
    classIds: ["preview-6a"],
    subject: "TIN6",
    grade: 6,
    synthetic: true,
  });
  const room = saved.rooms[0];
  const path = `/test-plans/${saved.id}/rooms/${room.id}`;
  await p.request(path, "POST", { action: "OPEN" });
  const ids = room.participants.slice(0, 2).map((student: Row) => student.id);
  const result = await p.request(path, "POST", {
    action: "ASSIGN_MANY",
    studentIds: ids,
    value: "101",
  });
  expect(
    result.rooms[0].participants.filter((student: Row) => student.variant),
  ).toHaveLength(2);
});

const decks = testFixtureDecks();
const classes = [
  { id: "a", name: "6A1" },
  { id: "b", name: "6A2" },
];
const config: TestConfig = {
  title: "Kiểm tra",
  duration: 15,
  questionCount: 20,
  mode: "COMMON",
  allocation: "BALANCED",
  shuffleQuestions: false,
  shuffleChoices: false,
};
function plan() {
  return createTestPlan(
    config,
    [{ code: "101", questions: decks[0].questions }],
    classes,
    testFixtureRoster(classes),
    {
      id: "test",
      owner: "teacher",
      subject: "TIN6",
      grade: 6,
      synthetic: true,
    },
  );
}
const allocation = ["p2", "p3"].flatMap((unitId) =>
  ["EASY", "MEDIUM"].map((difficulty) => ({ unitId, difficulty, count: 5 })),
);

it("restarts only an explicitly synthetic demo room without touching the other class or snapshots", () => {
  let next = plan();
  const otherRoom = structuredClone(next.rooms[1]);
  const variants = structuredClone(next.variants);
  next = updateTestRoom(next, "test-0", "OPEN");
  next = updateTestRoom(next, "test-0", "JOIN_ALL");
  next = updateTestRoom(next, "test-0", "START");
  next = updateTestRoom(next, "test-0", "PROGRESS");
  next = updateTestRoom(next, "test-0", "RESET_DEMO");
  expect(next.rooms[0].state).toBe("CREATED");
  expect(
    next.rooms[0].participants.every(
      (p) => !p.joined && !p.questions.length && !Object.keys(p.answers).length,
    ),
  ).toBe(true);
  expect(next.rooms[0].endAt).toBeUndefined();
  expect(next.rooms[1]).toEqual(otherRoom);
  expect(next.variants).toEqual(variants);
  expect(() =>
    updateTestRoom({ ...next, synthetic: false }, "test-0", "RESET_DEMO"),
  ).toThrow("tổng hợp");
});

it("keeps unapproved choice ordering and refuses to split grouped question order", () => {
  let next = plan();
  next.shuffleChoices = true;
  next.variants[0].questions.forEach((q) => {
    q.shuffleSafe = false;
  });
  next = updateTestRoom(next, "test-0", "OPEN");
  next = updateTestRoom(next, "test-0", "JOIN_ALL");
  const grouped = structuredClone(next);
  grouped.shuffleQuestions = true;
  grouped.variants[0].questions[0].groupId = "reading";
  expect(() => updateTestRoom(grouped, "test-0", "START")).toThrow(
    "ngữ liệu nhóm",
  );
  next = updateTestRoom(next, "test-0", "START");
  expect(next.rooms[0].participants[0].questions).toEqual(
    next.variants[0].questions,
  );
});

it("draws unique content sets with the exact knowledge/difficulty distribution and no duplicate question", () => {
  const variants = generateVariants(decks[1].questions, allocation, 4);
  expect(
    new Set(
      variants.map((v) =>
        v.questions
          .map((q) => q.id)
          .sort()
          .join(),
      ),
    ).size,
  ).toBe(4);
  for (const v of variants) {
    expect(v.questions).toHaveLength(20);
    expect(new Set(v.questions.map((q) => q.id)).size).toBe(20);
    for (const a of allocation)
      expect(
        v.questions.filter(
          (q) => q.unitId === a.unitId && q.difficulty === a.difficulty,
        ),
      ).toHaveLength(5);
  }
  expect(() =>
    generateVariants(
      decks[1].questions,
      [{ unitId: "p1", difficulty: "HARD", count: 1 }],
      2,
    ),
  ).toThrow("chỉ có 0");
  expect(() => generateVariants(decks[0].questions, allocation, 2)).toThrow(
    "chưa tạo được",
  );
});

it("rejects inequivalent manual codes, duplicate codes and duplicate questions", () => {
  const variants = [
    { code: "101", questions: decks[0].questions },
    { code: "102", questions: decks[2].questions },
  ];
  expect(() => validateVariants(variants, 20, "MANUAL")).not.toThrow();
  expect(() =>
    validateVariants(
      [variants[0], { ...variants[1], code: "101" }],
      20,
      "MANUAL",
    ),
  ).toThrow("Mã đề");
  expect(() =>
    validateVariants(
      [
        variants[0],
        { ...variants[1], questions: variants[1].questions.slice(1) },
      ],
      20,
      "MANUAL",
    ),
  ).toThrow("cùng số câu");
  expect(() =>
    validateVariants(
      [
        {
          ...variants[0],
          questions: [
            ...variants[0].questions.slice(1),
            variants[0].questions[1],
          ],
        },
      ],
      20,
      "COMMON",
    ),
  ).toThrow("lặp câu");
  expect(() =>
    validateVariants(
      [
        variants[0],
        {
          ...variants[1],
          questions: variants[1].questions.map((q: Row) => ({
            ...q,
            weight: 2,
          })),
        },
      ],
      20,
      "MANUAL",
    ),
  ).toThrow("trọng số");
});

it("freezes source contents, isolates class sessions and rejects invalid transitions including late join", () => {
  const initial = plan();
  const originalStem = initial.variants[0].questions[0].stem;
  const working = structuredClone(decks[0].questions);
  working[0].stem = "Changed";
  expect(initial.variants[0].questions[0].stem).toBe(originalStem);
  expect(() => updateTestRoom(initial, "test-0", "START")).toThrow(
    "trạng thái",
  );
  let next = updateTestRoom(initial, "test-0", "OPEN");
  expect(() => updateTestRoom(next, "test-0", "START")).toThrow("Chưa có");
  next = updateTestRoom(
    next,
    "test-0",
    "JOIN",
    next.rooms[0].participants[0].id,
  );
  next = updateTestRoom(next, "test-0", "START", "", "", 1000);
  expect(next.rooms[0].endAt).toBe(901000);
  expect(next.rooms[1]).toEqual(initial.rooms[1]);
  expect(() => updateTestRoom(next, "test-0", "START")).toThrow();
  expect(() => updateTestRoom(next, "test-0", "JOIN_ALL")).toThrow();
  expect(() =>
    updateTestRoom(next, "test-0", "PROGRESS", "", "", 901000),
  ).toThrow("hết giờ");
});

it("balances assignment, preserves question/choice mappings through reconnect, and keeps submission independent of events", () => {
  let next = plan();
  next.mode = "MANUAL";
  next.shuffleQuestions = true;
  next.shuffleChoices = true;
  next.variants.push({
    code: "102",
    questions: structuredClone(decks[2].questions),
  });
  next = updateTestRoom(next, "test-0", "OPEN");
  next = updateTestRoom(next, "test-0", "JOIN_ALL");
  next = updateTestRoom(next, "test-0", "START");
  const codes = next.rooms[0].participants.map((p) => p.variant);
  expect(codes.filter((c) => c === "101")).toHaveLength(20);
  expect(codes.filter((c) => c === "102")).toHaveLength(20);
  const student = next.rooms[0].participants[0];
  for (const q of student.questions) {
    const original = next.variants
      .find((v) => v.code === student.variant)!
      .questions.find((x) => x.id === q.id)!;
    expect(q.choices[q.correct]).toBe(original.choices[original.correct]);
  }
  next = updateTestRoom(next, "test-0", "PROGRESS");
  const saved = structuredClone(next.rooms[0].participants[0]);
  next = updateTestRoom(next, "test-0", "DISCONNECTED", student.id);
  expect(needsAttention(next.rooms[0].participants[0])).toBe(true);
  expect(() => updateTestRoom(next, "test-0", "SUBMIT", student.id)).toThrow(
    "mất kết nối",
  );
  next = updateTestRoom(next, "test-0", "RECONNECTED", student.id);
  expect(next.rooms[0].participants[0].questions).toEqual(saved.questions);
  expect(next.rooms[0].participants[0].answers).toEqual(saved.answers);
  expect(next.rooms[0].participants[0].variant).toBe(saved.variant);
  next = updateTestRoom(next, "test-0", "SUBMIT", student.id);
  expect(needsAttention(next.rooms[0].participants[0])).toBe(false);
  expect(next.rooms[0].participants[0].events).toHaveLength(2);
  expect(() => updateTestRoom(next, "test-0", "TAB_BLUR", student.id)).toThrow(
    "đang làm bài",
  );
});

it("requires manual assignments, deduplicates repeated signals, and grades only saved responses on close", () => {
  let next = plan();
  next.allocation = "MANUAL";
  next = updateTestRoom(next, "test-0", "OPEN");
  next = updateTestRoom(
    next,
    "test-0",
    "JOIN",
    next.rooms[0].participants[0].id,
  );
  const studentId = next.rooms[0].participants[0].id;
  expect(() => updateTestRoom(next, "test-0", "START")).toThrow("Gán mã");
  next = updateTestRoom(next, "test-0", "ASSIGN", studentId, "101");
  next = updateTestRoom(next, "test-0", "START");
  next = updateTestRoom(next, "test-0", "PROGRESS");
  next = updateTestRoom(next, "test-0", "TAB_BLUR", studentId);
  next = updateTestRoom(next, "test-0", "TAB_BLUR", studentId);
  expect(next.rooms[0].participants[0].events).toHaveLength(1);
  next = updateTestRoom(next, "test-0", "FOCUS_RETURN", studentId);
  expect(needsAttention(next.rooms[0].participants[0])).toBe(false);
  expect(() => updateTestRoom(next, "test-0", "RELEASE")).toThrow();
  next = updateTestRoom(next, "test-0", "CLOSE");
  expect(next.rooms[0].released).toBe(false);
  expect(next.rooms[0].participants.filter((p) => p.submitted)).toHaveLength(1);
  expect(Object.keys(next.rooms[0].participants[0].answers)).toHaveLength(1);
  expect(participantScore(next.rooms[0].participants[0])).toBe(0);
  next = updateTestRoom(next, "test-0", "RELEASE");
  expect(next.rooms[0].released).toBe(true);
  expect(() => updateTestRoom(next, "test-0", "PROGRESS")).toThrow();
});

it("isolates new FE plans from official results and checks actor, source review and class scopes in the adapter", async () => {
  const p = createPrototype();
  await expect(p.request("/test-plans")).rejects.toThrow("Vai trò");
  p.role("TEACHER");
  const before = p.overview().profile;
  const input = {
    config,
    variants: [{ code: "101", questions: decks[0].questions }],
    sourceIds: [decks[0].id],
    classIds: ["preview-6a", "preview-6a2"],
    subject: "TIN6",
    grade: 6,
    synthetic: true,
  };
  const saved = await p.request("/test-plans", "POST", input);
  expect(saved.rooms.map((r: any) => r.participants.length)).toEqual([40, 40]);
  await expect(
    p.request("/test-plans", "POST", { ...input, classIds: ["preview-7a"] }),
  ).rejects.toThrow("phân công");
  await expect(
    p.request("/test-plans", "POST", {
      ...input,
      variants: [
        {
          code: "101",
          questions: input.variants[0].questions.map((q: Row) => ({
            ...q,
            correct: 2,
          })),
        },
      ],
    }),
  ).rejects.toThrow("đã duyệt");
  const source = (await p.request("/decks")).find(
    (d: any) => d.id === decks[0].id,
  );
  await p.request("/decks", "POST", {
    ...source,
    title: "Edited",
    reviewed: false,
  });
  await expect(p.request("/test-plans", "POST", input)).rejects.toThrow(
    "đã duyệt",
  );
  expect((await p.request(`/test-plans/${saved.id}`)).variants).toEqual(
    saved.variants,
  );
  expect(p.overview().profile).toEqual(before);
  p.role("PARENT");
  expect(p.overview().testPlans).toEqual([]);
  expect(await p.request("/decks")).toEqual([]);
  await expect(p.request(`/test-plans/${saved.id}`)).rejects.toThrow("Vai trò");
  p.reset();
  p.role("TEACHER");
  expect(await p.request("/test-plans")).toEqual([]);
});

it("projects current preview room summaries without exposing test contents to other roles", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const saved = await p.request("/test-plans", "POST", {
    config,
    variants: [{ code: "101", questions: decks[0].questions }],
    sourceIds: [decks[0].id],
    classIds: ["preview-6a"],
    subject: "TIN6",
    grade: 6,
    synthetic: true,
  });
  const room = saved.rooms[0];
  const path = `/test-plans/${saved.id}/rooms/${room.id}`;
  const summary = async () =>
    (await p.request("/overview")).sessions.find((s: Row) => s.id === room.id);
  await p.request(path, "POST", { action: "OPEN" });
  expect(await summary()).toEqual({
    id: room.id,
    title: saved.title,
    state: "WAITING_ROOM",
    join_code: room.joinCode,
  });
  await p.request(path, "POST", { action: "JOIN_ALL" });
  await p.request(path, "POST", { action: "START" });
  expect((await summary()).state).toBe("IN_PROGRESS");
  await p.request(path, "POST", { action: "CLOSE" });
  expect((await summary()).state).toBe("COMPLETED");
  for (const role of ["PARENT", "STUDENT", "SUBJECT_HEAD"]) {
    p.role(role);
    expect(await summary()).toBeUndefined();
  }
  p.role("ADMIN");
  await p.request("/admin/assignments/remove", "POST", {
    userId: "preview-teacher",
    role: "TEACHER",
    subject: "TIN6",
    classId: "preview-6a",
  });
  p.role("TEACHER");
  expect(await summary()).toBeUndefined();
});

it("removes access to a multi-class plan when a teaching assignment is revoked", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const saved = await p.request("/test-plans", "POST", {
    config,
    variants: [{ code: "101", questions: decks[0].questions }],
    sourceIds: [decks[0].id],
    classIds: ["preview-6a", "preview-6a2"],
    subject: "TIN6",
    grade: 6,
    synthetic: true,
  });
  p.role("ADMIN");
  await p.request("/admin/assignments/remove", "POST", {
    userId: "preview-teacher",
    role: "TEACHER",
    subject: "TIN6",
    classId: "preview-6a2",
  });
  p.role("TEACHER");
  expect(await p.request("/test-plans")).toEqual([]);
  await expect(p.request(`/test-plans/${saved.id}`)).rejects.toThrow("phạm vi");
});
