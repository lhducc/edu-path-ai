import { expect, it } from "vitest";
import { createPrototype } from "../src/preview/prototype";
import { classEligibility, yearReadOnly } from "../src/features/school/setup/setupAdmission";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { ClassSetup } from "../src/features/school/setup/ClassSetup";
import { printSheetHtml } from "../src/features/school/setup/setupExport";

async function school() {
  const p = createPrototype();
  p.resetEmpty();
  for (const [name, grade] of [
    ["6A", "6"],
    ["6B", "6"],
    ["7A", "7"],
  ])
    await p.request("/setup/templates", "POST", { name, grade });
  const year = await p.request("/setup/years", "POST", { name: "2026 – 2027" });
  await p.request("/setup/cohorts", "POST", {
    name: "Khóa 1",
    code: "K01",
    entryYear: 2026,
  });
  const data = await p.request("/setup");
  return {
    p,
    year,
    cohortId: data.cohorts[0].id,
    a: data.classes.find((c: any) => c.name === "6A"),
    b: data.classes.find((c: any) => c.name === "6B"),
  };
}

it("previews imports without consuming codes and rejects all rows atomically when one row is wrong", async () => {
  const { p, cohortId, year } = await school();
  const payload = {
    cohortId,
    entryGrade: "6",
    entryYearId: year.id,
    text: "Nguyễn Minh Anh\t2015-02-28\tNguyễn An\t0901234567\nBảo\t2015-02-30",
  };
  const preview = await p.request("/setup/profile-import", "POST", payload);
  expect(preview.rows[0].error).toBe("");
  expect(preview.rows[1].error).not.toBe("");
  await expect(
    p.request("/setup/profile-import", "POST", { ...payload, confirm: true }),
  ).rejects.toThrow("chưa có hồ sơ");
  expect((await p.request("/setup")).profiles).toHaveLength(0);
  const good = {
    ...payload,
    text: "Nguyễn Minh Anh\t2015-02-28\tNguyễn An\t0901234567\nBảo\t2015-02-27",
  };
  expect(
    (await p.request("/setup/profile-import", "POST", good)).rows[0].code,
  ).toBe(preview.rows[0].code);
  await p.request("/setup/profile-import", "POST", { ...good, confirm: true });
  const saved = await p.request("/setup");
  expect(saved.profiles).toHaveLength(2);
  expect(saved.users).toHaveLength(1);
  expect(saved.profiles[0].guardianName).toBe("Nguyễn An");
  expect(saved.profiles[0].credentialsIssued).toBe(false);
  await expect(
    p.request("/setup/profile-import", "POST", { ...good, confirm: true }),
  ).rejects.toThrow();
  expect((await p.request("/setup")).profiles).toHaveLength(2);
});

it("enforces intake grade, saves drafts without enrollment, then issues exactly once after confirmation", async () => {
  const { p, cohortId, year, a } = await school();
  const student = await p.request("/setup/profiles", "POST", {
    cohortId,
    name: "Lan",
    dob: "2015-01-01",
    entryGrade: "6",
    entryYearId: year.id,
  });
  const seven = (await p.request("/setup")).classes.find(
    (c: any) => c.name === "7A",
  );
  await expect(
    p.request("/setup/class", "POST", {
      classId: seven.id,
      studentIds: [student.id],
      confirm: true,
    }),
  ).rejects.toThrow("điều kiện");
  await expect(
    p.request("/setup/credentials", "POST", { studentIds: [student.id] }),
  ).rejects.toThrow("sau khi");
  await p.request("/setup/class", "POST", {
    classId: a.id,
    studentIds: [student.id],
    teachers: {},
    revision: 0,
    confirm: false,
  });
  expect((await p.request("/setup")).enrollments).toHaveLength(0);
  await expect(
    p.request("/setup/class", "POST", {
      classId: a.id,
      studentIds: [student.id],
      teachers: {},
      revision: 0,
      confirm: true,
    }),
  ).rejects.toThrow("đã thay đổi");
  await p.request("/setup/class", "POST", {
    classId: a.id,
    studentIds: [student.id],
    teachers: {},
    revision: 1,
    confirm: true,
  });
  const result = await p.request("/setup/credentials", "POST", {
    studentIds: [student.id, student.id],
  });
  expect(result).toHaveLength(1);
  expect(result[0].className).toBe("6A");
  expect(JSON.stringify(await p.request("/setup"))).not.toContain(
    result[0].password,
  );
  await expect(
    p.request("/setup/credentials", "POST", { studentIds: [student.id] }),
  ).rejects.toThrow("đã được cấp");
  await p.request("/setup/account-state", "POST", { userId: student.id });
  expect(
    (await p.request("/setup")).users.find((u: any) => u.id === student.id)
      .mustChangePassword,
  ).toBe(false);
  const reset = await p.request("/setup/reset-account", "POST", {
    userId: student.id,
  });
  expect(reset.password).not.toBe(result[0].password);
  expect(JSON.stringify(await p.request("/setup"))).not.toContain(
    reset.password,
  );
});

it("keeps teacher specialties distinct from teaching rights and blocks a second homeroom in the same year", async () => {
  const { p, a, b, cohortId } = await school();
  const teacher = await p.request("/setup/staff", "POST", {
    name: "Cô Lan",
    username: "lan",
    role: "TEACHER",
    subjects: ["TIN6"],
  });
  expect((await p.request("/setup")).assignments).toHaveLength(0);
  const first = await p.request("/setup/profiles", "POST", {
    name: "Một",
    dob: "2015-01-01",
    cohortId,
    entryGrade: "6",
  });
  const second = await p.request("/setup/profiles", "POST", {
    name: "Hai",
    dob: "2015-01-01",
    cohortId,
    entryGrade: "6",
  });
  await p.request("/setup/class", "POST", {
    classId: a.id,
    studentIds: [first.id],
    homeroom: teacher.id,
    teachers: { TIN6: teacher.id },
    confirm: true,
  });
  await expect(
    p.request("/setup/class", "POST", {
      classId: b.id,
      studentIds: [second.id],
      homeroom: teacher.id,
      teachers: {},
      confirm: true,
    }),
  ).rejects.toThrow("chủ nhiệm lớp khác");
  await p.request("/setup/class", "POST", {
    classId: b.id,
    studentIds: [second.id],
    teachers: { TIN6: teacher.id },
    confirm: true,
  });
  expect(
    (await p.request("/setup")).assignments.filter(
      (v: any) => v.user_id === teacher.id,
    ),
  ).toHaveLength(2);
  await p.request("/setup/release-homeroom", "POST", { classId: a.id });
  await p.request("/setup/class", "POST", {
    classId: b.id,
    studentIds: [second.id],
    homeroom: teacher.id,
    teachers: { TIN6: teacher.id },
    staffOnly: true,
    confirm: true,
  });
  const final = await p.request("/setup");
  expect(final.homeroom[b.id]).toBe(teacher.id);
  expect(final.homeroom[a.id]).toBeUndefined();
  expect(final.enrollments).toHaveLength(2);
});

it("requires explicit promotion/retention and preserves cohort, account and enrollment history", async () => {
  const { p, a, cohortId, year } = await school();
  const promoted = await p.request("/setup/profiles", "POST", {
    cohortId,
    name: "Lên lớp",
    dob: "2015-01-01",
    entryGrade: "6",
  });
  const retained = await p.request("/setup/profiles", "POST", {
    cohortId,
    name: "Lưu ban",
    dob: "2015-01-01",
    entryGrade: "6",
  });
  await p.request("/setup/class", "POST", {
    classId: a.id,
    studentIds: [promoted.id, retained.id],
    confirm: true,
  });
  await p.request("/setup/credentials", "POST", {
    studentIds: [promoted.id, retained.id],
  });
  const next = await p.request("/setup/years", "POST", {
    name: "2027 – 2028",
    previousYearId: year.id,
  });
  const before = await p.request("/setup");
  const seven = before.classes.find(
    (c: any) => c.name === "7A" && c.academic_year_id === next.id,
  );
  const six = before.classes.find(
    (c: any) => c.name === "6A" && c.academic_year_id === next.id,
  );
  expect(classEligibility(before, seven, promoted).eligible).toBe(false);
  await p.request("/setup/eligibility", "POST", {
    studentId: promoted.id,
    yearId: next.id,
    grade: "7",
    reason: "PROMOTED",
  });
  await p.request("/setup/eligibility", "POST", {
    studentId: retained.id,
    yearId: next.id,
    grade: "6",
    reason: "RETAINED",
  });
  await p.request("/setup/class", "POST", {
    classId: seven.id,
    studentIds: [promoted.id],
    confirm: true,
  });
  await p.request("/setup/class", "POST", {
    classId: six.id,
    studentIds: [retained.id],
    confirm: true,
  });
  const final = await p.request("/setup");
  expect(final.enrollments).toHaveLength(4);
  expect(final.enrollments.filter((e: any) => !e.ended_at)).toHaveLength(2);
  expect(final.profiles.map((s: any) => s.cohortId)).toEqual([
    cohortId,
    cohortId,
  ]);
  expect(
    final.users.filter((u: any) => u.roles.includes("STUDENT")),
  ).toHaveLength(2);
  await expect(
    p.request("/setup/credentials", "POST", { studentIds: [retained.id] }),
  ).rejects.toThrow("đã được cấp");
});

it("does not partially confirm batch outcomes and scopes generated accounts to their real class/family", async () => {
  const { p, a, cohortId, year } = await school();
  const student = await p.request("/setup/profiles", "POST", {
    cohortId,
    name: "Học sinh",
    dob: "2015-01-01",
    entryGrade: "6",
  });
  await p.request("/setup/class", "POST", {
    classId: a.id,
    studentIds: [student.id],
    confirm: true,
  });
  await p.request("/setup/credentials", "POST", { studentIds: [student.id] });
  const next = await p.request("/setup/years", "POST", {
    name: "2027–2028",
    previousYearId: year.id,
  });
  await expect(
    p.request("/setup/eligibility-batch", "POST", {
      studentIds: [student.id, "missing"],
      yearId: next.id,
      grade: "7",
      reason: "PROMOTED",
    }),
  ).rejects.toThrow();
  expect((await p.request("/setup")).eligibility).toHaveLength(0);
  await p.request("/setup/eligibility-batch", "POST", {
    studentIds: [student.id],
    yearId: next.id,
    grade: "7",
    reason: "PROMOTED",
  });
  expect((await p.request("/setup")).eligibility).toHaveLength(1);
  const parent = await p.request("/setup/parent", "POST", {
    studentId: student.id,
    name: "Người giám hộ",
    verified: true,
  });
  const identity = p.role("STUDENT", student.id);
  expect(
    identity.assignments.every((assignment) => assignment.classId === a.id),
  ).toBe(true);
  await expect(
    p.request("/setup/reset-account", "POST", { userId: student.id }),
  ).rejects.toThrow("Vai trò");
  p.role("PARENT", parent.id);
  expect(p.overview().children.map((c: any) => c.id)).toEqual([student.id]);
  await expect(p.request("/setup")).rejects.toThrow("Vai trò");
});

it("links a verified guardian to two children without auto-merging equal phone numbers", async () => {
  const { p, a, cohortId } = await school();
  const children = [];
  for (const name of ["Con một", "Con hai"])
    children.push(
      await p.request("/setup/profiles", "POST", {
        name,
        cohortId,
        dob: "2015-01-01",
      }),
    );
  await p.request("/setup/class", "POST", {
    classId: a.id,
    studentIds: children.map((s) => s.id),
    confirm: true,
  });
  await p.request("/setup/credentials", "POST", {
    studentIds: children.map((s) => s.id),
  });
  await expect(
    p.request("/setup/parent", "POST", {
      studentId: children[0].id,
      name: "Mẹ",
      phone: "0901234567",
    }),
  ).rejects.toThrow("xác minh");
  expect((await p.request("/setup")).parentLinks).toHaveLength(0);
  const parent = await p.request("/setup/parent", "POST", {
    studentId: children[0].id,
    name: "Mẹ",
    phone: "0901234567",
    verified: true,
  });
  expect(parent.username).toBe(`ph.${children[0].username}`);
  expect(
    await p.request("/setup/parent", "POST", {
      studentId: children[1].id,
      parentId: parent.id,
      verified: true,
    }),
  ).toBeNull();
  const final = await p.request("/setup");
  expect(
    final.users.filter((u: any) => u.roles.includes("PARENT")),
  ).toHaveLength(1);
  expect(final.parentLinks).toHaveLength(2);
  expect(JSON.stringify(final)).not.toContain(parent.password);
});

it("provides a reusable 40-student progression fixture and keeps the old class visible after promotion", async () => {
  const p = createPrototype();
  const nextId = p.resetSetupDemo();
  const initial = await p.request("/setup");
  expect(initial.profiles).toHaveLength(40);
  expect(p.overview().deliveries).toHaveLength(0);
  expect(
    p.overview().students.every((s: any) => s.class_ids.length === 1),
  ).toBe(true);
  expect(
    initial.eligibility.filter((e: any) => e.reason === "PROMOTED"),
  ).toHaveLength(38);
  expect(
    initial.eligibility.filter((e: any) => e.reason === "RETAINED"),
  ).toHaveLength(2);
  const seven = initial.classes.find(
    (c: any) => c.academic_year_id === nextId && c.name === "7A1",
  );
  const six = initial.classes.find(
    (c: any) => c.academic_year_id === nextId && c.name === "6A1",
  );
  const old = initial.classes.find(
    (c: any) => c.academic_year_id !== nextId && c.name === "6A1",
  );
  expect(initial.drafts[seven.id].studentIds).toHaveLength(0);
  expect(
    initial.enrollments.filter((e: any) => e.year_id === nextId),
  ).toHaveLength(0);
  for (const cls of [seven, six])
    await p.request("/setup/class", "POST", {
      classId: cls.id,
      studentIds: initial.profiles
        .filter((s: any) => classEligibility(initial, cls, s).eligible)
        .map((s: any) => s.id),
      confirm: true,
    });
  const final = await p.request("/setup");
  expect(
    final.enrollments.filter((e: any) => e.class_id === old.id),
  ).toHaveLength(40);
  const html = renderToStaticMarkup(
    createElement(ClassSetup, {
      ctx: {
        user: p.role("ADMIN"),
        data: p.overview(),
        preview: false,
        notify: () => {},
        reload: async () => {},
        navigate: () => {},
      },
      data: final,
      cls: old,
      close: () => {},
      reload: async () => {},
    }),
  );
  expect(html).toContain("Lịch sử lớp");
  expect(html).toContain("Học sinh minh họa 40");
  expect(html).not.toContain("Lưu phân công");
  p.role("STUDENT", initial.profiles[0].id);
  expect(p.overview().academicYear.id).toBe(nextId);
  expect(p.overview().subject.grade).toBe(7);
});

it("exports a complete printable class list with repeated headers and escaped user content", () => {
  const html = printSheetHtml(
    "6A1 · 2026–2027",
    ["Họ tên", "Username"],
    Array.from({ length: 40 }, (_, i) => [
      `Em ${i + 1} <script>x</script>`,
      `hs${i + 1}`,
    ]),
  );
  expect(html.match(/<tbody><tr>/g)).toHaveLength(1);
  expect(html.match(/<tr>/g)).toHaveLength(41);
  expect(html).toContain("Em 40 &lt;script&gt;x&lt;/script&gt;");
  expect(html).toContain("thead{display:table-header-group}");
  expect(html).toContain("tr{break-inside:avoid}");
  expect(html).toContain("6A1 · 2026–2027");
});

it("locks completed years without changing history or blocking next-year setup", async () => {
  const p = createPrototype();
  const nextId = p.resetSetupDemo();
  const before = await p.request("/setup");
  const old = before.years.find((y: any) => y.id !== nextId);
  const cls = before.classes.find((c: any) => c.academic_year_id === old.id);
  expect(old.status).toBe("CLOSED");
  const commands: [string, any][] = [
    ["/setup/classes", { yearId: old.id, templateId: before.templates[0].id }],
    ["/setup/class", { classId: cls.id, studentIds: [], confirm: false }],
    ["/setup/release-homeroom", { classId: cls.id }],
    [
      "/setup/eligibility",
      {
        yearId: old.id,
        studentId: before.profiles[0].id,
        grade: "6",
        reason: "INITIAL",
      },
    ],
    [
      "/setup/profiles",
      {
        cohortId: before.cohorts[0].id,
        name: "Em mới",
        dob: "2015-01-01",
        entryYearId: old.id,
        entryGrade: "6",
      },
    ],
    ["/admin/classes", { yearId: old.id, name: "6Z", grade: 6 }],
    ["/admin/assignments/remove", { classId: cls.id }],
    [`/admin/classes/${cls.id}/subjects`, { subjects: [] }],
    [`/admin/years/${old.id}`, { status: "ACTIVE" }],
  ];
  for (const [path, value] of commands)
    await expect(p.request(path, "POST", value)).rejects.toThrow(
      "chỉ được xem",
    );
  expect(await p.request("/setup")).toEqual(before);
  const html = renderToStaticMarkup(
    createElement(ClassSetup, {
      ctx: {
        user: p.role("ADMIN"),
        data: p.overview(),
        preview: false,
        notify: () => {},
        reload: async () => {},
        navigate: () => {},
      },
      data: before,
      cls,
      close: () => {},
      reload: async () => {},
    }),
  );
  expect(html).toContain("chỉ xem");
  expect(html).not.toContain("Lưu phân công");
  expect(yearReadOnly(before.years.find((y: any) => y.id === nextId))).toBe(
    false,
  );
});

it("locks elapsed end dates but allows active and planning years", () => {
  expect(
    yearReadOnly({ status: "ACTIVE", end_date: "2026-05-31" }, "2026-10-20"),
  ).toBe(true);
  expect(
    yearReadOnly({ status: "ACTIVE", end_date: "2027-05-31" }, "2026-10-20"),
  ).toBe(false);
  expect(
    yearReadOnly({ status: "ACTIVE", endDate: "2026-10-20" }, "2026-10-20"),
  ).toBe(false);
  expect(yearReadOnly({ status: "ARCHIVED" })).toBe(true);
});
