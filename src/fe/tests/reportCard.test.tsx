import { expect, it } from "vitest";
import { createPrototype } from "../src/preview/prototype";
import { gradeValue } from "../src/features/learning/ReportCard";

it("preserves explicit zero and the source denominator", () => {
  expect(gradeValue({ score: 0, max_score: 10 })).toBe("0");
  expect(gradeValue({ score: 2.5, max_score: 3 })).toBe("2,5/3");
});

it("shares the report-card contract across preview roles without draft leakage", async () => {
  const p = createPrototype();
  p.role("TEACHER");
  const data = p.overview(),
    student = data.students[0];
  const inGrade = {
    studentId: student.id,
    classId: "preview-6a",
    semester: 1,
    title: "ĐGTX bổ sung",
    score: 0,
    maxScore: 10,
    category: "REGULAR",
  };
  const grade = await p.request("/gradebook", "POST", inGrade);
  p.role("STUDENT");
  let card = await p.request(`/report-card?studentId=${student.id}`);
  expect(card.courses.map((course: any) => course.subject)).toEqual(["TIN6"]);
  expect(card.entries.some((g: any) => g.id === grade.id)).toBe(false);
  p.role("TEACHER");
  await p.request(`/gradebook/${grade.id}/publish`, "POST", { revision: 1 });
  p.role("STUDENT");
  card = await p.request(`/report-card?studentId=${student.id}`);
  expect(card.entries.find((g: any) => g.id === grade.id)?.score).toBe(0);
  expect(card.entries.filter((g: any) => g.category === "REGULAR").length).toBe(
    2,
  );
  const forbidden = data.students.find((s: any) => s.id !== student.id);
  await expect(
    p.request(`/report-card?studentId=${forbidden.id}`),
  ).rejects.toThrow();
  p.role("ADMIN");
  await p.request("/admin/classes/preview-6a/subjects", "PUT", {
    subjects: ["TIN6", "TOAN6"],
  });
  p.role("PARENT");
  expect(
    (await p.request(`/report-card?studentId=${student.id}`)).courses.map(
      (course: any) => course.subject,
    ),
  ).toEqual(["TIN6", "TOAN6"]);
  expect(
    (await p.request(`/report-card?studentId=${student.id}`)).entries,
  ).toEqual(card.entries);
});
