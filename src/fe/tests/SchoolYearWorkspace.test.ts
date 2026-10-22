import { expect, it } from "vitest";
import { createPrototype } from "../src/preview/prototype";
import { yearMetrics, yearReportDraft } from "../src/features/school/setup/schoolYearModel";
it("validates and retains staff contact information without partial creation", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  const value = {
    name: "Nhân sự kiểm thử",
    username: "staff.contact",
    role: "TEACHER",
    subjects: ["TIN6"],
    dob: "1990-02-28",
    phone: "0901234567",
    email: "staff@example.test",
    address: "Địa chỉ kiểm thử",
  };
  for (const invalid of [
    { dob: "2020-02-30" },
    { dob: "2200-01-01" },
    { email: "sai-email" },
    { phone: "abc" },
  ])
    await expect(
      p.request("/setup/staff", "POST", { ...value, ...invalid }),
    ).rejects.toThrow();
  const before = await p.request("/setup");
  expect(before.users.some((u: any) => u.username === value.username)).toBe(
    false,
  );
  const created = await p.request("/setup/staff", "POST", value);
  const after = await p.request("/setup");
  expect(after.users.find((u: any) => u.id === created.id)).toMatchObject(
    valueWithoutRole(value),
  );
});
function valueWithoutRole({ role, subjects, ...value }: any) {
  return value;
}
it("scopes year facts and avoids inventing academic results", () => {
  const data = {
    classes: [
      { id: "a", academic_year_id: "y", status: "READY" },
      { id: "b", academic_year_id: "old" },
    ],
    enrollments: [
      { year_id: "y", student_id: "s" },
      { year_id: "y", student_id: "s" },
      { year_id: "old", student_id: "old" },
    ],
    assignments: [
      { class_id: "a", role: "TEACHER", user_id: "t" },
      { class_id: "a", role: "TEACHER", user_id: "t" },
    ],
    grades: [
      { academic_year_id: "old", published_at: "yes", score: 9, max_score: 10 },
      { academic_year_id: "y", score: 10, max_score: 10 },
    ],
  };
  expect(yearMetrics(data, "y")).toEqual({
    classes: 1,
    students: 1,
    teachers: 1,
    readyClasses: 1,
    publishedResults: 0,
    averageScore: null,
  });
  expect(
    yearReportDraft("Trường", { name: "2027" }, yearMetrics(data, "y")),
  ).toContain("Chưa có kết quả học tập được công bố");
});
it("opens one operating year, requires a reviewed report, then locks history", async () => {
  const p = createPrototype();
  p.resetSetupDemo();
  let d = await p.request("/setup");
  const current = d.years.find((y: any) => y.status === "ACTIVE");
  const next = await p.request("/setup/years", "POST", { name: "2028 – 2029" });
  await expect(
    p.request("/setup/open-year", "POST", { yearId: next.id }),
  ).rejects.toThrow("Tổng kết");
  await expect(
    p.request("/setup/close-year", "POST", { yearId: current.id }),
  ).rejects.toThrow("rà soát");
  const report = await p.request("/setup/year-report", "POST", {
    yearId: current.id,
  });
  await p.request("/setup/year-report", "POST", {
    yearId: current.id,
    text: report.text,
    reviewed: true,
  });
  await p.request("/setup/close-year", "POST", { yearId: current.id });
  await expect(
    p.request("/setup/year-report", "POST", { yearId: current.id }),
  ).rejects.toThrow("đang hoạt động");
  await expect(
    p.request("/setup/classes", "POST", {
      yearId: current.id,
      name: "6A99",
      grade: "6",
    }),
  ).rejects.toThrow("chỉ được xem");
  await p.request("/setup/open-year", "POST", { yearId: next.id });
  d = await p.request("/setup");
  expect(d.years.find((y: any) => y.id === next.id).status).toBe("ACTIVE");
});
it("maps source classes per year without enrolling students or editing templates", async () => {
  const p = createPrototype();
  p.resetSetupDemo();
  const d = await p.request("/setup");
  const old = d.years.find((y: any) => y.status === "CLOSED"),
    source = d.classes.find(
      (c: any) => c.academic_year_id === old.id && c.name === "6A1",
    ),
    template = d.templates.find((t: any) => t.name === "7A1");
  const invalid = {
    name: "2029 – 2030",
    previousYearId: old.id,
    classes: [
      {
        templateId: template.id,
        name: "7B",
        sourceClassId: d.classes.find((c: any) => c.academic_year_id !== old.id)
          .id,
      },
    ],
  };
  await expect(p.request("/setup/years", "POST", invalid)).rejects.toThrow(
    "Lớp nguồn",
  );
  const created = await p.request("/setup/years", "POST", {
    ...invalid,
    classes: [
      { templateId: template.id, name: "7B", sourceClassId: source.id },
    ],
  });
  const after = await p.request("/setup"),
    cls = after.classes.find((c: any) => c.academic_year_id === created.id);
  expect(after.drafts[cls.id].sourceClassId).toBe(source.id);
  expect(after.drafts[cls.id].studentIds).toEqual([]);
  expect(after.drafts[cls.id].proposedStudentIds).toHaveLength(40);
  expect(after.templates).toEqual(d.templates);
});
it("adds special classes directly and rejects duplicate names", async () => {
  const p = createPrototype();
  p.resetSetupDemo();
  const d = await p.request("/setup"),
    year = d.years.find((y: any) => y.status === "ACTIVE");
  const c = await p.request("/setup/classes", "POST", {
    yearId: year.id,
    name: "6ĐB",
    grade: "6",
  });
  expect(c.name).toBe("6ĐB");
  expect(c.status).toBe("DRAFT");
  await expect(
    p.request("/setup/classes", "POST", {
      yearId: year.id,
      name: "6đb",
      grade: "6",
    }),
  ).rejects.toThrow("đã tồn tại");
});

it("respects an explicitly empty source instead of inheriting legacy template mapping", async () => {
  const p = createPrototype();
  p.resetSetupDemo();
  const d = await p.request("/setup"),
    old = d.years.find((y: any) => y.status === "CLOSED"),
    template = d.templates.find((t: any) => t.name === "7A1");
  const year = await p.request("/setup/years", "POST", {
    name: "2030 – 2031",
    previousYearId: old.id,
    classes: [{ templateId: template.id, name: "7C", sourceClassId: "" }],
  });
  const after = await p.request("/setup"),
    cls = after.classes.find((c: any) => c.academic_year_id === year.id);
  expect(after.drafts[cls.id].sourceClassId).toBe("");
  expect(after.drafts[cls.id].proposedStudentIds).toEqual([]);
});
it("rejects closing a year when facts changed after reviewing the report", async () => {
  const p = createPrototype();
  p.resetSetupDemo();
  const d = await p.request("/setup"),
    year = d.years.find((y: any) => y.status === "ACTIVE");
  const report = await p.request("/setup/year-report", "POST", {
    yearId: year.id,
  });
  await p.request("/setup/year-report", "POST", {
    yearId: year.id,
    text: report.text,
    reviewed: true,
  });
  await p.request("/setup/classes", "POST", {
    yearId: year.id,
    name: "6Z",
    grade: "6",
  });
  await expect(
    p.request("/setup/close-year", "POST", { yearId: year.id }),
  ).rejects.toThrow("Số liệu đã thay đổi");
});
