import { expect, it } from "vitest";
import { createPrototype } from "../src/preview/prototype";

it("starts an isolated empty school with only Admin and seeded grade/curriculum metadata", async () => {
  const p = createPrototype();
  const other = createPrototype();
  p.resetEmpty();
  const s = await p.request("/setup");
  expect(s.users).toHaveLength(1);
  for (const key of [
    "templates",
    "years",
    "classes",
    "profiles",
    "cohorts",
    "enrollments",
    "assignments",
    "parentLinks",
  ])
    expect(s[key]).toHaveLength(0);
  expect(s.grades.map((g: any) => g.id)).toEqual(["6", "7", "8", "9"]);
  expect(s.curriculum["6"].length).toBeGreaterThan(0);
  expect(p.overview().knowledge).toHaveLength(0);
  expect(p.overview().deliveries).toHaveLength(0);
  expect(p.overview().quizAttempts).toHaveLength(0);
  expect(
    p
      .overview()
      .subjects.every(
        (s: any) => s.published_count === 0 && s.lesson_count === 0,
      ),
  ).toBe(true);
  expect(p.overview().analytics).toEqual({});
  expect(p.overview().profile.results).toHaveLength(0);
  expect(other.overview().students.length).toBeGreaterThan(0);
  p.reset();
  expect(p.overview().students.length).toBeGreaterThan(0);
});

it("prepares selected classes atomically and never edits old years or templates", async () => {
  const p = createPrototype();
  p.resetEmpty();
  await p.request("/setup/templates", "POST", { name: "6A", grade: "6" });
  await p.request("/setup/templates", "POST", { name: "6B", grade: "6" });
  const s = await p.request("/setup");
  const a = s.templates[0].id;
  const choices = [{ templateId: a, name: "6A1" }];
  expect((await p.request("/setup")).years).toHaveLength(0);
  for (const classes of [
    [],
    [...choices, ...choices],
    [...choices, { templateId: "missing", name: "6C" }],
    [{ templateId: a, name: " " }],
  ]) {
    await expect(
      p.request("/setup/years", "POST", { name: "2026 – 2027", classes }),
    ).rejects.toThrow();
    expect((await p.request("/setup")).years).toHaveLength(0);
    expect((await p.request("/setup")).classes).toHaveLength(0);
  }
  const year = await p.request("/setup/years", "POST", {
    name: "2026 – 2027",
    classes: choices,
  });
  const before = await p.request("/setup");
  expect(before.classes.map((c: any) => c.name)).toEqual(["6A1"]);
  expect(before.templates.map((t: any) => t.name)).toEqual(["6A", "6B"]);
  expect(before.enrollments).toHaveLength(0);
  await expect(
    p.request("/setup/years", "POST", { name: "2026-2027", classes: choices }),
  ).rejects.toThrow("đã tồn tại");
  await p.request("/setup/templates", "POST", { id: a, name: "6C" });
  await p.request("/setup/years", "POST", { name: "2027 – 2028" });
  const after = await p.request("/setup");
  expect(
    after.classes.filter((c: any) => c.academic_year_id === year.id),
  ).toEqual(before.classes);
  expect(after.templates[0].name).toBe("6C");
  await expect(
    p.request("/setup/templates", "POST", { name: "6c", grade: "6" }),
  ).rejects.toThrow("đã tồn tại");
});
