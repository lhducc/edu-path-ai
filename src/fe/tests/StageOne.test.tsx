import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createPrototype } from "../src/preview/prototype";
import { filterQuestions, QuestionDetail } from "../src/features/practice/QuestionBrowser";
import { loginName } from "../src/features/school/setup/setupModel";
import { QuestionNavigation, questionGridDensity } from "../src/shared/quiz/QuestionNavigation";
import { PracticeAssistant } from "../src/features/assistant/PracticeAssistant";

it("keeps 60 question cells visible and scrolls beyond 60 without dropping questions", () => {
  for (const count of [5, 10, 11, 30, 31, 60, 61, 100]) {
    const html = renderToStaticMarkup(
      <QuestionNavigation
        questions={Array.from({ length: count }, (_, i) => ({ id: `q${i}` }))}
        answers={{}}
        index={0}
        onChange={() => {}}
      />,
    );
    expect(html.includes("question-grid-scroll")).toBe(count > 60);
    expect((html.match(/chưa trả lời/g) || []).length).toBe(count);
  }
  expect(questionGridDensity(5)).toBe("roomy");
  expect(questionGridDensity(30)).toBe("regular");
  expect(questionGridDensity(60)).toBe("dense");
});

it("provides an accessible scoped assistant without implementation badges", () => {
  const html = renderToStaticMarkup(
    <PracticeAssistant
      question={{ id: "q2", stem: "Câu hỏi" }}
      questionNumber={2}
    />,
  );
  expect(html).toContain('aria-label="Trợ lí AI"');
  expect(html).toContain('aria-label="Mascot robot EduPath"');
  expect(html).toContain('role="log"');
  expect(html).toContain("Đang xem câu 2");
  expect(html).toContain("Chào bạn! Mình");
  expect(html).not.toContain("chat-demo-badge");
});

it("marks the current question and counts option zero as answered in question navigation", () => {
  const html = renderToStaticMarkup(
    <QuestionNavigation
      questions={[{ id: "q1" }, { id: "q2" }]}
      answers={{ q1: 0 }}
      index={1}
      onChange={() => {}}
    />,
  );
  expect(html).toContain('aria-label="Câu 1, đã chọn đáp án"');
  expect(html).toContain(
    'aria-label="Câu 2, chưa trả lời" aria-current="step"',
  );
  expect(html).toMatch(/disabled=""[^>]*>Câu tiếp/);
});

it("shows flagged unanswered questions separately from answered questions", () => {
  const html = renderToStaticMarkup(
    <QuestionNavigation
      questions={[{ id: "q1" }, { id: "q2" }]}
      answers={{ q1: 0 }}
      flags={{ q2: true }}
      index={1}
      onChange={() => {}}
    />,
  );
  expect(html).toContain('aria-label="Câu 2, chưa trả lời, đã đánh dấu"');
  expect(html).toContain('class=" current flagged"');
  expect(html).toContain("question-flag");
});

it("creates permanent identities before enrollment, issues once and keeps credentials out of setup snapshots", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  const setup = await p.request("/setup");
  const cohortId = setup.cohorts[0].id;
  const first = await p.request("/setup/profiles", "POST", {
    name: "Lê Hồng Đức",
    dob: "2015-03-12",
    cohortId,
  });
  const second = await p.request("/setup/profiles", "POST", {
    name: "Lê Hồng Đức",
    dob: "2015-04-12",
    cohortId,
  });
  expect(first.username).toBe(`duclh${first.student_code.toLowerCase()}`);
  expect(first.student_code).not.toBe(second.student_code);
  expect(
    (await p.request("/setup")).enrollments.some(
      (e: any) => e.student_id === first.id,
    ),
  ).toBe(false);
  await expect(
    p.request("/setup/credentials", "POST", { studentIds: [first.id] }),
  ).rejects.toThrow("sau khi");
  const newYear = await p.request("/setup/years", "POST", {
    name: "Năm bàn giao",
  });
  const room = (await p.request("/setup")).classes.find(
    (c: any) => c.academic_year_id === newYear.id && String(c.grade) === "6",
  );
  await p.request("/setup/class", "POST", {
    classId: room.id,
    studentIds: [first.id],
    teachers: {},
    confirm: true,
  });
  const credentials = await p.request("/setup/credentials", "POST", {
    studentIds: [first.id, first.id],
  });
  expect(credentials).toHaveLength(1);
  expect(credentials[0].mustChangePassword).toBe(true);
  expect(JSON.stringify(await p.request("/setup"))).not.toContain(
    credentials[0].password,
  );
  await expect(
    p.request("/setup/credentials", "POST", { studentIds: [first.id] }),
  ).rejects.toThrow("đã được cấp");
});

it("supports a configured grade beyond THCS and keeps class preparation separate from confirmation", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  await p.request("/setup/grades", "POST", { code: "10", name: "Khối 10" });
  await p.request("/setup/templates", "POST", { name: "10A1", grade: "10" });
  const year = await p.request("/setup/years", "POST", {
    name: "2027 – 2028",
    previousYearId: "preview-year",
  });
  const data = await p.request("/setup");
  const cls = data.classes.find(
    (c: any) => String(c.grade) === "10" && c.academic_year_id === year.id,
  );
  expect(cls.status).toBe("DRAFT");
  const profile = await p.request("/setup/profiles", "POST", {
    name: "Nguyễn An",
    dob: "2011-01-01",
    cohortId: data.cohorts[0].id,
    entryGrade: "10",
  });
  await p.request("/setup/class", "POST", {
    classId: cls.id,
    studentIds: [profile.id],
    homeroom: "preview-teacher",
    teachers: {},
    confirm: false,
  });
  expect(
    (await p.request("/setup")).enrollments.some(
      (e: any) => e.student_id === profile.id,
    ),
  ).toBe(false);
  await p.request("/setup/class", "POST", {
    classId: cls.id,
    studentIds: [profile.id],
    homeroom: "preview-teacher",
    teachers: {},
    confirm: true,
  });
  expect(
    (await p.request("/setup")).enrollments.find(
      (e: any) => e.student_id === profile.id,
    ).class_id,
  ).toBe(cls.id);
  await expect(
    p.request("/setup/class", "POST", {
      classId: cls.id,
      studentIds: [profile.id],
      confirm: true,
    }),
  ).rejects.toThrow("đã hoạt động");
});

it("does not enroll proposed source students, double-enroll or assign the wrong subject teacher", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  const year = await p.request("/setup/years", "POST", {
    name: "Năm kế tiếp",
    previousYearId: "preview-year",
  });
  const data = await p.request("/setup");
  const cls = data.classes.find(
    (c: any) => c.name === "7A1" && c.academic_year_id === year.id,
  );
  expect(data.drafts[cls.id].studentIds).toHaveLength(0);
  expect(data.drafts[cls.id].proposedStudentIds.length).toBeGreaterThan(0);
  expect(
    data.enrollments.filter((e: any) => e.year_id === year.id),
  ).toHaveLength(0);
  const studentId = data.drafts[cls.id].proposedStudentIds[0];
  await p.request("/setup/eligibility", "POST", {
    studentId,
    yearId: year.id,
    grade: "7",
    reason: "PROMOTED",
  });
  await expect(
    p.request("/setup/class", "POST", {
      classId: cls.id,
      studentIds: [studentId],
      homeroom: "preview-teacher",
      teachers: { TIN6: "preview-teacher" },
      confirm: true,
    }),
  ).rejects.toThrow("môn/khối");
  await p.request("/setup/class", "POST", {
    classId: cls.id,
    studentIds: [studentId],
    homeroom: "preview-teacher",
    teachers: {},
    confirm: true,
  });
  const other = data.classes.find(
    (c: any) => c.name === "8A1" && c.academic_year_id === year.id,
  );
  await expect(
    p.request("/setup/class", "POST", {
      classId: other.id,
      studentIds: [studentId],
      homeroom: "preview-teacher",
      confirm: true,
    }),
  ).rejects.toThrow(/lớp khác|điều kiện/);
});

it("keeps subject head identities separate and blocks setup outside admin", async () => {
  const p = createPrototype();
  p.role("ADMIN");
  const head = await p.request("/setup/staff", "POST", {
    name: "Nguyễn Thị Lan",
    username: "lan.totruong",
    role: "SUBJECT_HEAD",
    subject: "TIN6",
    grades: ["6"],
  });
  expect(head.id).not.toBe("preview-teacher");
  expect(
    (await p.request("/setup")).users.find(
      (u: any) => u.id === "preview-teacher",
    ).roles,
  ).toEqual(["TEACHER"]);
  p.role("STUDENT");
  await expect(p.request("/setup")).rejects.toThrow();
});

it("switches head grade without leaking another grade's sources", async () => {
  const p = createPrototype();
  p.role("SUBJECT_HEAD");
  expect((await p.request("/knowledge")).length).toBeGreaterThan(0);
  await p.request("/prototype-scope", "POST", { subject: "TIN6", grade: 7 });
  expect(await p.request("/knowledge")).toEqual([]);
  expect(p.overview().lessons).toEqual([]);
  await expect(
    p.request("/prototype-scope", "POST", { subject: "TIN6", grade: 12 }),
  ).rejects.toThrow("Ngoài phạm vi");
});

it("filters approved questions without losing Vietnamese search intent and renders long options safely", () => {
  const items = [
    {
      id: "1",
      status: "READY",
      stem: "Dữ liệu đầu vào",
      unitId: "a",
      difficulty: "EASY",
    },
    {
      id: "2",
      status: "DRAFT",
      stem: "Dữ liệu",
      unitId: "a",
      difficulty: "EASY",
    },
  ];
  expect(
    filterQuestions(items, "du lieu", "a", "EASY").map((q) => q.id),
  ).toEqual(["1"]);
  expect(filterQuestions(items, "", "b", "")).toEqual([]);
  const html = renderToStaticMarkup(
    <QuestionDetail
      question={{
        stem: "<script>",
        choices: ["a".repeat(300), "B"],
        correct: 1,
        difficulty: "EASY",
        explanation: "Giải thích",
      }}
    />,
  );
  expect(html).toContain("&lt;script&gt;");
  expect(html).toContain("Đáp án đúng");
  expect(loginName("Đức", "K010001")).toBe("duck010001");
});
