import { expect, it } from "vitest";
import { classReportHtml } from "../src/features/school/setup/classReport";
import { renderToStaticMarkup } from "react-dom/server";
import { AccountHandover } from "../src/features/school/setup/AccountHandover";
import { createPrototype } from "../src/preview/prototype";
import { ClassSetup } from "../src/features/school/setup/ClassSetup";
import type { Context } from "../src/app/App";
it("keeps preview curriculum drafts separate from confirmed class subjects", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  await p.request("/setup/subjects", "POST", {
    code: "MATH",
    name: "Toán",
    grades: ["6"],
  });
  const data = await p.request("/setup");
  const cls = data.classes.find((c: any) => c.name === "6A1");
  const before = data.classSubjects
    .filter((row: any) => row.class_id === cls.id)
    .map((row: any) => row.subject);
  const input = {
    classId: cls.id,
    revision: cls.revision || 0,
    studentIds: [],
    teachers: {},
    subjects: [...before, "MATH"],
    staffOnly: true,
    confirm: false,
  };
  await p.request("/setup/class", "POST", input);
  let saved = await p.request("/setup");
  expect(
    saved.classSubjects
      .filter((row: any) => row.class_id === cls.id)
      .map((row: any) => row.subject),
  ).toEqual(before);
  await p.request("/setup/class", "POST", {
    ...input,
    revision: input.revision + 1,
    confirm: true,
  });
  saved = await p.request("/setup");
  expect(
    saved.classSubjects
      .filter((row: any) => row.class_id === cls.id)
      .map((row: any) => row.subject),
  ).toContain("MATH");
  expect(saved.enrollments).toHaveLength(data.enrollments.length);
  await expect(
    p.request("/setup/class", "POST", { ...input, confirm: true }),
  ).rejects.toThrow();
});
it("prints teacher-first lists and card diagrams without executing or loading untrusted profile content", () => {
  const html = classReportHtml({
    title: "6A <script>x</script>",
    school: "School",
    teachers: [{ name: "Teacher", role: "Tin học" }],
    students: [
      {
        name: "Student <img onerror=x>",
        student_code: "001",
        avatarUrl: "https://tracking.example/avatar.png",
      },
      { name: "Other", avatarUrl: "/\\evil.example/avatar.png" },
    ],
  });
  expect(html).toContain("Sơ đồ lớp");
  expect(html).toContain("Danh sách");
  expect(html).toContain("Cả hai phần");
  expect(html).toContain("break-before:page");
  expect(html).toContain("A4 landscape");
  expect(html).not.toContain("<script>");
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toContain("<img onerror=x>");
  expect(html).not.toContain("tracking.example");
  expect(html).not.toContain("evil.example");
  const table = html.slice(html.indexOf("<tbody>"));
  expect(table.indexOf("Teacher")).toBeLessThan(table.indexOf("Student"));
});
it("reopens issued account lists without showing or pretending to retrieve passwords", () => {
  const html = renderToStaticMarkup(
    <AccountHandover
      rows={[{ name: "Student", username: "k1001", issuedAccount: true }]}
      close={() => {}}
      notify={() => {}}
    />,
  );
  expect(html).toContain("k1001");
  expect(html).toContain("Không lưu mật khẩu");
  expect(html).toContain("Phiếu demo");
  expect(html).not.toContain('checked=""');
  expect(html).not.toContain("Đổi mật khẩu lần đầu");
});
it("shows curriculum editing and issued account handover for an existing class in both modes", async () => {
  const p = createPrototype();
  const user = p.role("ADMIN");
  const data = await p.request("/setup");
  const cls = data.classes.find((c: any) => c.name === "6A1");
  for (const prototype of [true, false]) {
    const ctx = {
      user,
      data: p.overview(),
      preview: false,
      prototype,
      notify() {},
      reload: async () => {},
      navigate() {},
    } as Context;
    const html = renderToStaticMarkup(
      <ClassSetup
        ctx={ctx}
        data={data}
        cls={cls}
        close={() => {}}
        reload={async () => {}}
      />,
    );
    expect(html).toContain("Sửa môn học");
    expect(html).toContain("Xem / Xuất tài khoản");
  }
});
