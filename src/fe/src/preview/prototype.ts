import { knowledgeWorkspaceRequest } from "./knowledgeWorkspace";
import { yearReadOnly } from "../features/school/setup/setupAdmission";
import { setLocalTransport, type Row, type User } from "../shared/api/api";
import { previewOverview, previewUser } from "./preview";
import { setupRequest, setupState } from "../features/school/setup/setupModel";
import {
  createTestPlan,
  updateTestRoom,
  testFixtureDecks,
  testFixtureRoster,
  type TestPlan,
} from "../features/assessments/testModel";

// Synthetic, tab-local state. This adapter never falls through to the real API.
export function createPrototype() {
  let data: Row;
  let actor: User;
  let sequence = 0;
  let scope = { subject: "TIN6", grade: 6 };
  const id = () => `local-${++sequence}`;
  const copy = <T>(v: T): T => structuredClone(v);
  const question = (n: number): Row => ({
    id: `bank-${n}`,
    unitId: n % 2 ? "p1" : "p2",
    lessonId: n % 2 ? "p1" : "p2",
    difficulty: n % 2 ? "EASY" : "MEDIUM",
    weight: 1,
    correct: 1,
    stem:
      n % 2
        ? "Thiết bị nào được dùng để nhập văn bản vào máy tính?"
        : "Hoạt động nào thể hiện việc xử lí thông tin?",
    choices:
      n % 2
        ? ["Màn hình", "Bàn phím", "Loa", "Máy in"]
        : [
            "Nghe thông báo",
            "Tính tổng các số đã nhập",
            "In kết quả",
            "Lưu tệp",
          ],
    explanation:
      n % 2
        ? "Bàn phím là thiết bị nhập dữ liệu."
        : "Tính toán biến dữ liệu đầu vào thành kết quả.",
    source: "Câu hỏi kịch bản minh họa, chưa phải nội dung SGK đã nghiệm thu",
    ...[
      {},
      {},
      {
        unitId: "p1",
        lessonId: "p1",
        difficulty: "MEDIUM",
        stem: "Thông tin thời tiết giúp em quyết định việc nào?",
        choices: [
          "Chọn trang phục phù hợp",
          "Đổi tên bàn phím",
          "Tăng dung lượng ổ đĩa",
          "Cài máy in",
        ],
        correct: 0,
        explanation:
          "Thông tin có thể hỗ trợ đưa ra quyết định trong một tình huống.",
      },
      {
        unitId: "p2",
        lessonId: "p2",
        difficulty: "EASY",
        stem: "Kết quả tính tổng hai số là gì trong quá trình xử lí?",
        choices: [
          "Dữ liệu đầu vào",
          "Thông tin đầu ra",
          "Thiết bị lưu trữ",
          "Thiết bị nhập",
        ],
        correct: 1,
        explanation: "Kết quả được tạo ra sau thao tác tính toán là đầu ra.",
      },
      {
        unitId: "p3",
        lessonId: "p3",
        difficulty: "EASY",
        stem: "Dữ liệu trong máy tính được biểu diễn bằng các kí hiệu nào ở mức bit?",
        choices: ["A và B", "0 và 1", "X và Y", "+ và -"],
        correct: 1,
        explanation: "Bit được biểu diễn bằng một trong hai giá trị 0 và 1.",
      },
      {
        unitId: "p3",
        lessonId: "p3",
        difficulty: "MEDIUM",
        stem: "Một byte gồm bao nhiêu bit?",
        choices: ["2", "4", "8", "16"],
        correct: 2,
        explanation: "Một byte gồm 8 bit.",
      },
    ][(n - 1) % 6],
  });
  function reset() {
    data = copy(previewOverview);
    sequence = 0;
    data.users.find((u: Row) => u.id === "preview-head").roles = [
      "SUBJECT_HEAD",
    ];
    data.management.classes.forEach((c: Row) => {
      c.name += "1";
    });
    data.classes = data.management.classes.filter((c: Row) => c.grade === 6);
    const extra = {
      ...data.classes[0],
      id: "preview-6a2",
      name: "6A2",
      student_count: 0,
      status: "DRAFT",
    };
    data.management.classes.push(extra);
    data.classes.push(extra);
    data.units = data.lessons
      .slice(0, 3)
      .map((l: Row) => ({ id: l.id, title: l.title, lesson_id: l.id }));
    data.management.assignments = data.management.assignments.filter(
      (a: Row) => a.role === "TEACHER",
    );
    data.management.assignments.forEach((a: Row) => {
      a.class_name = "6A1";
      a.grade = 6;
    });
    data.management.assignments.push({
      user_id: "preview-head",
      user_name: "Trần Minh Khoa",
      role: "SUBJECT_HEAD",
      subject: "TIN6",
      subject_name: "Tin học",
      class_id: "",
      class_name: "",
    });
    data.management.assignments.push({
      user_id: "preview-teacher",
      user_name: "Nguyễn Thị Lan",
      role: "TEACHER",
      class_id: extra.id,
      class_name: extra.name,
      subject: "TIN6",
      grade: 6,
    });
    data.students.forEach((s: Row, i: number) => {
      s.class_name = "6A1";
      s.year_name = "2026 – 2027";
      s.username = data.users.find((u: Row) => u.id === s.id)?.username;
      s.student_code = `${i + 1}`.padStart(6, "0");
      s.cohort_name = "Khóa 2026";
      Object.assign(
        data.users.find((u: Row) => u.id === s.id),
        { student_code: s.student_code, cohort_name: s.cohort_name },
      );
    });
    data.children = [data.students[0]];
    data.cohorts = [
      { id: "k26", code: "k26", name: "Khóa 2026", entry_year: 2026 },
    ];
    data.enrollments = data.students.map((s: Row) => ({
      student_id: s.id,
      class_id: "preview-6a",
      class_name: "6A1",
      grade: 6,
      year_id: "preview-year",
      year_name: "2026 – 2027",
      started_at: "2026-09-01",
      ended_at: null,
    }));
    data.decks = [
      {
        id: "deck-1",
        title: "Ôn tập · Thông tin và xử lí thông tin",
        grade: 6,
        subject: "TIN6",
        owner: "preview-teacher",
        questions: [question(1), question(2)],
        reviewed: true,
      },
    ];
    data.deliveries = [
      {
        id: "delivery-1",
        deckId: "deck-1",
        title: data.decks[0].title,
        type: "PRACTICE",
        classIds: ["preview-6a"],
        questions: copy(data.decks[0].questions),
        open: true,
      },
    ];
    data.decks.push(...testFixtureDecks());
    data.testPlans = [];
    data.quizAttempts = [];
    data.sessions = [];
    data.sessionDetails = {};
    const reportQuestions: Row[] = Array.from({ length: 10 }, (_, i) => ({
      ...question(i + 1),
      id: `preview-result-q${i + 1}`,
    }));
    const reportID = "preview-result";
    const published = "2026-10-14T03:00:00Z";
    const answers = Object.fromEntries(
      reportQuestions.slice(0, 9).map((q, i) => [
        q.id,
        {
          choice: i < 7 ? q.correct : (q.correct + 1) % 4,
          revision: 1,
        },
      ]),
    );
    // Back the existing illustrative 7/10 result with a matching, isolated report.
    data.sessionDetails[reportID] = {
      id: reportID,
      title: data.profile.results[0].title,
      class_id: "preview-6a",
      state: "COMPLETED",
      released_at: published,
      questions: reportQuestions,
      participants: [
        {
          student_id: "preview-student",
          submitted_at: published,
          score: 7,
          max_score: 10,
        },
      ],
      answersByStudent: { "preview-student": answers },
    };
    Object.assign(data.profile.results[0], {
      session_id: reportID,
      released_at: published,
    });
    data.bank = Array.from({ length: 6 }, (_, i) => question(i + 1));
    data.grades = [
      {
        id: "grade-1",
        student_id: "preview-student",
        subject: "TIN6",
        subject_name: "Tin học",
        grade: 6,
        academic_year_id: "preview-year",
        academic_year_name: "2026 – 2027",
        class_name: "6A1",
        semester: 1,
        title: "Đánh giá chủ đề 1",
        score: 7,
        max_score: 10,
        published_at: "2026-10-14",
        category: "Đánh giá thường xuyên",
      },
    ];
    data.profile.paths = []; // Begin the prototype with a completed result, not an unearned assigned path.
    scope = { subject: "TIN6", grade: 6 };
    role("STUDENT");
  }
  function resetEmpty() {
    reset();
    const s = setupState(data);
    data.setupScenario = "EMPTY";
    data.users = data.users.filter((u: Row) => u.id === "preview-admin");
    for (const key of [
      "classes",
      "students",
      "cohorts",
      "enrollments",
      "children",
      "assessments",
      "sessions",
      "knowledge",
      "lessons",
      "units",
      "bank",
      "decks",
      "grades",
      "testPlans",
      "deliveries",
      "quizAttempts",
    ])
      data[key] = [];
    data.sessionDetails = {};
    data.analytics = {};
    data.subjects.forEach((subject: Row) => {
      subject.published_count = 0;
      subject.lesson_count = 0;
    });
    data.profile = { mastery: [], results: [], comments: [], paths: [] };
    for (const key of [
      "years",
      "classes",
      "assignments",
      "class_subjects",
      "parent_links",
      "sources",
      "audit",
    ])
      data.management[key] = [];
    s.grades = [6, 7, 8, 9].map((n) => ({ id: String(n), name: `Khối ${n}` }));
    s.curriculum = Object.fromEntries(
      s.grades.map((g: Row) => [g.id, data.subjects.map((a: Row) => a.code)]),
    );
    for (const key of ["templates", "cohorts", "profiles", "teaching", "heads"])
      s[key] = [];
    s.homeroom = {};
    s.drafts = {};
    role("ADMIN");
  }
  function resetSetupDemo() {
    resetEmpty();
    for (const [name, grade] of [
      ["6A1", "6"],
      ["6A2", "6"],
      ["7A1", "7"],
    ])
      setupRequest(data, "/setup/templates", "POST", { name, grade }, id);
    const s = setupState(data);
    setupRequest(
      data,
      "/setup/templates",
      "POST",
      {
        id: s.templates.find((t: Row) => t.name === "7A1").id,
        sourceId: s.templates.find((t: Row) => t.name === "6A1").id,
      },
      id,
    );
    const previous = setupRequest(
      data,
      "/setup/years",
      "POST",
      { name: "2026 – 2027" },
      id,
    ) as Row;
    setupRequest(
      data,
      "/setup/cohorts",
      "POST",
      { name: "Khóa 1", code: "K01", entryYear: 2026 },
      id,
    );
    setupRequest(
      data,
      "/setup/profile-import",
      "POST",
      {
        cohortId: s.cohorts[0].id,
        entryGrade: "6",
        entryYearId: previous.id,
        text: Array.from(
          { length: 40 },
          (_, i) =>
            `Học sinh minh họa ${String(i + 1).padStart(2, "0")}\t2015-${String(Math.floor(i / 28) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
        ).join("\n"),
        confirm: true,
      },
      id,
    );
    const teacher = setupRequest(
      data,
      "/setup/staff",
      "POST",
      {
        name: "Nguyễn Thị Lan",
        username: "lan.demo",
        role: "TEACHER",
        subjects: ["TIN6"],
      },
      id,
    ) as Row;
    const oldClass = data.management.classes.find(
      (c: Row) => c.name === "6A1" && c.academic_year_id === previous.id,
    );
    const ids = s.profiles.map((p: Row) => p.id);
    setupRequest(
      data,
      "/setup/class",
      "POST",
      {
        classId: oldClass.id,
        studentIds: ids,
        homeroom: teacher.id,
        teachers: { TIN6: teacher.id },
        confirm: true,
      },
      id,
    );
    setupRequest(data, "/setup/credentials", "POST", { studentIds: ids }, id);
    const next = setupRequest(
      data,
      "/setup/years",
      "POST",
      { name: "2027 – 2028", previousYearId: previous.id },
      id,
    ) as Row;
    // Synthetic school decisions supplied by this fixture, never automatic promotion.
    setupRequest(
      data,
      "/setup/eligibility-batch",
      "POST",
      {
        studentIds: ids.slice(0, 38),
        yearId: next.id,
        grade: "7",
        reason: "PROMOTED",
      },
      id,
    );
    setupRequest(
      data,
      "/setup/eligibility-batch",
      "POST",
      {
        studentIds: ids.slice(38),
        yearId: next.id,
        grade: "6",
        reason: "RETAINED",
      },
      id,
    );
    const completedYear = data.management.years.find(
      (y: Row) => y.id === previous.id,
    );
    completedYear.status = "CLOSED";
    completedYear.active = false;
    setupRequest(data, "/setup/open-year", "POST", { yearId: next.id }, id);
    data.setupScenario = "EMPTY";
    data.setupFixture =
      "Dữ liệu tổng hợp: nhà trường đã xác nhận 38 em lên khối 7 và 2 em lưu ban khối 6. Mã và tài khoản học sinh giữ nguyên qua năm.";
    return next.id as string;
  }
  function role(value: string, userId?: string) {
    const key: Record<string, string> = {
      STUDENT: "preview-student",
      TEACHER: "preview-teacher",
      SUBJECT_HEAD: "preview-head",
      ADMIN: "preview-admin",
      PARENT: "preview-parent",
    };
    const person = userId
      ? data.users.find((u: Row) => u.id === userId && u.roles.includes(value))
      : data.users.find((u: Row) => u.id === key[value]) ||
        data.users.find((u: Row) => u.active && u.roles.includes(value));
    if (!person)
      throw Error("Kịch bản trường mới chưa có tài khoản cho vai trò này.");
    scope = { subject: "TIN6", grade: 6 };
    actor = {
      ...previewUser,
      id: person.id,
      name: person.name,
      username: person.username,
      assignments:
        value === "SUBJECT_HEAD"
          ? setupState(data)
              .heads.filter((h: Row) => h.userId === person.id)
              .flatMap((h: Row) =>
                h.grades.map((grade: string) => ({
                  role: value,
                  subject: h.subject,
                  grade: Number(grade),
                  classId: "",
                })),
              )
          : value === "STUDENT"
            ? data.enrollments
                .filter((e: Row) => e.student_id === person.id && !e.ended_at)
                .flatMap((e: Row) =>
                  data.management.class_subjects
                    .filter((s: Row) => s.class_id === e.class_id)
                    .map((s: Row) => ({
                      role: value,
                      subject: s.subject,
                      grade: e.grade,
                      classId: e.class_id,
                    })),
                )
            : value === "TEACHER"
              ? data.management.assignments
                  .filter(
                    (a: Row) => a.user_id === person.id && a.role === "TEACHER",
                  )
                  .map((a: Row) => ({
                    role: value,
                    subject: a.subject,
                    grade: a.grade,
                    classId: a.class_id,
                  }))
              : [
                  {
                    role: value,
                    subject: ["ADMIN", "PARENT"].includes(value) ? "" : "TIN6",
                    grade: 6,
                    classId: value === "STUDENT" ? "preview-6a" : "",
                  },
                ],
    };
    if (!actor.assignments.length)
      actor.assignments = [{ role: value, subject: "", classId: "" }];
    return copy(actor);
  }
  function requireRole(...roles: string[]) {
    if (!roles.includes(actor.assignments[0].role))
      throw new Error("Vai trò đang xem không được thực hiện thao tác này.");
  }
  const find = (rows: Row[], key: string) => {
    const row = rows.find((r) => r.id === key);
    if (!row) throw new Error("Không tìm thấy dữ liệu minh họa.");
    return row;
  };
  function requireStudentAccess(studentId: string) {
    find(data.students, studentId);
    const role = actor.assignments[0].role;
    const allowed =
      (role === "STUDENT" && actor.id === studentId) ||
      (role === "PARENT" &&
        data.management.parent_links.some(
          (link: Row) =>
            link.parent_id === actor.id && link.student_id === studentId,
        )) ||
      (role === "TEACHER" &&
        data.enrollments.some(
          (enrollment: Row) =>
            enrollment.student_id === studentId &&
            !enrollment.ended_at &&
            actor.assignments.some(
              (assignment) => assignment.classId === enrollment.class_id,
            ),
        ));
    if (!allowed) throw new Error("Không có quyền xem học sinh này.");
  }
  function profileFor(studentId: string): Row {
    const base =
      studentId === "preview-student"
        ? data.profile
        : { mastery: [], results: [], comments: [] };
    return {
      ...base,
      name: data.users.find((u: Row) => u.id === studentId)?.name || "",
      comments: data.profile.comments.filter((comment: Row) => {
        if ((comment.student_id || "preview-student") !== studentId)
          return false;
        const role = actor.assignments[0].role;
        return (
          role === "TEACHER" ||
          (role === "STUDENT" &&
            ["STUDENT_VISIBLE", "STUDENT_AND_PARENT_VISIBLE"].includes(
              comment.visibility,
            )) ||
          (role === "PARENT" &&
            ["PARENT_VISIBLE", "STUDENT_AND_PARENT_VISIBLE"].includes(
              comment.visibility,
            ))
        );
      }),
      paths: data.profile.paths.filter(
        (p: Row) =>
          p.student_id === studentId &&
          (actor.assignments[0].role === "TEACHER" ||
            !["TEACHER_REVIEW", "REJECTED"].includes(p.status)),
      ),
    };
  }
  function teacherTestPlans(): TestPlan[] {
    return data.testPlans.filter(
      (p: TestPlan) =>
        p.owner === actor.id &&
        p.rooms.every((r) =>
          actor.assignments.some(
            (a) =>
              a.role === "TEACHER" &&
              a.classId === r.classId &&
              a.subject === p.subject &&
              (a.grade || 6) === p.grade,
          ),
        ),
    );
  }
  function overview(): Row {
    if (data.setupScenario === "EMPTY")
      data.students.forEach((student: Row) => {
        const enrollments = data.enrollments.filter(
          (e: Row) => e.student_id === student.id,
        );
        const current = enrollments.filter((e: Row) => !e.ended_at).at(-1);
        student.class_ids = [
          ...new Set(enrollments.map((e: Row) => e.class_id)),
        ];
        student.class_name = current?.class_name || "Chưa xếp lớp";
        student.year_name = current?.year_name || "";
      });
    data.management.assignments.forEach((a: Row) => {
      a.subject_name =
        data.subjects.find((s: Row) => s.code === a.subject)?.name || a.subject;
    });
    Object.assign(data.management.stats, {
      assessments: data.assessments.length,
      live_sessions: data.sessions.filter((s: Row) => s.state === "IN_PROGRESS")
        .length,
      review_paths: data.profile.paths.filter(
        (p: Row) => p.status === "TEACHER_REVIEW",
      ).length,
      review_sources: data.knowledge.filter(
        (s: Row) => s.status === "READY_FOR_REVIEW",
      ).length,
    });
    data.management.sources = data.knowledge.map((s: Row) => ({
      ...s,
      subject: "TIN6",
      error: "",
      created_at: "2026-10-19T00:00:00Z",
    }));
    data.children = data.management.parent_links
      .filter((l: Row) => l.parent_id === actor.id)
      .map((l: Row) => data.students.find((s: Row) => s.id === l.student_id))
      .filter(Boolean);
    data.mySession = Object.values(data.sessionDetails).find(
      (s: any) =>
        s.state !== "COMPLETED" &&
        s.participants.some(
          (p: Row) => p.student_id === actor.id && !p.submitted_at,
        ),
    );
    const classes =
      actor.assignments[0].role === "TEACHER"
        ? data.management.classes.filter((c: Row) =>
            actor.assignments.some((a) => a.classId === c.id),
          )
        : actor.assignments[0].role === "STUDENT"
          ? data.management.classes.filter((c: Row) =>
              data.enrollments.some(
                (e: Row) =>
                  e.student_id === actor.id &&
                  !e.ended_at &&
                  e.class_id === c.id,
              ),
            )
          : data.classes;
    const studentId =
      actor.assignments[0].role === "PARENT"
        ? data.children[0]?.id || ""
        : actor.assignments[0].role === "STUDENT"
          ? actor.id
          : "preview-student";
    const currentEnrollment = data.enrollments.find(
      (e: Row) => e.student_id === actor.id && !e.ended_at,
    );
    const studentAssignment = actor.assignments.find((a) => a.subject);
    return copy({
      ...data,
      sessions: [
        ...data.sessions,
        ...(actor.assignments[0].role === "TEACHER"
          ? teacherTestPlans()
              .filter(
                (p) => p.subject === scope.subject && p.grade === scope.grade,
              )
              .flatMap((p) =>
                p.rooms.map((r) => ({
                  id: r.id,
                  title: p.title,
                  state: r.state,
                  join_code: r.joinCode,
                })),
              )
          : []),
      ],
      // Test snapshots are fetched only through the scoped teacher workspace.
      testPlans: [],
      decks:
        actor.assignments[0].role === "TEACHER"
          ? data.decks.filter((d: Row) => d.owner === actor.id)
          : [],
      ...(actor.assignments[0].role === "SUBJECT_HEAD"
        ? {
            subject: {
              ...data.subject,
              code: scope.subject,
              grade: scope.grade,
            },
            knowledge: data.knowledge.filter(
              (b: Row) => (b.grade || 6) === scope.grade,
            ),
            lessons: data.lessons.filter(
              (l: Row) => (l.grade || 6) === scope.grade,
            ),
            units: scope.grade === 6 ? data.units : [],
          }
        : {}),
      profile: profileFor(studentId),
      classes,
      user: actor,
      ...(data.setupScenario === "EMPTY" &&
      actor.assignments[0].role === "STUDENT" &&
      currentEnrollment
        ? {
            academicYear: data.management.years.find(
              (y: Row) => y.id === currentEnrollment.year_id,
            ),
            subject: {
              ...data.subject,
              grade: currentEnrollment.grade,
              code: studentAssignment?.subject || "",
            },
          }
        : {}),
    });
  }
  async function request(
    rawPath: string,
    method = "GET",
    input?: unknown,
  ): Promise<any> {
    const [path, query = ""] = rawPath.split("?");
    const params = new URLSearchParams(query);
    const v: Row =
      input instanceof FormData
        ? Object.fromEntries(input.entries())
        : ((input || {}) as Row);
    const parts = path.split("/").filter(Boolean);
    if (
      path === "/knowledge-workspace" ||
      path === "/knowledge-permissions" ||
      parts[0] === "curriculum-chapters" ||
      parts[0] === "curriculum-lessons" ||
      parts[0] === "lesson-sections" ||
      parts[0] === "knowledge"
    ) {
      return knowledgeWorkspaceRequest(data, actor, scope, path, method, v, id);
    }
    if (parts[0] === "test-plans") {
      requireRole("TEACHER");
      const authorized = (classId: string, subject: string, grade: number) =>
        actor.assignments.some(
          (a) =>
            a.role === "TEACHER" &&
            a.classId === classId &&
            a.subject === subject &&
            (a.grade || 6) === grade,
        );
      if (path === "/test-plans" && method === "GET")
        return copy(teacherTestPlans());
      if (path === "/test-plans" && method === "POST") {
        const classes = (v.classIds || []).map((key: string) =>
          find(data.management.classes, key),
        );
        if (
          !classes.length ||
          classes.some(
            (c: Row) =>
              c.grade !== v.grade || !authorized(c.id, v.subject, v.grade),
          )
        )
          throw new Error("Chọn lớp đúng môn/khối được phân công.");
        if (
          !v.sourceIds?.length ||
          v.sourceIds.some((key: string) => {
            const deck = find(data.decks, key);
            return (
              !deck.reviewed ||
              deck.owner !== actor.id ||
              deck.subject !== v.subject ||
              deck.grade !== v.grade
            );
          })
        )
          throw new Error("Chọn bộ câu hỏi đã duyệt đúng phạm vi.");
        const sources = v.sourceIds.flatMap(
          (key: string) => find(data.decks, key).questions,
        );
        if (
          v.variants?.some((variant: Row) =>
            variant.questions.some(
              (q: Row) =>
                !sources.some(
                  (s: Row) => JSON.stringify(s) === JSON.stringify(q),
                ),
            ),
          )
        )
          throw new Error("Câu hỏi cần giữ nội dung đã duyệt từ bộ nguồn.");
        const roster = v.synthetic
          ? testFixtureRoster(classes)
          : data.students.flatMap((s: Row) =>
              data.enrollments
                .filter(
                  (e: Row) =>
                    e.student_id === s.id &&
                    !e.ended_at &&
                    classes.some((c: Row) => c.id === e.class_id),
                )
                .map((e: Row) => ({ ...s, class_id: e.class_id })),
            );
        const saved = createTestPlan(v.config, v.variants, classes, roster, {
          id: id(),
          owner: actor.id,
          subject: v.subject,
          grade: v.grade,
          synthetic: v.synthetic,
        });
        data.testPlans.push(saved);
        return copy(saved);
      }
      const plan = find(data.testPlans, parts[1]) as TestPlan;
      if (
        plan.owner !== actor.id ||
        plan.rooms.some((r) => !authorized(r.classId, plan.subject, plan.grade))
      )
        throw new Error("Bài kiểm tra nằm ngoài phạm vi được phân công.");
      if (method === "POST" && parts[2] === "rooms" && parts[3]) {
        const saved = updateTestRoom(
          plan,
          parts[3],
          v.action,
          v.studentId,
          v.value,
          Date.now(),
          v.studentIds,
        );
        data.testPlans[data.testPlans.indexOf(plan)] = saved;
        return copy(saved);
      }
      if (method === "GET" && parts.length === 2) return copy(plan);
      throw new Error("Không hỗ trợ thao tác bài kiểm tra này.");
    }
    if (path === "/setup" || path.startsWith("/setup/")) {
      requireRole("ADMIN");
      return setupRequest(data, path, method, v, id);
    }
    if (path === "/prototype-scope") {
      requireRole("SUBJECT_HEAD");
      if (
        !actor.assignments.some(
          (a) => a.subject === v.subject && a.grade === v.grade,
        )
      )
        throw Error("Ngoài phạm vi môn/khối được giao.");
      scope = { subject: v.subject, grade: v.grade };
      return {};
    }
    if (path === "/me") return copy(actor);
    if (path === "/overview") return overview();
    if (path === "/logout") return {};
    if (
      path === "/login" ||
      path === "/password" ||
      path.includes("reset-password")
    )
      throw new Error(
        "Chế độ thiết kế không tạo hoặc thay đổi thông tin đăng nhập thật.",
      );
    if (path === "/admin/intake") {
      requireRole("ADMIN");
      if (method === "GET")
        return copy({ cohorts: data.cohorts, students: data.students });
      const cohort = find(data.cohorts, v.cohortId);
      const cls = find(data.management.classes, v.classId);
      const codes = new Set<string>();
      const rows = (v.rows || []).map((r: Row, i: number) => {
        const error =
          !r.code || !r.name
            ? "Thiếu mã hoặc họ tên"
            : codes.has(r.code) ||
                data.students.some((s: Row) => s.student_code === r.code)
              ? "Mã học sinh trùng"
              : "";
        codes.add(r.code);
        return {
          ...r,
          row: i + 1,
          username: `hs.${cohort.code}.${r.code}`,
          error,
        };
      });
      const valid =
        rows.length > 0 &&
        rows.length <= 100 &&
        rows.every((r: Row) => !r.error);
      if (!v.confirm) return { rows, valid };
      if (!valid) throw new Error("Cần sửa lỗi danh sách trước khi xác nhận.");
      for (const r of rows) {
        const student = {
          id: id(),
          name: r.name,
          username: r.username,
          student_code: r.code,
          cohort_name: cohort.name,
          class_name: cls.name,
          year_name: cls.year_name,
          class_ids: [cls.id],
          active: true,
          must_change_password: true,
          roles: ["STUDENT"],
        };
        data.students.push(student);
        data.users.push(student);
        data.enrollments.push({
          student_id: student.id,
          class_id: cls.id,
          class_name: cls.name,
          grade: cls.grade,
          year_name: cls.year_name,
          year_id: cls.academic_year_id,
          started_at: "2026-09-01",
          ended_at: null,
        });
        cls.student_count++;
      }
      return {
        credentials: rows.map((r: Row) => ({
          ...r,
          temporaryPassword: "MINH-HOA-KHONG-DANG-NHAP",
          password: "MINH-HOA-KHONG-DANG-NHAP",
        })),
      };
    }
    if (path === "/admin/cohorts") {
      requireRole("ADMIN");
      if (data.cohorts.some((c: Row) => c.code === v.code))
        throw new Error("Mã khóa đã tồn tại.");
      data.cohorts.push({ ...v, id: id(), entry_year: v.entryYear });
      return {};
    }
    if (path === "/admin/settings") {
      requireRole("ADMIN");
      data.school.name = v.name;
      return {};
    }
    if (
      parts[0] === "admin" &&
      ["years", "classes", "subjects"].includes(parts[1]) &&
      parts.length <= 3
    ) {
      requireRole("ADMIN");
      const kind = parts[1];
      const rows: Row[] = data.management[kind];
      for (const raw of Array.isArray(input) ? input : [v]) {
        const row = {
          ...raw,
          ...(parts[2]
            ? kind === "subjects"
              ? { code: parts[2] }
              : { id: parts[2] }
            : {}),
        };
        if (kind === "classes") {
          const year = find(data.management.years, row.yearId);
          const existingYear = rows.find(
            (r) => r.id === row.id,
          )?.academic_year_id;
          if (
            yearReadOnly(year) ||
            (existingYear &&
              yearReadOnly(find(data.management.years, existingYear)))
          )
            throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
          const saved = {
            ...row,
            academic_year_id: year.id,
            year_name: year.name,
            student_count:
              rows.find((r) => r.id === row.id)?.student_count || 0,
          };
          const existing = rows.find((r) => r.id === row.id);
          if (
            rows.some(
              (r) =>
                r.id !== row.id &&
                r.name === row.name &&
                r.academic_year_id === year.id,
            )
          )
            throw new Error("Tên lớp đã có trong năm học.");
          if (existing) Object.assign(existing, saved);
          else rows.push({ ...saved, id: id() });
        } else {
          const key = kind === "subjects" ? "code" : "id";
          const existing = rows.find((r) => r[key] === row[key] && row[key]);
          if (kind === "years" && existing && yearReadOnly(existing))
            throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
          if (existing) Object.assign(existing, row);
          else
            rows.push({
              ...row,
              id: row.id || id(),
              start_date: row.startDate,
              end_date: row.endDate,
            });
        }
      }
      return {};
    }
    if (
      parts[0] === "admin" &&
      parts[1] === "classes" &&
      parts[3] === "subjects"
    ) {
      requireRole("ADMIN");
      const cls = find(data.management.classes, parts[2]);
      if (yearReadOnly(find(data.management.years, cls.academic_year_id)))
        throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
      data.management.class_subjects = data.management.class_subjects.filter(
        (r: Row) => r.class_id !== parts[2],
      );
      data.management.class_subjects.push(
        ...v.subjects.map((subject: string) => ({
          class_id: parts[2],
          subject,
        })),
      );
      return {};
    }
    if (path === "/admin/assignments/add") {
      requireRole("ADMIN");
      const user = find(data.users, v.userId);
      const cls = v.classId ? find(data.management.classes, v.classId) : null;
      if (
        cls &&
        yearReadOnly(find(data.management.years, cls.academic_year_id))
      )
        throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
      const row = {
        user_id: user.id,
        user_name: user.name,
        role: v.role,
        subject: v.subject,
        class_id: cls?.id || "",
        class_name: cls?.name || "",
        grade: cls?.grade,
      };
      if (
        !data.management.assignments.some(
          (a: Row) =>
            a.user_id === row.user_id &&
            a.role === row.role &&
            a.class_id === row.class_id &&
            a.subject === row.subject,
        )
      )
        data.management.assignments.push(row);
      if (!user.roles.includes(v.role)) user.roles.push(v.role);
      return {};
    }
    if (path === "/admin/assignments/remove") {
      requireRole("ADMIN");
      if (v.classId) {
        const cls = find(data.management.classes, v.classId);
        if (yearReadOnly(find(data.management.years, cls.academic_year_id)))
          throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
      }
      data.management.assignments = data.management.assignments.filter(
        (a: Row) =>
          !(
            a.user_id === v.userId &&
            a.role === v.role &&
            (a.subject || "") === (v.subject || "") &&
            (a.class_id || "") === (v.classId || "")
          ),
      );
      return {};
    }
    if (path === "/users" && method === "POST") {
      requireRole("ADMIN");
      if (data.users.some((u: Row) => u.username === v.username))
        throw new Error("Tên đăng nhập đã tồn tại.");
      data.users.push({
        name: v.name,
        username: v.username,
        id: id(),
        active: true,
        roles: [v.role],
      });
      return {};
    }
    if (parts[0] === "admin" && parts[1] === "users") {
      requireRole("ADMIN");
      const u = find(data.users, parts[2]);
      if (parts[3] === "name") u.name = v.name;
      else if (parts[3] === "status") u.active = v.active;
      else throw new Error("Thao tác chưa mô phỏng.");
      return {};
    }
    if (path === "/admin/parent-links" || path === "/admin/parents") {
      requireRole("ADMIN");
      if (path === "/admin/parents" && !v.verified)
        throw Error("Cần xác minh quan hệ phụ huynh.");
      if (
        path === "/admin/parents" &&
        !v.parentId &&
        v.username &&
        data.users.some((u: Row) => u.username === v.username.trim())
      )
        throw Error("Tên đăng nhập đã tồn tại.");
      const student = find(data.users, v.studentId);
      if (!student.roles.includes("STUDENT"))
        throw new Error("Cần chọn học sinh.");
      let parent = v.parentId ? find(data.users, v.parentId) : null;
      const issued = !parent;
      if (parent && !parent.roles.includes("PARENT"))
        throw Error("Tài khoản không phải phụ huynh.");
      if (!parent) {
        if (!v.verified) throw new Error("Cần xác minh quan hệ phụ huynh.");
        if (!v.name?.trim()) throw Error("Cần họ tên phụ huynh.");
        parent = {
          id: id(),
          name: v.name,
          username: v.username?.trim() || `ph.${sequence}`,
          phone: v.phone?.trim() || "",
          roles: ["PARENT"],
          active: true,
        };
        data.users.push(parent);
      }
      data.management.parent_links = data.management.parent_links.filter(
        (l: Row) => l.parent_id !== parent!.id || l.student_id !== student.id,
      );
      if (!v.verified && path === "/admin/parents")
        throw Error("Cần xác minh quan hệ phụ huynh.");
      if (parent && !parent.roles.includes("PARENT"))
        throw Error("Tài khoản không phải phụ huynh.");
      if (!v.remove)
        data.management.parent_links.push({
          parent_id: parent.id,
          relationship: v.relationship || "Phụ huynh",
          student_id: student.id,
          parent_name: parent.name,
          student_name: student.name,
        });
      return {
        ...parent,
        temporaryPassword: issued ? "MINH-HOA-KHONG-DANG-NHAP" : undefined,
      };
    }
    if (parts[0] === "students" && parts[2] === "enrollments")
      return copy(
        data.enrollments
          .filter((e: Row) => e.student_id === parts[1])
          .map((e: Row) => ({ ...e, name: e.class_name })),
      );
    if (parts[0] === "students" && parts[2] === "profile") {
      requireStudentAccess(parts[1]);
      return copy(profileFor(parts[1]));
    }
    if (path === "/comments" && method === "POST") {
      requireRole("TEACHER");
      requireStudentAccess(v.studentId);
      if (
        typeof v.body !== "string" ||
        v.body.trim().length < 2 ||
        v.body.length > 4000
      )
        throw new Error("Nhận xét cần từ 2–4.000 ký tự.");
      if (
        ![
          "TEACHER_ONLY",
          "STUDENT_VISIBLE",
          "PARENT_VISIBLE",
          "STUDENT_AND_PARENT_VISIBLE",
        ].includes(v.visibility)
      )
        throw new Error("Phạm vi hiển thị không hợp lệ.");
      data.profile.comments.unshift({
        id: id(),
        student_id: v.studentId,
        body: v.body,
        visibility: v.visibility,
        author: actor.name,
        created_at: new Date().toISOString(),
      });
      return {};
    }
    if (path === "/gradebook" && method === "GET")
      return copy(
        data.grades.filter(
          (g: Row) =>
            !params.get("studentId") ||
            g.student_id === params.get("studentId"),
        ),
      );
    if (path === "/knowledge") {
      if (method === "GET")
        return copy(
          data.knowledge.filter((b: Row) => (b.grade || 6) === scope.grade),
        );
      requireRole("SUBJECT_HEAD");
      data.knowledge.push({
        id: id(),
        ...v,
        grade: scope.grade,
        subject: scope.subject,
        version_label: v.versionLabel,
        status: "READY_FOR_REVIEW",
        chunk_count: 1,
        chunks: [
          {
            id: id(),
            page: 1,
            content: "Chưa có nội dung để đối chiếu.",
            lesson_id: "p1",
          },
        ],
      });
      return {};
    }
    if (parts[0] === "knowledge") {
      const book = find(data.knowledge, parts[1]);
      if (
        actor.assignments[0].role === "SUBJECT_HEAD" &&
        (book.grade || 6) !== scope.grade
      )
        throw Error("Nguồn nằm ngoài phạm vi khối đang chọn.");
      if (method === "GET") return copy(book);
      requireRole("SUBJECT_HEAD");
      if (method === "PUT" && parts.length === 2) {
        if (["PUBLISHED", "ARCHIVED"].includes(book.status))
          throw new Error("Không sửa metadata nguồn đã xuất bản/lưu trữ.");
        Object.assign(book, v);
        return {};
      }
      if (parts[2] === "publish") {
        if (book.status !== "READY_FOR_REVIEW")
          throw new Error("Nguồn chưa sẵn sàng để xuất bản.");
        book.status = "PUBLISHED";
      } else if (parts[2] === "archive") book.status = "ARCHIVED";
      else throw new Error("Thao tác nguồn này chưa có trong kịch bản.");
      return {};
    }
    if (parts[0] === "chunks") {
      requireRole("SUBJECT_HEAD");
      for (const b of data.knowledge)
        for (const c of b.chunks)
          if (c.id === parts[1]) c.lesson_id = v.lessonId;
      return {};
    }
    if (path === "/curriculum") {
      requireRole("SUBJECT_HEAD");
      data.lessons.push({
        id: id(),
        title: v.title,
        grade: scope.grade,
        chapter: v.chapter,
        content_count: 0,
        position: data.lessons.length + 1,
      });
      return {};
    }
    if (parts[0] === "lessons") {
      const lesson = find(data.lessons, parts[1]);
      if (parts[2] === "complete") {
        requireRole("STUDENT");
        const published = data.knowledge.some(
          (book: Row) =>
            book.status === "PUBLISHED" &&
            (book.chunks || []).some((chunk: Row) => chunk.lesson_id === lesson.id),
        );
        if (!published)
          throw Error("Bài học chưa có nội dung được xuất bản.");
        lesson.completed = true;
        return {};
      }
      return {
        ...copy(lesson),
        sections: (data.knowledgeWorkspace?.sections || []).filter(
          (s: Row) => s.lesson_id === lesson.id,
        ),
        sectionPages: (data.knowledgeWorkspace?.links || []).filter((p: Row) =>
          data.knowledge.some(
            (b: Row) =>
              b.id === p.version_id &&
              b.lesson_id === lesson.id &&
              b.status === "PUBLISHED",
          ),
        ),
        chunks: data.knowledge
          .filter(
            (b: Row) => b.lesson_id === lesson.id && b.status === "PUBLISHED",
          )
          .flatMap((b: Row) => b.chunks || []),
      };
    }
    if (path === "/assistant") {
      if (
        v.lessonId &&
        !data.knowledge.some(
          (book: Row) =>
            book.status === "PUBLISHED" &&
            (book.chunks || []).some((chunk: Row) => chunk.lesson_id === v.lessonId),
        )
      )
        throw Error("Bài học chưa có nội dung được xuất bản.");
      return {
        answer:
          "Bạn thử chọn một ý trong bài mà bạn chưa hiểu và kể một ví dụ bạn gặp nhé. Mình sẽ cùng bạn làm rõ từng bước.",
        citations: [],
      };
    }
    if (path === "/word-questions/enrich") {
      requireRole("TEACHER");
      const units = data.units.filter(
        (unit: Row) => (unit.lesson_id || unit.lessonId) === v.lessonId,
      );
      if (
        !units.length ||
        !actor.assignments.some(
          (a) =>
            a.role === "TEACHER" &&
            a.classId === v.classId &&
            a.subject === scope.subject &&
            Number(a.grade) === scope.grade,
        )
      )
        throw Error("Ngoài phạm vi giảng dạy.");
      return copy(
        v.questions.map((q: Row) => ({
          ...q,
          unitId: units.some((u: Row) => u.id === q.unitId)
            ? q.unitId
            : units[0].id,
          difficulty: "EASY",
          explanation:
            "Minh họa cách AI bổ sung giải thích. Bản xem thiết kế không gọi model; giáo viên cần kiểm tra nội dung trước khi lưu.",
        })),
      );
    }
    if (path === "/bank/import-word") {
      requireRole("TEACHER");
      if (
        !actor.assignments.some(
          (a) =>
            a.role === "TEACHER" &&
            a.classId === v.classId &&
            a.subject === scope.subject &&
            Number(a.grade) === scope.grade,
        ) ||
        !["TEST", "PRACTICE"].includes(v.purpose) ||
        !Array.isArray(v.questions) ||
        !v.questions.length ||
        v.questions.length > 20
      )
        throw Error("Kiểm tra lớp, phạm vi và câu hỏi.");
      for (const q of v.questions)
        if (
          !data.units.some((u: Row) => u.id === q.unitId) ||
          q.choices?.length !== 4 ||
          q.correct < 0 ||
          q.correct > 3 ||
          !q.stem?.trim()
        )
          throw Error("Câu hỏi chưa hợp lệ.");
      const entries = v.questions.map((q: Row, i: number) => ({
        ...copy(q),
        id: `word-${actor.id}-${v.importId}-${i}`,
        class_id: v.classId,
        purpose: v.purpose,
        status: "DRAFT",
        revision: 1,
      }));
      for (const entry of entries) {
        const prior = data.bank.find((q: Row) => q.id === entry.id);
        if (prior && JSON.stringify(prior) !== JSON.stringify(entry))
          throw Error("Lần nhập đã có nội dung khác. Tải lại ngân hàng.");
      }
      data.bank.push(
        ...entries.filter(
          (entry: Row) => !data.bank.some((q: Row) => q.id === entry.id),
        ),
      );
      return {
        count: entries.length,
        ids: entries.map((entry: Row) => entry.id),
      };
    }
    if (path === "/bank") {
      if (method === "GET")
        return copy(
          data.bank.map((q: Row) => ({
            ...q,
            body: q,
            status: q.status || "READY",
            purpose: q.purpose || "PRACTICE",
            class_id: q.class_id || "preview-6a",
            revision: q.revision || 1,
            version_id: q.id,
            lesson_title:
              data.lessons.find((l: Row) => l.id === q.lessonId)?.title ||
              "Thông tin và dữ liệu",
          })),
        );
      requireRole("TEACHER");
      data.bank.push({
        ...copy(v.question),
        id: id(),
        purpose: v.purpose,
        class_id: v.classId,
        revision: 1,
        status: "DRAFT",
      });
      return {};
    }
    if (parts[0] === "bank" && parts[1]) {
      requireRole("TEACHER");
      const current = find(data.bank, parts[1]);
      Object.assign(current, copy(v.question), {
        purpose: v.purpose,
        class_id: v.classId,
        revision: (current.revision || 1) + 1,
        status: "DRAFT",
      });
      return {};
    }
    if (parts[0] === "bank-versions") {
      requireRole("TEACHER");
      find(data.bank, parts[1]).status =
        parts[2] === "approve" ? "READY" : "ARCHIVED";
      return {};
    }
    if (path === "/assessments" || parts[0] === "assessments") {
      if (method === "GET") return copy(find(data.assessments, parts[1]));
      requireRole("TEACHER");
      if (parts[2] === "sessions") {
        const assessment = find(data.assessments, parts[1]);
        if (assessment.status !== "PUBLISHED")
          throw new Error("Cần duyệt đề trước khi mở phòng.");
        const session = {
          id: id(),
          title: assessment.title,
          assessment_id: assessment.id,
          class_id: assessment.classId,
          state: "WAITING_ROOM",
          join_code: String(100000 + sequence),
          questions: copy(assessment.questions),
          participants: [],
          answersByStudent: {},
          duration_seconds: assessment.durationSeconds,
          accepting: true,
        };
        data.sessions.push({
          id: session.id,
          title: session.title,
          state: session.state,
          join_code: session.join_code,
        });
        data.sessionDetails[session.id] = session;
        return copy(session);
      }
      if (parts[2] === "publish") {
        const a = find(data.assessments, parts[1]);
        if (!a.questions?.length) throw new Error("Đề chưa có câu hỏi.");
        a.status = "PUBLISHED";
        return {};
      }
      const cls = find(data.management.classes, v.classId);
      if (
        !actor.assignments.some(
          (a) =>
            a.classId === cls.id &&
            a.subject === "TIN6" &&
            (a.grade || 6) === cls.grade,
        )
      )
        throw new Error("Không được tạo đề cho lớp này.");
      const saved = {
        ...copy(v),
        id: parts[1] || id(),
        status: "DRAFT",
        duration_seconds: v.durationSeconds,
      };
      if (parts[1]) Object.assign(find(data.assessments, parts[1]), saved);
      else data.assessments.push(saved);
      return copy(saved);
    }
    if (path === "/sessions/join") {
      requireRole("STUDENT");
      const s = Object.values(data.sessionDetails).find(
        (s: any) => s.join_code === v.code,
      ) as Row | undefined;
      if (
        !s ||
        s.state !== "WAITING_ROOM" ||
        !s.accepting ||
        s.class_id !== "preview-6a"
      )
        throw new Error(
          "Mã không đúng, không thuộc lớp hoặc phòng không còn nhận học sinh.",
        );
      if (!s.participants.some((p: Row) => p.student_id === actor.id))
        s.participants.push({
          student_id: actor.id,
          name: actor.name,
          event_count: 0,
        });
      return { id: s.id };
    }
    function submitStudent(s: Row, studentId: string) {
      const participant = s.participants.find(
        (p: Row) => p.student_id === studentId,
      );
      if (!participant) throw new Error("Học sinh chưa tham gia phòng.");
      if (participant.submitted_at) return;
      participant.submitted_at = new Date().toISOString();
      const answers = s.answersByStudent[studentId] || {};
      participant.score = s.questions.reduce(
        (sum: number, q: Row) =>
          sum + (answers[q.id]?.choice === q.correct ? 1 : 0),
        0,
      );
      participant.max_score = s.questions.length;
    }
    if (parts[0] === "sessions") {
      const s = data.sessionDetails[parts[1]];
      if (!s) throw new Error("Phòng không tồn tại trong dữ liệu mẫu.");
      const isStudent = actor.assignments[0].role === "STUDENT";
      const participant = s.participants.find(
        (p: Row) => p.student_id === actor.id,
      );
      if (method === "GET" && parts.length === 2) {
        if (!isStudent) {
          requireRole("TEACHER");
          return copy(s);
        }
        if (!participant) throw new Error("Em chưa tham gia phòng.");
        if (
          !actor.assignments.some(
            (a) =>
              a.role === "STUDENT" &&
              a.classId === s.class_id &&
              a.subject === scope.subject,
          )
        )
          throw new Error("Không có quyền xem phòng kiểm tra này.");
        const released =
          s.state === "COMPLETED" &&
          !!participant.submitted_at &&
          !!s.released_at;
        const selected = s.answersByStudent[actor.id] || {};
        const resultQuestions = s.questions.map((q: Row, position: number) => ({
          id: q.id,
          position,
          stem: q.stem,
          outcome:
            selected[q.id]?.choice == null
              ? "UNANSWERED"
              : selected[q.id].choice === q.correct
                ? "CORRECT"
                : "INCORRECT",
        }));
        return {
          id: s.id,
          title: s.title,
          state: s.state,
          end_at: s.end_at,
          submitted_at: participant.submitted_at,
          score: released ? participant.score : undefined,
          max_score: released ? participant.max_score : undefined,
          released_at: s.released_at,
          result: released
            ? {
                total: resultQuestions.length,
                correct_count: resultQuestions.filter(
                  (q: Row) => q.outcome === "CORRECT",
                ).length,
                incorrect_count: resultQuestions.filter(
                  (q: Row) => q.outcome === "INCORRECT",
                ).length,
                unanswered_count: resultQuestions.filter(
                  (q: Row) => q.outcome === "UNANSWERED",
                ).length,
                questions: resultQuestions,
              }
            : undefined,
          questions: ["IN_PROGRESS", "COMPLETED"].includes(s.state)
            ? s.questions.map((q: Row, position: number) => ({
                id: q.id,
                stem: q.stem,
                choices: q.choices,
                position,
              }))
            : [],
          answers: Object.entries(s.answersByStudent[actor.id] || {}).map(
            ([question_id, a]) => ({ question_id, ...(a as Row) }),
          ),
        };
      }
      if (parts[2] === "answers") {
        requireRole("STUDENT");
        if (
          s.state !== "IN_PROGRESS" ||
          participant?.submitted_at ||
          !participant
        )
          throw new Error("Bài không còn nhận đáp án.");
        if (method === "DELETE") {
          if (!s.questions.some((q: Row) => q.id === parts[3]))
            throw new Error("Câu hỏi không thuộc bài kiểm tra.");
          delete (s.answersByStudent[actor.id] || {})[parts[3]];
          return {};
        }
        if (
          !s.questions.some((q: Row) => q.id === parts[3]) ||
          !Number.isInteger(v.choice) ||
          v.choice < 0 ||
          v.choice > 3
        )
          throw new Error("Đáp án không hợp lệ.");
        s.answersByStudent[actor.id] ||= {};
        s.answersByStudent[actor.id][parts[3]] = copy(v);
        return {};
      }
      if (parts[2] === "submit") {
        requireRole("STUDENT");
        if (s.state !== "IN_PROGRESS")
          throw new Error("Bài chưa mở hoặc đã kết thúc.");
        submitStudent(s, actor.id);
        return {};
      }
      if (parts[2] === "events") return {};
      requireRole("TEACHER");
      if (parts[2] === "start") {
        if (s.state !== "WAITING_ROOM")
          throw new Error("Phòng không ở trạng thái chờ.");
        s.state = "IN_PROGRESS";
        s.end_at = new Date(
          Date.now() + s.duration_seconds * 1000,
        ).toISOString();
      } else if (parts[2] === "close") {
        if (s.state !== "IN_PROGRESS")
          throw new Error("Bài không đang diễn ra.");
        s.participants.forEach((p: Row) => submitStudent(s, p.student_id));
        s.state = "COMPLETED";
      } else if (parts[2] === "stop-joining") {
        s.accepting = false;
      } else if (parts[2] === "release") {
        if (s.state !== "COMPLETED") throw new Error("Chưa kết thúc bài.");
        s.released_at = new Date().toISOString();
        for (const p of s.participants) {
          if (
            !data.profile.results.some((r: Row) => r.session_id === s.id) &&
            p.student_id === "preview-student"
          )
            data.profile.results.push({
              session_id: s.id,
              title: s.title,
              score: p.score,
              max_score: p.max_score,
              submitted_at: p.submitted_at,
            });
        }
      } else if (parts[2] === "analytics") {
        const submitted = s.participants.filter((p: Row) => p.submitted_at);
        const questions = s.questions.map((q: Row, i: number) => ({
          id: q.id,
          position: i,
          stem: q.stem,
          unit_title: data.units.find((u: Row) => u.id === q.unitId)?.title,
          unit_id: q.unitId,
          submissions: submitted.length,
          correct_count: submitted.filter(
            (p: Row) =>
              s.answersByStudent[p.student_id]?.[q.id]?.choice === q.correct,
          ).length,
        }));
        const knowledge = data.units.flatMap((unit: Row) => {
          const scoped = questions.filter((q: Row) => q.unit_id === unit.id);
          const possible = scoped.length * submitted.length;
          return possible
            ? [
                {
                  id: unit.id,
                  title: unit.title,
                  mastery: Math.round(
                    (100 *
                      scoped.reduce(
                        (sum: number, q: Row) => sum + q.correct_count,
                        0,
                      )) /
                      possible,
                  ),
                },
              ]
            : [];
        });
        return {
          knowledge,
          questions: questions.map((q: Row) => ({
            ...q,
            correct_percentage: q.submissions
              ? Math.round((100 * q.correct_count) / q.submissions)
              : null,
          })),
          events: [],
        };
      } else throw new Error("Thao tác phòng chưa mô phỏng.");
      const summary = find(data.sessions, s.id);
      summary.state = s.state;
      summary.released_at = s.released_at;
      return {};
    }
    if (parts[0] === "students" && parts[2] === "path-proposal") {
      requireRole("TEACHER");
      requireStudentAccess(parts[1]);
      return {
        artifactId: "scripted-proposal",
        draft: {
          summary: "Ôn lại cách nhận và xử lí thông tin · Đề xuất mô phỏng",
          items: [
            {
              lessonId: "p2",
              unitId: "p2",
              title: "Ôn bài Xử lí thông tin",
              reason:
                "Đề xuất theo kịch bản, giáo viên cần kiểm tra bằng chứng.",
            },
          ],
        },
      };
    }
    function validatePath() {
      requireRole("TEACHER");
      requireStudentAccess(v.studentId);
      if (
        !v.summary?.trim() ||
        !v.items?.length ||
        v.items.some(
          (i: Row) => !data.units.some((u: Row) => u.id === i.unitId),
        )
      )
        throw new Error("Cần mục tiêu và các bước gắn đúng nội dung.");
    }
    if (path === "/paths" && method === "POST") {
      validatePath();
      const p = {
        id: id(),
        student_id: v.studentId,
        summary: v.summary,
        status: "TEACHER_REVIEW",
        items: v.items.map((i: Row) => ({
          ...i,
          id: id(),
          lesson_id: i.lessonId,
          unit_id: i.unitId,
        })),
      };
      data.profile.paths.push(p);
      return copy(p);
    }
    if (parts[0] === "paths") {
      const p = find(data.profile.paths, parts[1]);
      if (actor.assignments[0].role === "STUDENT" && p.student_id !== actor.id)
        throw new Error("Lộ trình không thuộc học sinh đang xem.");
      requireStudentAccess(p.student_id);
      if (method === "PUT" && parts.length === 2) {
        validatePath();
        if (p.student_id !== v.studentId || p.status !== "TEACHER_REVIEW")
          throw new Error("Chỉ sửa lộ trình của học sinh khi còn chờ duyệt.");
        p.summary = v.summary;
        p.items = v.items.map((i: Row) => ({
          ...i,
          id: id(),
          lesson_id: i.lessonId,
          unit_id: i.unitId,
        }));
        return {};
      }
      if (["approve", "reject"].includes(parts[2])) {
        requireRole("TEACHER");
        if (p.status !== "TEACHER_REVIEW")
          throw new Error("Lộ trình không còn chờ duyệt.");
        p.status = parts[2] === "approve" ? "ASSIGNED" : "REJECTED";
      } else if (parts[2] === "start") {
        requireRole("STUDENT");
        if (p.status !== "ASSIGNED")
          throw new Error("Lộ trình chưa được giao.");
        p.status = "IN_PROGRESS";
      } else
        throw new Error(
          "Đánh giá lại cần bài kiểm tra thật, chưa mô phỏng hoàn tất tiến bộ.",
        );
      return {};
    }
    if (parts[0] === "path-items") {
      requireRole("STUDENT");
      for (const p of data.profile.paths) {
        const item = p.items.find((i: Row) => i.id === parts[1]);
        if (item) {
          if (p.student_id !== actor.id)
            throw new Error("Bước học không thuộc học sinh đang xem.");
          if (p.status !== "IN_PROGRESS")
            throw new Error("Lộ trình chưa bắt đầu.");
          item.completed_at = new Date().toISOString();
          if (p.items.every((i: Row) => i.completed_at))
            p.status = "REASSESSMENT";
          return {};
        }
      }
      throw new Error("Không có bước học này.");
    }
    if (path === "/decks") {
      if (method === "GET")
        return copy(
          actor.assignments[0].role === "TEACHER"
            ? data.decks.filter((d: Row) => d.owner === actor.id)
            : [],
        );
      requireRole("TEACHER");
      if (
        !v.title?.trim() ||
        !v.questions?.length ||
        v.subject !== "TIN6" ||
        v.grade !== 6 ||
        !actor.assignments.some(
          (a) =>
            a.subject === v.subject && (a.grade || 6) === v.grade && a.classId,
        )
      )
        throw new Error("Cần tên, câu hỏi và đúng môn/khối được phân công.");
      for (const q of v.questions)
        if (
          !q.stem?.trim() ||
          q.choices?.length !== 4 ||
          q.choices.some((c: string) => !c.trim()) ||
          new Set(q.choices.map((c: string) => c.trim())).size !== 4 ||
          !Number.isInteger(q.correct) ||
          q.correct < 0 ||
          q.correct > 3 ||
          !data.units.some((u: Row) => u.id === q.unitId)
        )
          throw new Error(
            "Kiểm tra nội dung, bốn đáp án khác nhau, đáp án đúng và kiến thức của từng câu.",
          );
      const saved = { ...copy(v), id: v.id || id(), owner: actor.id };
      if (v.id) Object.assign(find(data.decks, v.id), saved);
      else data.decks.push(saved);
      return copy(saved);
    }
    if (path === "/deliveries") {
      if (method === "GET")
        return copy(
          actor.assignments[0].role === "STUDENT"
            ? data.deliveries.filter((d: Row) =>
                d.classIds.includes("preview-6a"),
              )
            : data.deliveries,
        );
      requireRole("TEACHER");
      const deck = find(data.decks, v.deckId);
      if (!deck.reviewed || !v.classIds?.length)
        throw new Error("Duyệt bộ đề và chọn lớp trước khi giao.");
      if (
        v.classIds.some(
          (key: string) =>
            !actor.assignments.some(
              (a) =>
                a.classId === key &&
                a.grade === deck.grade &&
                a.subject === deck.subject,
            ),
        )
      )
        throw new Error("Lớp không thuộc môn/khối được phân công.");
      const saved = {
        id: id(),
        ...copy(v),
        title: deck.title,
        questions: copy(deck.questions),
        open: true,
      };
      data.deliveries.push(saved);
      return copy(saved);
    }
    if (parts[0] === "deliveries" && parts[2] === "close") {
      requireRole("TEACHER");
      find(data.deliveries, parts[1]).open = false;
      return {};
    }
    if (path === "/quiz-attempts") {
      if (method === "GET")
        return copy(
          data.quizAttempts.filter(
            (a: Row) =>
              actor.assignments[0].role === "TEACHER" ||
              a.studentId === actor.id,
          ),
        );
      requireRole("STUDENT");
      const delivery = find(data.deliveries, v.deliveryId);
      if (
        !delivery.open ||
        delivery.type !== "PRACTICE" ||
        !delivery.classIds.includes("preview-6a")
      )
        throw new Error("Bài ôn tập chưa mở cho lớp của em.");
      if (
        delivery.questions.some(
          (q: Row) =>
            !Number.isInteger(v.answers?.[q.id]) ||
            v.answers[q.id] < 0 ||
            v.answers[q.id] > 3,
        )
      )
        throw new Error("Em cần trả lời tất cả câu trước khi nộp.");
      const score = delivery.questions.filter(
        (q: Row) => v.answers[q.id] === q.correct,
      ).length;
      const attempt = {
        id: id(),
        deliveryId: delivery.id,
        studentId: actor.id,
        studentName: actor.name,
        score,
        total: delivery.questions.length,
        answers: copy(v.answers),
        submittedAt: new Date().toISOString(),
      };
      data.quizAttempts.push(attempt);
      return copy(attempt);
    }
    if (path === "/budget/calls") return [];
    if (path === "/prototype-budget") {
      requireRole("ADMIN");
      if (!Number.isFinite(v.limit) || v.limit < 0 || v.limit > 10000000)
        throw new Error(
          "Hạn mức phải từ 0 đến 10 triệu đồng trong bản thiết kế.",
        );
      data.prototypeBudget = v.limit;
      return {};
    }
    throw new Error(
      "Thao tác này chưa có trong bản tương tác. Không có yêu cầu nào được gửi tới backend.",
    );
  }
  reset();
  async function loggedRequest(path: string, method = "GET", input?: unknown) {
    const result = await request(path, method, input);
    if (method !== "GET" && !["/assistant", "/logout"].includes(path))
      data.management.audit.unshift({
        id: id(),
        action: `Thao tác mẫu: ${method} ${path.split("?")[0]}`,
        actor: actor.name,
        created_at: new Date().toISOString(),
        entity_id: "prototype",
      });
    return result;
  }
  return {
    request: loggedRequest,
    overview,
    role,
    reset,
    resetEmpty,
    resetSetupDemo,
    question,
  };
}
export const prototype = createPrototype();
export function enablePrototype() {
  setLocalTransport(prototype.request);
}
