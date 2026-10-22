import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createPrototype } from "../src/preview/prototype";
import {
  StudentManagement,
  StaffForm,
  CurriculumOverview,
  canIssueAccount,
  hasPublishedSource,
} from "../src/features/school/setup/SchoolManagementViews";
import { cohortReadOnly } from "../src/features/school/setup/setupAdmission";

const callbacks = {
  busy: false,
  detail: () => {},
  parent: () => {},
  reset: () => {},
  issue: async () => true,
  openCohorts: () => {},
};
it("defaults to student management and isolates unissued accounts without a year filter", async () => {
  const p = createPrototype();
  p.resetSetupDemo();
  const data = await p.request("/setup");
  const html = renderToStaticMarkup(
    <StudentManagement data={data} {...callbacks} />,
  );
  expect(html).toContain("Học sinh");
  expect(html).toContain("Phụ huynh");
  expect(html).toContain("Cấp tài khoản");
  expect(html).not.toContain("Tất cả năm học");
  expect(html).not.toContain('type="checkbox"');
  const issue = renderToStaticMarkup(
    <StudentManagement data={data} initialTab="issue" {...callbacks} />,
  );
  expect(issue).toContain("Không có học sinh chờ cấp tài khoản");
  expect(issue).not.toContain("Học sinh minh họa 01");
  expect(canIssueAccount(data, data.profiles[0])).toBe(false);
});
it("groups a parent with multiple linked children into one table row", async () => {
  const p = createPrototype();
  p.resetSetupDemo();
  const data = await p.request("/setup");
  const kids = data.profiles.slice(0, 2);
  data.users.push({
    id: "guardian",
    name: "Phụ huynh chung",
    username: "ph.test",
    phone: "0901234567",
    roles: ["PARENT"],
    active: true,
  });
  data.parentLinks = kids.map((kid: any) => ({
    parent_id: "guardian",
    student_id: kid.id,
  }));
  const html = renderToStaticMarkup(
    <StudentManagement data={data} initialTab="parents" {...callbacks} />,
  );
  expect(html.match(/Phụ huynh chung/g)).toHaveLength(1);
  expect(html).toContain(kids[0].name);
  expect(html).toContain(kids[1].name);
  expect(html).toContain("0901234567");
});
it("uses one primary teaching subject by default and scope-correct curriculum sources", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  const data = await p.request("/setup");
  const html = renderToStaticMarkup(
    <StaffForm data={data} busy={false} save={() => {}} />,
  );
  expect(html).toContain("Môn giảng dạy chính");
  expect(html).toContain("Dạy thêm môn thứ hai");
  expect(html).not.toContain("Môn giảng dạy thứ hai");
  expect(html.match(/<select/g)).toHaveLength(2);
  const source = {
    sources: [
      { subject: "TIN6", grade: 6, status: "PUBLISHED" },
      { subject: "TOAN6", grade: 7, status: "READY_FOR_REVIEW" },
    ],
  };
  expect(hasPublishedSource(source, "TIN6", "6")).toBe(true);
  expect(hasPublishedSource(source, "TIN6", "7")).toBe(false);
  expect(hasPublishedSource(source, "TOAN6", "7")).toBe(false);
  const curriculum = renderToStaticMarkup(<CurriculumOverview data={data} />);
  expect(curriculum).toContain("Chọn khối chương trình");
  expect(curriculum).not.toContain("Các lớp kế thừa");
});
it("closes old cohort intake while preserving identity and next-year class placement", async () => {
  const p = createPrototype();
  const yearId = p.resetSetupDemo();
  const before = await p.request("/setup");
  const old = before.cohorts[0];
  const created = await p.request("/setup/cohorts", "POST", {
    name: "Khóa 2",
    code: "K02",
    entryYear: 2027,
  });
  const payload = {
    cohortId: old.id,
    entryGrade: "6",
    entryYearId: yearId,
    text: "Em mới\t2015-03-12",
    confirm: true,
  };
  await expect(
    p.request("/setup/profile-import", "POST", payload),
  ).rejects.toThrow("Khóa đã đóng");
  await expect(
    p.request("/setup/profiles", "POST", {
      cohortId: old.id,
      name: "Em mới",
      dob: "2015-03-12",
      entryGrade: "6",
      entryYearId: yearId,
    }),
  ).rejects.toThrow("Khóa đã đóng");
  expect((await p.request("/setup")).profiles).toHaveLength(40);
  await p.request("/setup/profile-import", "POST", {
    ...payload,
    cohortId: created.id,
  });
  const school = await p.request("/setup");
  const seven = school.classes.find(
    (c: any) => c.academic_year_id === yearId && c.name === "7A1",
  );
  await p.request("/setup/class", "POST", {
    classId: seven.id,
    studentIds: before.profiles.slice(0, 38).map((s: any) => s.id),
    confirm: true,
  });
  const after = await p.request("/setup");
  expect(after.profiles[0].cohortId).toBe(old.id);
  expect(after.profiles[0].username).toBe(before.profiles[0].username);
  expect(after.profiles[0].credentialsIssued).toBe(true);
  expect(
    cohortReadOnly(
      after.cohorts.find((c: any) => c.id === old.id),
      after.years,
    ),
  ).toBe(true);
  expect(
    cohortReadOnly(
      after.cohorts.find((c: any) => c.id === created.id),
      after.years,
    ),
  ).toBe(false);
  expect(
    after.enrollments.filter((e: any) => e.class_id === seven.id),
  ).toHaveLength(38);
});
it("closing cohort intake blocks stale import confirmation without consuming student codes", async () => {
  const p = createPrototype();
  p.resetEmpty();
  const cohort = await p.request("/setup/cohorts", "POST", {
    name: "Khóa 1",
    code: "K01",
    entryYear: 2026,
  });
  const payload = {
    cohortId: cohort.id,
    entryGrade: "6",
    text: "An\t2015-03-12",
  };
  await p.request("/setup/profile-import", "POST", payload);
  await p.request("/setup/close-cohort", "POST", { cohortId: cohort.id });
  await expect(
    p.request("/setup/profile-import", "POST", { ...payload, confirm: true }),
  ).rejects.toThrow("Khóa đã đóng");
  const data = await p.request("/setup");
  expect(data.profiles).toHaveLength(0);
  expect(data.cohorts[0].next).toBe(1);
  expect(
    cohortReadOnly({ entry_year: 2020 }, [
      { name: "2020 – 2021", status: "CLOSED" },
    ]),
  ).toBe(true);
});
it("rejects more than two teacher specialties atomically and accepts the optional second subject", async () => {
  const p = createPrototype();
  p.resetEmpty();
  const data = await p.request("/setup");
  const subjects = data.subjects.slice(0, 3).map((s: any) => s.code);
  await expect(
    p.request("/setup/staff", "POST", {
      name: "Cô An",
      username: "an",
      role: "TEACHER",
      subjects,
    }),
  ).rejects.toThrow("tối đa hai");
  expect((await p.request("/setup")).users).toHaveLength(1);
  await p.request("/setup/staff", "POST", {
    name: "Cô An",
    username: "an",
    role: "TEACHER",
    subjects: subjects.slice(0, 2),
  });
  const after = await p.request("/setup");
  expect(after.teaching).toHaveLength(2);
  expect(after.assignments).toHaveLength(0);
});
