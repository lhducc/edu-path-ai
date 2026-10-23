import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Context } from "../src/app/App";
import { StaffRegistry } from "../src/features/school/StaffRegistry";
import { Intake } from "../src/features/learning/LMS";

const ctx = {
  data: {},
  preview: false,
  notify() {},
  navigate() {},
} as unknown as Context;

it("keeps real staff permissions and assignments reachable inside the same workspace", () => {
  const accounts = renderToStaticMarkup(<StaffRegistry ctx={ctx} />);
  const assignments = renderToStaticMarkup(
    <StaffRegistry ctx={ctx} initialTab="assignments" />,
  );
  expect(accounts).toContain('aria-pressed="true">Tài khoản &amp; quyền');
  expect(assignments).toContain('aria-pressed="true">Phân công');
  expect(assignments).toContain("Thêm phân công");
});

it("separates real cohort management from student intake without duplicating both tables", () => {
  const cohorts = renderToStaticMarkup(<Intake ctx={ctx} view="cohorts" />);
  const students = renderToStaticMarkup(<Intake ctx={ctx} view="students" />);
  expect(cohorts).toContain("Danh mục khóa");
  expect(cohorts).not.toContain("Học sinh đã có mã");
  expect(cohorts).not.toContain("Nhập danh sách học sinh");
  expect(students).toContain("Học sinh đã có mã");
  expect(students).toContain("Tạo khóa học sinh");
  expect(students).not.toContain("Danh mục khóa");
});
