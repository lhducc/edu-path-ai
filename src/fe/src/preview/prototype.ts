import { practiceCounts } from "../features/practice/practiceCounts";
import { knowledgeWorkspaceRequest } from "./knowledgeWorkspace";
import { validQuestionContent } from "../shared/quiz/QuestionEditor";
import {
  isStructured,
  responseOutcome,
  responsePoints,
  responseComplete,
  validResponse,
  publicTakingQuestion,
  type StructuredQuestion,
} from "../shared/quiz/questionResponses";
import {
  isMultipleChoice,
  correctChoices,
  matchesChoices,
} from "../shared/quiz/choiceAnswers";
import { yearReadOnly } from "../features/school/setup/setupAdmission";
import { pointsTotal } from "../shared/quiz/questionPoints";
import { setLocalTransport, type Row, type User } from "../shared/api/api";
import { previewOverview, previewUser } from "./preview";
import { seedDemo } from "./demoData";
import { syncDemoSessions, saveDemoSession } from "./demoSessions";
import { setupRequest, setupState } from "../features/school/setup/setupModel";
import {
  createTestPlan,
  updateTestRoom,
  settlePreviewGrades,
  testFixtureDecks,
  testFixtureRoster,
  type TestPlan,
} from "../features/assessments/testModel";

// Synthetic, tab-local state. This adapter never falls through to the real API.
export function createPrototype(options: { demo?: boolean } = {}) {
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
        intendedUse: "PRACTICE",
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
    data.practiceRuns = [];
    data.explanationCache = {};
    data.sessions = [];
    data.sessionDetails = {};
    data.explanationCache = {};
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
        year_name: "2026 – 2027",
        class_id: "preview-6a",
        teacher_id: "preview-teacher",
        revision: 1,
        class_name: "6A1",
        semester: 1,
        title: "Đánh giá chủ đề 1",
        score: 7,
        max_score: 10,
        published_at: "2026-10-14",
        category: "REGULAR",
      },
    ];
    data.profile.paths = []; // Begin the prototype with a completed result, not an unearned assigned path.
    if (options.demo) seedDemo(data, question);
    scope = { subject: "TIN6", grade: 6 };
    role("STUDENT");
    syncDemoSessions(data, actor);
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
      "practiceRuns",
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
    if (data.demo && value === "TEACHER")
      actor.assignments.push(
        ...setupState(data)
          .heads.filter((h: Row) => h.userId === person.id)
          .flatMap((h: Row) =>
            h.grades.map((grade: string) => ({
              role: "SUBJECT_HEAD",
              subject: h.subject,
              grade: Number(grade),
              classId: "",
            })),
          ),
      );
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
    const mastery = new Map<
      string,
      { total: number; earned: number; count: number }
    >();
    if (data.demo)
      for (const plan of data.testPlans as TestPlan[])
        for (const room of plan.rooms.filter((r) => r.released)) {
          const person = room.participants.find(
            (p) => p.id === studentId && p.submitted,
          );
          if (!person) continue;
          for (const q of person.questions) {
            const evidence = mastery.get(q.unitId) || {
              total: 0,
              earned: 0,
              count: 0,
            };
            evidence.total += q.weight || 1;
            evidence.earned += responsePoints(
              q as StructuredQuestion,
              person.answers[q.id],
              person.selections?.[q.id],
              person.responses?.[q.id],
            );
            evidence.count++;
            mastery.set(q.unitId, evidence);
          }
        }
    return {
      ...base,
      ...(data.demo
        ? {
            results: data.profile.results.filter(
              (r: Row) => r.student_id === studentId,
            ),
            mastery: [...mastery].map(([unit_id, evidence]) => ({
              unit_id,
              title: data.units.find((u: Row) => u.id === unit_id)?.title,
              mastery: Math.round((evidence.earned / evidence.total) * 100),
              evidence_count: evidence.count,
            })),
          }
        : {}),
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
    syncDemoSessions(data, actor);
    if (data.demo)
      for (const lesson of data.lessons) {
        lesson.content_count = data.knowledge
          .filter((source: Row) => source.status === "PUBLISHED")
          .flatMap((source: Row) => source.chunks || [])
          .filter((chunk: Row) => chunk.lesson_id === lesson.id).length;
      }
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
      live_sessions: data.demo
        ? data.testPlans
            .flatMap((p: TestPlan) => p.rooms)
            .filter((r: Row) => r.state === "IN_PROGRESS").length
        : data.sessions.filter((s: Row) => s.state === "IN_PROGRESS").length,
      review_paths: data.profile.paths.filter(
        (p: Row) => p.status === "TEACHER_REVIEW",
      ).length,
      review_sources: data.knowledge.filter(
        (s: Row) => s.status === "SUBMITTED",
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
    const practiceBlocked = (completingRun = "") =>
      data.practiceRuns?.some(
        (r: Row) =>
          r.studentId === actor.id &&
          r.mode === "SELF_TEST" &&
          r.state === "ACTIVE" &&
          r.id !== completingRun,
      ) ||
      Object.values(data.sessionDetails || {}).some(
        (session: any) =>
          session.state === "IN_PROGRESS" &&
          new Date(session.end_at).getTime() > Date.now() &&
          session.participants?.some(
            (p: Row) => p.student_id === actor.id && !p.submitted_at,
          ),
      );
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
        if (new Set(v.classIds).size !== classes.length || classes.length > 50)
          throw Error("Không chọn trùng lớp trong cùng đợt (tối đa 50 lớp).");
        const parent = v.planId
          ? teacherTestPlans().find((p) => p.id === v.planId)
          : undefined;
        if (v.planId && !parent)
          throw Error("Hồ sơ kiểm tra nằm ngoài phạm vi.");
        if (
          !parent &&
          (!v.sourceIds?.length ||
            v.sourceIds.some((key: string) => {
              const deck = find(data.decks, key);
              return (
                !deck.reviewed ||
                deck.owner !== actor.id ||
                deck.subject !== v.subject ||
                deck.grade !== v.grade
              );
            }))
        )
          throw new Error("Chọn bộ câu hỏi đã duyệt đúng phạm vi.");
        const sources = parent
          ? parent.variants.flatMap((v) => v.questions)
          : v.sourceIds.flatMap(
              (key: string) => find(data.decks, key).questions,
            );
        if (
          !parent &&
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
        const saved = createTestPlan(
          v.config,
          parent?.variants || v.variants,
          classes,
          roster,
          {
            id: id(),
            owner: actor.id,
            subject: v.subject,
            grade: v.grade,
            synthetic: v.synthetic,
          },
        );
        saved.rooms.forEach((r) => {
          r.round = parent
            ? Math.max(...parent.rooms.map((r) => r.round || 1)) + 1
            : 1;
          r.config = {
            ...copy(v.config),
            title: `${v.config.title} - ${r.name}`,
          };
          r.variants = copy(saved.variants);
        });
        if (parent) {
          parent.rooms.push(...saved.rooms);
          return copy(parent);
        }
        saved.sourceIds = v.sourceIds;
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
        if (["APPROVE_LATE", "REJECT_LATE"].includes(v.action)) {
          const room = plan.rooms.find((r) => r.id === parts[3]);
          const person = room?.participants.find((p) => p.id === v.studentId);
          if (
            !room ||
            room.state !== "IN_PROGRESS" ||
            !room.lateRequests?.some((r) => r.student_id === v.studentId) ||
            !person
          )
            throw Error("Yêu cầu vào trễ không còn hợp lệ.");
          room.lateRequests = room.lateRequests.filter(
            (r) => r.student_id !== v.studentId,
          );
          data.admissions ||= {};
          data.admissions[`${room.id}:${person.id}`] =
            v.action === "APPROVE_LATE" ? "APPROVED" : "REJECTED";
          if (v.action === "APPROVE_LATE") {
            person.joined = true;
            person.variant = plan.variants[0].code;
            person.questions = copy(plan.variants[0].questions);
          }
          return copy(plan);
        }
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
    if (
      parts[0] === "sessions" &&
      ["grading", "essay-grades", "essay-suggestions"].includes(parts[2])
    ) {
      requireRole("TEACHER");
      const plan = teacherTestPlans().find((p) =>
        p.rooms.some((r) => r.id === parts[1]),
      );
      const room = plan?.rooms.find((r) => r.id === parts[1]);
      if (!plan || !room || !["GRADING", "COMPLETED"].includes(room.state))
        throw Error("Phiên chưa sẵn sàng chấm hoặc ngoài phạm vi.");
      const students = room.participants.filter((p) => p.submitted);
      const questions = [
        ...new Map(
          students
            .flatMap((p) =>
              p.questions.map((q, position): Row => ({ ...q, position })),
            )
            .filter((q) => q.kind === "ESSAY")
            .map((q) => [q.id, q]),
        ).values(),
      ];
      if (parts[2] === "essay-grades" || parts[2] === "essay-suggestions") {
        if (
          method !== (parts[2] === "essay-suggestions" ? "POST" : "PUT") ||
          room.released
        )
          throw Error("Kết quả đã công bố hoặc thao tác không hợp lệ.");
        const student = students.find((p) => p.id === parts[3]),
          q = student?.questions.find(
            (q) => q.id === parts[4] && q.kind === "ESSAY",
          );
        if (!student || !q) throw Error("Bài hoặc câu không thuộc phiên.");
        const revision = student.essayGrades?.[q.id]?.revision || 0;
        const signature = JSON.stringify([
          "essay-grading-v2-semantic-half-point",
          actor.id,
          room.id,
          student.id,
          q.id,
          q.stem,
          q.rubric,
          q.weight,
          student.responses?.[q.id],
          revision,
        ]);
        data.essaySuggestions ||= [];
        if (parts[2] === "essay-suggestions") {
          if (!q.rubric?.trim())
            throw Error(
              "Câu này chưa có đáp án tham chiếu để AI đối chiếu. Thầy cô chấm tay.",
            );
          const prior = data.essaySuggestions.find(
            (d: Row) => d.signature === signature,
          );
          if (prior) return copy({ ...prior, cached: true });
          const blank = !student.responses?.[q.id]?.text?.trim();
          const draft = {
            artifactId: id(),
            signature,
            sessionId: room.id,
            studentId: student.id,
            questionId: q.id,
            draft: true,
            cached: false,
            suggestion: {
              score: blank ? 0 : Math.floor(q.weight) / 2,
              achieved: [],
              missing: ["Giáo viên đối chiếu từng ý trong đáp án tham chiếu."],
              reason: blank
                ? "Học sinh chưa viết câu trả lời. Giáo viên xem lại trước khi lưu điểm."
                : "Gợi ý mẫu cho thao tác rà soát; giáo viên đối chiếu bài làm và điều chỉnh điểm trước khi lưu.",
            },
          };
          data.essaySuggestions.push(draft);
          return copy(draft);
        }
        if (
          typeof v.score !== "number" ||
          !Number.isFinite(v.score) ||
          v.score < 0 ||
          v.score > q.weight ||
          Math.abs(v.score * 10000 - Math.round(v.score * 10000)) > 0.000001 ||
          typeof v.comment !== "string" ||
          [...v.comment].length > 4000
        )
          throw Error("Điểm hoặc nhận xét không hợp lệ.");
        const current = student.essayGrades?.[q.id];
        if ((current?.revision || 0) !== v.revision)
          throw Error("Điểm đã thay đổi. Tải lại trước khi lưu.");
        if (
          v.suggestionId &&
          !data.essaySuggestions.some(
            (d: Row) =>
              d.artifactId === v.suggestionId && d.signature === signature,
          )
        )
          throw Error("Gợi ý không thuộc bài, câu hoặc phiên bản điểm này.");
        student.essayGrades ||= {};
        student.essayGrades[q.id] = {
          score: v.score,
          comment: v.comment,
          revision: (current?.revision || 0) + 1,
        };
        settlePreviewGrades(room);
        return copy({
          score: student.score,
          pending_count: student.pendingCount,
          revision: student.essayGrades[q.id].revision,
        });
      }
      return copy({
        sessionId: room.id,
        title: plan.title,
        state: room.state,
        published: room.released,
        questions,
        students: students.map((p) => ({
          student_id: p.id,
          name: p.name,
          username: p.code,
          score: p.score,
          max_score: p.maxScore,
          auto_score: p.autoScore,
          auto_max_score: p.autoMaxScore,
          pending_count: p.pendingCount,
        })),
        answers: students.flatMap((p) =>
          questions
            .filter((q) => p.responses?.[q.id])
            .map((q) => ({
              student_id: p.id,
              question_id: q.id,
              response: p.responses?.[q.id],
            })),
        ),
        grades: students.flatMap((p) =>
          Object.entries(p.essayGrades || {}).map(([question_id, g]) => ({
            student_id: p.id,
            question_id,
            ...g,
          })),
        ),
      });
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
    if (parts[0] === "students" && parts[2] === "parent-summary") {
      requireRole("PARENT");
      requireStudentAccess(parts[1]);
      const profile = profileFor(parts[1]);
      const last = profile.results.at(-1);
      return {
        summary: last
          ? `${profile.name} đã hoàn thành ${profile.results.length} bài đánh giá được công bố. Kết quả gần nhất là ${last.score}/${last.max_score}. Gia đình có thể đồng hành cùng em theo lộ trình giáo viên đã giao và xem các nhận xét được chia sẻ.`
          : "Chưa có kết quả được công bố. Gia đình có thể khuyến khích em học theo chương trình.",
      };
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
    if (path === "/report-card" && method === "GET") {
      const studentId = params.get("studentId") || "";
      requireStudentAccess(studentId);
      return copy({
        courses: data.enrollments
          .filter((e: Row) => e.student_id === studentId)
          .flatMap((e: Row) =>
            data.subjects
              .filter((s: Row) =>
                data.management.class_subjects.some(
                  (link: Row) =>
                    link.class_id === e.class_id && link.subject === s.code,
                ),
              )
              .map((s: Row) => ({
                academic_year_id: e.year_id,
                year_name: e.year_name,
                class_id: e.class_id,
                class_name: e.class_name,
                grade: e.grade,
                subject: s.code,
                subject_name: s.name,
              })),
          ),
        entries: data.grades.filter(
          (g: Row) => g.student_id === studentId && g.published_at,
        ),
      });
    }
    if (path === "/gradebook" && method === "GET") {
      const studentId = params.get("studentId");
      if (studentId) requireStudentAccess(studentId);
      else requireRole("TEACHER");
      return copy(
        data.grades
          .filter((g: Row) =>
            studentId
              ? g.student_id === studentId && g.published_at
              : (g.teacher_id === actor.id || !g.teacher_id) &&
                g.subject === scope.subject,
          )
          .map((g: Row) => ({
            ...g,
            student_name: data.students.find((s: Row) => s.id === g.student_id)
              ?.name,
            student_code: data.students.find((s: Row) => s.id === g.student_id)
              ?.student_code,
          })),
      );
    }
    if (path === "/ai-feedback") {
      if (practiceBlocked()) throw Error("Trợ lí tạm dừng trong bài kiểm tra.");
      if (v.attemptId) {
        const attempt = find(data.quizAttempts, v.attemptId);
        requireStudentAccess(attempt.studentId);
        const counts = practiceCounts(attempt);
        return {
          artifactId: id(),
          draft: true,
          text: `Em đã trả lời đúng ${counts.correctCount} câu, sai ${counts.wrongCount} câu và còn ${counts.unansweredCount} câu chưa trả lời. Hãy xem giải thích của các câu cần ôn rồi luyện tập lại.`,
        };
      }
      const studentId = v.studentId || actor.id;
      requireStudentAccess(studentId);
      const profile = profileFor(studentId);
      const last = profile.results.at(-1);
      return {
        artifactId: id(),
        text: last
          ? `${profile.name} có kết quả ${last.score}/${last.max_score} ở ${last.title}. Hãy xem lại các câu chưa đúng và luyện thêm theo lộ trình được giáo viên giao.`
          : `${profile.name} hãy hoàn thành bài luyện tập để có thêm bằng chứng học tập.`,
        draft: true,
      };
    }
    if (path === "/grade-imports") {
      requireRole("TEACHER");
      const cls = find(data.classes, v.classId);
      if (
        !actor.assignments.some(
          (a) => a.classId === cls.id && a.subject === scope.subject,
        )
      )
        throw Error("Lớp ngoài phạm vi phân công.");
      const codes = new Set();
      const rows = (v.rows || []).map((row: Row) => {
        const student = data.students.find(
          (s: Row) =>
            s.student_code === row.code && s.class_ids.includes(cls.id),
        );
        const error = !student
          ? "Không tìm thấy học sinh trong lớp"
          : codes.has(row.code)
            ? "Mã học sinh trùng"
            : !Number.isFinite(row.score) ||
                !Number.isFinite(row.maxScore) ||
                row.score < 0 ||
                row.maxScore <= 0 ||
                row.score > row.maxScore
              ? "Điểm không hợp lệ"
              : "";
        codes.add(row.code);
        return { ...row, studentId: student?.id, name: student?.name, error };
      });
      const valid =
        rows.length > 0 &&
        rows.length <= 100 &&
        rows.every((r: Row) => !r.error) &&
        ["REGULAR", "MIDTERM", "FINAL"].includes(v.category) &&
        [1, 2].includes(v.semester) &&
        v.title?.trim().length >= 3;
      data.gradeImports ||= [];
      if (!v.confirm) {
        const batchId = id();
        data.gradeImports.push({
          batchId,
          input: copy({ ...v, confirm: false }),
          owner: actor.id,
        });
        return { batchId, rows, valid };
      }
      const batch = data.gradeImports.find(
        (b: Row) => b.batchId === v.batchId && b.owner === actor.id,
      );
      if (
        !batch ||
        !valid ||
        JSON.stringify(batch.input) !==
          JSON.stringify({ ...v, confirm: false, batchId: undefined })
      )
        throw Error("Danh sách thay đổi; kiểm tra lại trước khi nhập.");
      if (batch.completed) return { imported: rows.length };
      for (const row of rows)
        await request("/gradebook", "POST", {
          ...v,
          studentId: row.studentId,
          score: row.score,
          maxScore: row.maxScore,
        });
      batch.completed = true;
      return { imported: rows.length };
    }
    if (parts[0] === "sessions" && parts[2] === "record-grades") {
      requireRole("TEACHER");
      const plan = teacherTestPlans().find((p) =>
        p.rooms.some((r) => r.id === parts[1]),
      );
      const room = plan?.rooms.find((r) => r.id === parts[1]);
      if (
        !room ||
        room.state !== "COMPLETED" ||
        !["REGULAR", "MIDTERM", "FINAL"].includes(v.category) ||
        ![1, 2].includes(v.semester)
      )
        throw Error("Chọn bài đã chấm, học kỳ và loại điểm.");
      let created = 0;
      for (const student of room.participants.filter((p) => p.submitted)) {
        if (
          data.grades.some(
            (g: Row) => g.session_id === room.id && g.student_id === student.id,
          )
        )
          continue;
        const saved = await request("/gradebook", "POST", {
          studentId: student.id,
          classId: room.classId,
          title: plan!.title,
          score: student.score,
          maxScore: student.maxScore,
          semester: v.semester,
          category: v.category,
        });
        find(data.grades, saved.id).session_id = room.id;
        created++;
      }
      return { created };
    }
    if (
      (path === "/gradebook" || parts[0] === "gradebook") &&
      method !== "GET"
    ) {
      requireRole("TEACHER");
      const current = parts[1] ? find(data.grades, parts[1]) : null;
      if (current && current.teacher_id && current.teacher_id !== actor.id)
        throw Error("Điểm không thuộc giáo viên.");
      if (
        current &&
        (current.subject !== scope.subject ||
          !actor.assignments.some(
            (a) =>
              a.role === "TEACHER" &&
              a.classId === current.class_id &&
              a.subject === scope.subject,
          ))
      )
        throw Error("Điểm nằm ngoài môn/lớp được phân công.");
      if (current && current.revision !== v.revision)
        throw Error("Điểm đã thay đổi. Tải lại trước khi sửa.");
      if (parts[2] === "publish") {
        if (!current) throw Error("Không tìm thấy điểm.");
        if (!current.category)
          throw Error("Thầy cô chọn loại điểm trước khi công bố.");
        current.published_at ||= new Date().toISOString();
        current.revision++;
        return {};
      }
      if (
        !["REGULAR", "MIDTERM", "FINAL"].includes(v.category) ||
        !Number.isFinite(v.score) ||
        !Number.isFinite(v.maxScore) ||
        v.score < 0 ||
        v.maxScore <= 0 ||
        v.score > v.maxScore ||
        v.title?.trim().length < 3 ||
        ![1, 2].includes(v.semester)
      )
        throw Error("Kiểm tra loại điểm, học kỳ và điểm.");
      const enrollment = data.enrollments.find(
        (e: Row) =>
          e.student_id === v.studentId &&
          e.class_id === v.classId &&
          !e.ended_at,
      );
      if (!enrollment) throw Error("Học sinh không thuộc lớp.");
      if (
        !actor.assignments.some(
          (a) =>
            a.role === "TEACHER" &&
            a.classId === v.classId &&
            a.subject === scope.subject,
        )
      )
        throw Error("Lớp không thuộc phân công.");
      if (
        current &&
        (current.student_id !== v.studentId ||
          current.class_id !== v.classId ||
          current.semester !== v.semester)
      )
        throw Error("Không đổi học sinh, lớp hoặc học kỳ.");
      if (current?.published_at && v.reason?.trim().length < 5)
        throw Error("Điều chỉnh điểm công bố cần lý do.");
      if (
        current?.session_id &&
        (v.score !== current.score || v.maxScore !== current.max_score)
      )
        throw Error("Điểm bài kiểm tra giữ nguyên kết quả nguồn.");
      const next = {
        id: current?.id || id(),
        teacher_id: actor.id,
        student_id: v.studentId,
        student_name: find(data.students, v.studentId).name,
        class_id: v.classId,
        class_name: enrollment.class_name,
        academic_year_id: enrollment.year_id,
        year_name: enrollment.year_name,
        semester: v.semester,
        subject: scope.subject,
        subject_name: data.subjects.find((s: Row) => s.code === scope.subject)
          ?.name,
        title: v.title.trim(),
        score: v.score,
        max_score: v.maxScore,
        category: v.category,
        revision: (current?.revision || 0) + 1,
      };
      if (current) Object.assign(current, next);
      else data.grades.push(next);
      return { id: next.id };
    }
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
            (book.chunks || []).some(
              (chunk: Row) => chunk.lesson_id === lesson.id,
            ),
        );
        if (!published) throw Error("Bài học chưa có nội dung được xuất bản.");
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
      if (practiceBlocked())
        throw Error(
          "Trợ lý tạm dừng trong bài kiểm tra hoặc lượt Tự kiểm tra.",
        );
      if (v.deliveryId) {
        const eligibleRuns = (data.practiceRuns || [])
          .filter(
            (r: Row) =>
              r.studentId === actor.id &&
              r.deliveryId === v.deliveryId &&
              ((r.mode === "STUDY" && r.state === "ACTIVE") ||
                r.state === "SUBMITTED") &&
              (!v.runId || r.id === v.runId),
          )
          .reverse();
        const run =
          eligibleRuns.find((r: Row) => r.state === "ACTIVE") ||
          eligibleRuns[0];
        if (!run?.explanations?.[v.questionId])
          throw Error("Em hãy mở giải thích trước khi hỏi thêm.");
      }
      if (
        v.lessonId &&
        !data.knowledge.some(
          (book: Row) =>
            book.status === "PUBLISHED" &&
            (book.chunks || []).some(
              (chunk: Row) => chunk.lesson_id === v.lessonId,
            ),
        )
      )
        throw Error("Bài học chưa có nội dung được xuất bản.");
      if (data.demo && v.lessonId) {
        const book = data.knowledge.find(
          (b: Row) =>
            b.status === "PUBLISHED" &&
            b.chunks?.some(
              (c: Row) =>
                c.lesson_id === v.lessonId &&
                (!v.sectionId || c.section_id === v.sectionId),
            ),
        );
        const chunk = book?.chunks.find(
          (c: Row) =>
            c.lesson_id === v.lessonId &&
            (!v.sectionId || c.section_id === v.sectionId),
        );
        if (chunk)
          return {
            answer: `${chunk.content
              .split(/(?<=[.!?])\s+/)
              .slice(0, 3)
              .join(
                " ",
              )}\n\nBạn hãy đọc ví dụ trong trang sách rồi thử giải thích lại bằng lời của mình nhé.`,
            citations: [
              {
                id: book.id,
                title: book.title,
                page: chunk.printed_page || chunk.page,
              },
            ],
          };
      }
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
          explanationOrigin: "AI_ASSISTED",
        })),
      );
    }
    if (path === "/bank/import-word") {
      // The teacher bank accepts essays; /decks still rejects ESSAY for PRACTICE.
      requireRole("TEACHER");
      if (
        !actor.assignments.some(
          (a) =>
            a.role === "TEACHER" &&
            a.classId === v.classId &&
            a.subject === scope.subject &&
            Number(a.grade) === scope.grade,
        ) ||
        !Array.isArray(v.questions) ||
        !v.questions.length ||
        v.questions.length > 20
      )
        throw Error("Kiểm tra lớp và câu hỏi.");
      for (const q of v.questions)
        if (
          !data.units.some((u: Row) => u.id === q.unitId) ||
          !validQuestionContent(q) ||
          !q.stem?.trim()
        )
          throw Error("Câu hỏi chưa hợp lệ.");
      const entries = v.questions.map((q: Row, i: number) => ({
        ...copy(q),
        id: `word-${actor.id}-${v.importId}-${i}`,
        class_id: v.classId,
        purpose: "SHARED",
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
            purpose: "SHARED",
            class_id: q.class_id || "preview-6a",
            revision: q.revision || 1,
            version_id: q.id,
            lesson_title:
              data.lessons.find((l: Row) => l.id === q.lessonId)?.title ||
              "Thông tin và dữ liệu",
          })),
        );
      requireRole("TEACHER");
      if (!validQuestionContent(v.question))
        throw Error("Câu hỏi không hợp lệ.");
      data.bank.push({
        ...copy(v.question),
        id: id(),
        purpose: "SHARED",
        class_id: v.classId,
        revision: 1,
        status: "DRAFT",
      });
      return {};
    }
    if (parts[0] === "bank" && parts[1]) {
      requireRole("TEACHER");
      const current = find(data.bank, parts[1]);
      if (!validQuestionContent(v.question))
        throw Error("Câu hỏi không hợp lệ.");
      Object.assign(current, copy(v.question), {
        purpose: "SHARED",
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
      if (data.demo) {
        const plan = (data.testPlans as TestPlan[]).find((p) =>
          p.rooms.some((r) => r.joinCode === v.code),
        );
        const room = plan?.rooms.find((r) => r.joinCode === v.code);
        const person = room?.participants.find((p) => p.id === actor.id);
        if (
          room?.state === "IN_PROGRESS" &&
          person &&
          room.endAt! > Date.now()
        ) {
          if (!person.joined) {
            room.lateRequests ||= [];
            if (!room.lateRequests.some((r) => r.student_id === actor.id))
              room.lateRequests.push({
                student_id: actor.id,
                name: actor.name,
                username: actor.username,
                requested_at: new Date().toISOString(),
              });
            data.admissions ||= {};
            data.admissions[`${room.id}:${actor.id}`] = "PENDING";
          }
          return { id: room.id };
        }
      }
      const s = Object.values(data.sessionDetails).find(
        (s: any) => s.join_code === v.code,
      ) as Row | undefined;
      if (
        !s ||
        s.state !== "WAITING_ROOM" ||
        !s.accepting ||
        !actor.assignments.some(
          (a) => a.classId === s.class_id && a.role === "STUDENT",
        )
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
      participant.auto_score =
        Math.round(
          s.questions.reduce(
            (sum: number, q: Row) =>
              sum +
              responsePoints(
                q as StructuredQuestion,
                answers[q.id]?.choice,
                answers[q.id]?.selectedChoices,
                answers[q.id]?.response,
              ),
            0,
          ) * 10000,
        ) / 10000;
      participant.max_score = s.questions.reduce(
        (sum: number, q: Row) => sum + (q.weight || 1),
        0,
      );
      participant.auto_max_score = s.questions
        .filter((q: Row) => q.kind !== "ESSAY")
        .reduce((sum: number, q: Row) => sum + (q.weight || 1), 0);
      participant.pending_count = s.questions.filter(
        (q: Row) => q.kind === "ESSAY",
      ).length;
      participant.score = participant.pending_count
        ? null
        : participant.auto_score;
    }
    if (parts[0] === "sessions") {
      if (data.demo && parts[2] === "events") {
        requireRole("STUDENT");
        const plan = (data.testPlans as TestPlan[]).find((p) =>
          p.rooms.some((r) => r.id === parts[1]),
        );
        if (!plan) throw Error("Không tìm thấy phiên kiểm tra.");
        data.demoEvents ||= [];
        if (v.id && data.demoEvents.includes(v.id)) return {};
        const saved = updateTestRoom(plan, parts[1], v.type, actor.id);
        data.testPlans[data.testPlans.indexOf(plan)] = saved;
        if (v.id) data.demoEvents.push(v.id);
        return {};
      }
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
        if (
          !participant &&
          data.demo &&
          data.admissions?.[`${s.id}:${actor.id}`]
        )
          return {
            id: s.id,
            title: s.title,
            state: s.state,
            end_at: s.end_at,
            admission_status: data.admissions[`${s.id}:${actor.id}`],
            questions: [],
            answers: [],
          };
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
        const reviewAllowed =
          s.state === "COMPLETED" &&
          !!participant.submitted_at &&
          !!s.review_released_at;
        const submitted = !!participant.submitted_at;
        const selected = s.answersByStudent[actor.id] || {};
        const resultQuestions = s.questions.map((q: Row, position: number) => ({
          id: q.id,
          position,
          stem: q.stem,
          outcome: responseOutcome(
            q as StructuredQuestion,
            selected[q.id]?.choice,
            selected[q.id]?.selectedChoices,
            selected[q.id]?.response,
          ),
        }));
        return {
          id: s.id,
          title: s.title,
          state: s.state,
          end_at: s.end_at,
          auto_collect_after: s.auto_collect_after,
          submitted_at: participant.submitted_at,
          score: submitted ? participant.score : undefined,
          max_score: submitted ? participant.max_score : undefined,
          auto_score: submitted ? participant.auto_score : undefined,
          auto_max_score: submitted ? participant.auto_max_score : undefined,
          pending_count: submitted ? participant.pending_count : undefined,
          released_at: s.released_at,
          review_released_at: reviewAllowed ? s.review_released_at : undefined,
          review: reviewAllowed
            ? s.questions.map((q: Row) => ({
                ...copy(q),
                response: copy(selected[q.id]?.response || {}),
                id: q.id,
                choices: q.choices,
                correctChoices: q.correctAnswers?.length
                  ? q.correctAnswers
                  : [q.correct],
                selectedChoices:
                  selected[q.id]?.selectedChoices ||
                  (selected[q.id]?.choice == null
                    ? []
                    : [selected[q.id].choice]),
                explanation: q.explanation,
              }))
            : undefined,
          result: submitted
            ? {
                total: resultQuestions.length,
                pending_count: participant.pending_count,
                correct_count: resultQuestions.filter(
                  (q: Row) => q.outcome === "CORRECT",
                ).length,
                partial_count: resultQuestions.filter(
                  (q: Row) => q.outcome === "PARTIAL",
                ).length,
                incorrect_count: resultQuestions.filter(
                  (q: Row) => q.outcome === "INCORRECT",
                ).length,
                unanswered_count: resultQuestions.filter(
                  (q: Row) => q.outcome === "UNANSWERED",
                ).length,
                questions: reviewAllowed ? resultQuestions : [],
              }
            : undefined,
          questions:
            !submitted && ["IN_PROGRESS", "COMPLETED"].includes(s.state)
              ? s.questions.map((q: Row, position: number) => ({
                  ...publicTakingQuestion(q as StructuredQuestion),
                  position,
                }))
              : [],
          answers: submitted
            ? []
            : Object.entries(s.answersByStudent[actor.id] || {}).map(
                ([question_id, a]) => ({
                  question_id,
                  choice: null,
                  ...(a as Row),
                  selected_choices: (a as Row).selectedChoices || [],
                }),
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
        const question = s.questions.find((q: Row) => q.id === parts[3]);
        if (
          !question ||
          (isStructured(question)
            ? !validResponse(question as StructuredQuestion, v.response) ||
              v.choice !== undefined ||
              v.selectedChoices !== undefined
            : isMultipleChoice(question)
              ? !v.selectedChoices?.length ||
                new Set(v.selectedChoices).size !== v.selectedChoices.length ||
                v.selectedChoices.some(
                  (i: number) =>
                    !Number.isInteger(i) ||
                    i < 0 ||
                    i >= question.choices.length,
                )
              : !Number.isInteger(v.choice) ||
                v.choice < 0 ||
                v.choice >= question.choices.length)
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
        s.state = s.participants.some((p: Row) => p.pending_count > 0)
          ? "GRADING"
          : "COMPLETED";
      } else if (parts[2] === "stop-joining") {
        s.accepting = false;
      } else if (parts[2] === "allow-review") {
        if (s.state !== "COMPLETED") throw new Error("Chưa kết thúc bài.");
        s.review_released_at ||= new Date().toISOString();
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
          correct_count: submitted.filter((p: Row) =>
            matchesChoices(
              q,
              s.answersByStudent[p.student_id]?.[q.id]?.choice,
              s.answersByStudent[p.student_id]?.[q.id]?.selectedChoices,
            ),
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
      const summary = data.sessions.find((row: Row) => row.id === s.id);
      if (summary) {
        summary.state = s.state;
        summary.released_at = s.released_at;
      }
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
      } else if (parts[2] === "reassessment") {
        if (method === "PUT") {
          requireRole("TEACHER");
          const plan = teacherTestPlans().find((plan) =>
            plan.rooms.some(
              (r) => r.id === v.sessionId && r.state === "WAITING_ROOM",
            ),
          );
          if (
            p.status !== "REASSESSMENT" ||
            !plan ||
            p.items.some(
              (item: Row) =>
                !plan.variants[0].questions.some(
                  (q) => q.unitId === item.unit_id,
                ),
            )
          )
            throw Error("Chọn phòng chờ bao phủ kiến thức trong lộ trình.");
          p.reassessment_session_id = v.sessionId;
        } else {
          requireRole("STUDENT");
          if (
            p.status !== "IN_PROGRESS" ||
            p.items.some((item: Row) => !item.completed_at)
          )
            throw Error("Hoàn thành các bước ôn tập trước khi đánh giá lại.");
          p.status = "REASSESSMENT";
        }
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
      const previousMode =
        data.decks.find((d: Row) => d.id === v.id)?.scoringMode || "WEIGHTED";
      const scoringMode = v.scoringMode || previousMode;
      if (previousMode === "POINTS_10" && scoringMode !== "POINTS_10")
        throw Error("Đề thang 10 cần giữ cách phân bổ điểm đã chọn.");
      if (
        !["WEIGHTED", "POINTS_10"].includes(scoringMode) ||
        (scoringMode === "POINTS_10" && v.intendedUse !== "TEST")
      )
        throw Error("Cách phân bổ điểm không hợp lệ.");
      if (
        scoringMode === "POINTS_10" &&
        v.reviewed &&
        pointsTotal(v.questions || []) !== 10
      )
        throw Error("Phân bổ đủ 10 điểm trước khi duyệt đề.");
      if (
        scoringMode === "POINTS_10" &&
        !Number.isFinite(pointsTotal(v.questions || []))
      )
        throw Error("Điểm câu hỏi cần là số dương, tối đa 4 chữ số thập phân.");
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
          !validQuestionContent(q) ||
          ((v.intendedUse || "PRACTICE") === "PRACTICE" &&
            q.kind === "ESSAY") ||
          !data.units.some((u: Row) => u.id === q.unitId)
        )
          throw new Error(
            "Kiểm tra nội dung, các phương án khác nhau, đáp án đúng và kiến thức của từng câu.",
          );
      const saved = {
        ...copy(v),
        intendedUse: v.intendedUse || "PRACTICE",
        scoringMode,
        id: v.id || id(),
        owner: actor.id,
      };
      if (v.id) Object.assign(find(data.decks, v.id), saved);
      else data.decks.push(saved);
      return copy(saved);
    }
    if (path === "/deliveries") {
      if (method === "GET")
        return copy(
          actor.assignments[0].role === "STUDENT"
            ? data.deliveries
                .filter((d: Row) =>
                  actor.assignments.some(
                    (a) =>
                      a.role === "STUDENT" && d.classIds.includes(a.classId),
                  ),
                )
                .map((d: Row) => ({
                  ...d,
                  questions: d.questions.map((q: Row) => ({
                    ...publicTakingQuestion(q as StructuredQuestion),
                    unitId: q.unitId,
                  })),
                }))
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
      if (
        v.type !== "PRACTICE" ||
        (deck.intendedUse || "PRACTICE") !== "PRACTICE" ||
        new Set(v.classIds).size !== v.classIds.length
      )
        throw new Error("Chọn bài ôn và danh sách lớp không trùng.");
      const saved = v.classIds.map((classId: string) => ({
        id: id(),
        ...copy(v),
        classIds: [classId],
        title: deck.title,
        questions: copy(deck.questions),
        open: true,
      }));
      data.deliveries.push(...saved);
      return copy(saved[0]);
    }
    if (parts[0] === "deliveries" && parts[2] === "report") {
      requireRole("TEACHER");
      const mode = new URLSearchParams(query).get("mode") || "STUDY";
      if (!["STUDY", "SELF_TEST"].includes(mode))
        throw Error("Chế độ báo cáo không hợp lệ.");
      const delivery = find(data.deliveries, parts[1]);
      const students = data.students
        .filter((s: Row) =>
          data.enrollments.some(
            (e: Row) =>
              e.student_id === s.id &&
              delivery.classIds.includes(e.class_id) &&
              !e.ended_at,
          ),
        )
        .map((s: Row) => {
          const latest = data.quizAttempts
            .filter(
              (a: Row) =>
                a.deliveryId === delivery.id &&
                a.studentId === s.id &&
                (a.mode || "STUDY") === mode,
            )
            .reverse()
            .sort((a: Row, b: Row) =>
              b.submittedAt.localeCompare(a.submittedAt),
            )[0];
          return {
            studentId: s.id,
            studentName: s.name,
            ...(latest ? practiceCounts(latest) : {}),
            attemptId: latest?.id ?? null,
            score: latest?.score ?? null,
            total: latest?.total ?? null,
            submittedAt: latest?.submittedAt ?? null,
          };
        });
      const completed = students.filter((s: Row) => s.attemptId).length;
      return copy({
        deliveryId: delivery.id,
        title: delivery.title,
        students,
        assigned: students.length,
        completed,
        notStarted: students.length - completed,
      });
    }
    if (parts[0] === "deliveries" && parts[2] === "close") {
      requireRole("TEACHER");
      find(data.deliveries, parts[1]).open = false;
      return {};
    }
    if (path === "/generate-questions") {
      requireRole("TEACHER");
      const lesson = find(data.lessons, v.lessonId);
      const units = data.units.filter((u: Row) => u.lesson_id === lesson.id);
      const sources = data.knowledge.filter(
        (s: Row) =>
          s.status === "PUBLISHED" &&
          s.chunks?.some((c: Row) => c.lesson_id === lesson.id),
      );
      if (
        !Number.isInteger(v.count) ||
        v.count < 1 ||
        v.count > 10 ||
        !units.length ||
        !sources.length
      )
        throw Error("Chọn bài đã xuất bản và số câu từ 1 đến 10.");
      const alternatives = data.lessons
        .filter((l: Row) => l.id !== lesson.id)
        .slice(0, 3)
        .map((l: Row) => l.title);
      return Array.from({ length: v.count }, (_, i) => {
        const unit = units[i % units.length];
        return {
          id: id(),
          lessonId: lesson.id,
          unitId: unit.id,
          stem: `Câu gợi ý ${i + 1}: Nội dung “${unit.title}” thuộc bài học nào trong chương trình?`,
          choices: [lesson.title, ...alternatives],
          correct: 0,
          difficulty: "EASY",
          weight: 1,
          origin: "AI",
          sourceIds: sources.map((s: Row) => s.id),
          explanation: `Nội dung “${unit.title}” được liên kết với ${lesson.title} trong chương trình đã xuất bản.`,
        };
      });
    }
    if (path === "/question-explanations/draft") {
      requireRole("TEACHER");
      if (!validQuestionContent(v.question) || !v.question.unitId)
        throw Error("Hoàn tất nội dung và đáp án trước khi nhờ AI.");
      return {
        text: `Gợi ý mô phỏng: Đáp án đúng là ${correctChoices(v.question)
          .map((i: number) => v.question.choices[i])
          .join(
            "; ",
          )}. Thầy cô rà soát và bổ sung lí do phù hợp trước khi sử dụng. Bản preview không gọi AI thật.`,
        source: "AI_DRAFT",
        draft: true,
      };
    }
    if (parts[0] === "practice-runs" && parts[2] === "explanation") {
      requireRole("STUDENT");
      if (practiceBlocked())
        throw Error("Chưa thể xem lời giải trong lúc kiểm tra.");
      const run = find(data.practiceRuns || [], parts[1]);
      if (
        run.studentId !== actor.id ||
        !(
          run.state === "SUBMITTED" ||
          (run.state === "ACTIVE" && run.mode === "STUDY")
        )
      )
        throw Error("Không có quyền xem giải thích trong lượt này.");
      const delivery = find(data.deliveries, run.deliveryId),
        q = find(delivery.questions, v.questionId);
      const key = JSON.stringify([
        q.id,
        q.kind,
        q.stem,
        q.choices,
        correctChoices(q),
        q.statements,
        q.acceptedAnswers,
        q.left,
        q.correctMatches,
      ]);
      data.explanationCache ||= {};
      const cached = !!data.explanationCache[key];
      const reply = q.explanation?.trim()
        ? {
            text: q.explanation,
            source:
              q.explanationOrigin === "AI_ASSISTED"
                ? "TEACHER_REVIEWED_AI"
                : "TEACHER",
            cached: false,
          }
        : {
            text:
              data.explanationCache[key] ||
              `Giải thích mô phỏng: ${correctChoices(q)
                .map((i: number) => q.choices[i])
                .join(
                  "; ",
                )} là đáp án được giáo viên chọn cho câu này. Bản preview không gọi model thật.`,
            source: "AI",
            cached,
          };
      if (!q.explanation?.trim()) data.explanationCache[key] = reply.text;
      run.explanations ||= {};
      run.explanations[q.id] = copy(reply);
      return copy(reply);
    }
    if (path === "/practice-runs/current") {
      requireRole("STUDENT");
      return copy(
        data.practiceRuns?.find(
          (r: Row) => r.studentId === actor.id && r.state === "ACTIVE",
        ) || {},
      );
    }
    if (path === "/practice-runs") {
      requireRole("STUDENT");
      data.practiceRuns ||= [];
      const delivery = find(data.deliveries, v.deliveryId);
      if (
        !delivery.open ||
        !delivery.classIds.includes("preview-6a") ||
        !["STUDY", "SELF_TEST"].includes(v.mode)
      )
        throw Error("Chọn bài ôn và chế độ hợp lệ.");
      const previous = data.practiceRuns.find(
        (r: Row) => r.studentId === actor.id && r.requestId === v.requestId,
      );
      if (previous) {
        if (previous.deliveryId !== v.deliveryId || previous.mode !== v.mode)
          throw Error("Mã lượt làm đã được sử dụng.");
        return copy(previous);
      }
      if (
        practiceBlocked() ||
        data.practiceRuns.some(
          (r: Row) => r.studentId === actor.id && r.state === "ACTIVE",
        )
      )
        throw Error("Hoàn tất hoặc thoát lượt đang làm trước.");
      const run = {
        id: id(),
        studentId: actor.id,
        deliveryId: v.deliveryId,
        requestId: v.requestId,
        mode: v.mode,
        title: delivery.title,
        state: "ACTIVE",
      };
      data.practiceRuns.push(run);
      return copy(run);
    }
    if (parts[0] === "practice-runs" && parts[2] === "check") {
      requireRole("STUDENT");
      if (practiceBlocked())
        throw Error("Chưa thể xem phản hồi trong lúc kiểm tra.");
      const run = find(data.practiceRuns || [], parts[1]);
      if (
        run.studentId !== actor.id ||
        run.state !== "ACTIVE" ||
        run.mode !== "STUDY"
      )
        throw Error("Không có quyền xem phản hồi.");
      const delivery = find(data.deliveries, run.deliveryId);
      const q = find(delivery.questions, v.questionId);
      const outcome = responseOutcome(
        q as StructuredQuestion,
        v.choice,
        v.selections,
        v.response,
      );
      return {
        correct: outcome === "CORRECT",
        partial: outcome === "PARTIAL",
        answered: outcome !== "UNANSWERED",
      };
    }
    if (parts[0] === "practice-runs" && parts[2] === "abandon") {
      requireRole("STUDENT");
      const run = find(data.practiceRuns || [], parts[1]);
      if (run.studentId !== actor.id) throw Error("Không có quyền.");
      if (run.state === "SUBMITTED") throw Error("Lượt đã nộp.");
      run.state = "ABANDONED";
      return {};
    }
    if (path === "/quiz-attempts") {
      if (method === "GET") {
        const rows = copy(
          data.quizAttempts.filter(
            (a: Row) =>
              actor.assignments[0].role === "TEACHER" ||
              a.studentId === actor.id,
          ),
        );
        if (actor.assignments[0].role !== "TEACHER" && practiceBlocked())
          for (const row of rows) delete row.questions;
        return rows;
      }
      requireRole("STUDENT");
      if (practiceBlocked(v.runId || ""))
        throw Error(
          "Hoàn tất lượt kiểm tra đang làm trước khi xem lời giải ôn.",
        );
      const delivery = find(data.deliveries, v.deliveryId);
      const run = v.runId ? find(data.practiceRuns || [], v.runId) : undefined;
      if (
        run &&
        (run.studentId !== actor.id ||
          run.deliveryId !== delivery.id ||
          run.requestId !== v.requestId ||
          run.state === "ABANDONED")
      )
        throw Error("Lượt làm không hợp lệ.");
      if (
        !run &&
        data.practiceRuns?.some(
          (r: Row) => r.studentId === actor.id && r.state === "ACTIVE",
        )
      )
        throw Error("Nộp đúng lượt đang làm.");
      const mode = run?.mode || "STUDY";
      const previous =
        v.requestId &&
        data.quizAttempts.find(
          (a: Row) => a.studentId === actor.id && a.requestId === v.requestId,
        );
      if (previous) {
        if (
          previous.deliveryId !== delivery.id ||
          JSON.stringify(previous.answers) !==
            JSON.stringify(v.answers || {}) ||
          JSON.stringify(previous.selections) !==
            JSON.stringify(v.selections || {}) ||
          JSON.stringify(previous.responses || {}) !==
            JSON.stringify(v.responses || {})
        )
          throw Error("Mã lượt làm đã được sử dụng.");
        return copy(previous);
      }
      if (
        !delivery.open ||
        delivery.type !== "PRACTICE" ||
        !delivery.classIds.includes("preview-6a")
      )
        throw new Error("Bài ôn tập chưa mở cho lớp của em.");
      if (
        delivery.questions.some((q: Row) =>
          isStructured(q)
            ? v.answers?.[q.id] !== undefined ||
              v.selections?.[q.id] !== undefined ||
              (v.responses?.[q.id]
                ? !validResponse(q as StructuredQuestion, v.responses[q.id]) ||
                  (mode !== "SELF_TEST" &&
                    !responseComplete(
                      q as StructuredQuestion,
                      v.responses[q.id],
                    ))
                : mode !== "SELF_TEST")
            : mode === "SELF_TEST" &&
                v.answers?.[q.id] === undefined &&
                v.selections?.[q.id] === undefined
              ? false
              : isMultipleChoice(q)
                ? !v.selections?.[q.id]?.length ||
                  new Set(v.selections[q.id]).size !==
                    v.selections[q.id].length ||
                  v.selections[q.id].some(
                    (i: number) =>
                      !Number.isInteger(i) || i < 0 || i >= q.choices.length,
                  )
                : !Number.isInteger(v.answers?.[q.id]) ||
                  v.answers[q.id] < 0 ||
                  v.answers[q.id] >= q.choices.length,
        )
      )
        throw new Error("Em cần trả lời tất cả câu trước khi nộp.");
      const score = delivery.questions.filter(
        (q: Row) =>
          responseOutcome(
            q as StructuredQuestion,
            v.answers?.[q.id],
            v.selections?.[q.id],
            v.responses?.[q.id],
          ) === "CORRECT",
      ).length;
      const attempt = {
        id: id(),
        deliveryId: delivery.id,
        studentId: actor.id,
        studentName: actor.name,
        score,
        total: delivery.questions.length,
        mode,
        requestId: v.requestId,
        runId: run?.id,
        questions: copy(delivery.questions),
        answers: copy(v.answers || {}),
        selections: copy(v.selections || {}),
        responses: copy(v.responses || {}),
        partialCount: delivery.questions.filter(
          (q: Row) =>
            responseOutcome(
              q as StructuredQuestion,
              v.answers?.[q.id],
              v.selections?.[q.id],
              v.responses?.[q.id],
            ) === "PARTIAL",
        ).length,
        submittedAt: new Date().toISOString(),
      };
      Object.assign(attempt, practiceCounts(attempt));
      data.quizAttempts.push(attempt);
      if (run) {
        run.state = "SUBMITTED";
        run.attemptId = attempt.id;
      }
      return copy({ ...attempt, questions: delivery.questions });
    }
    if (path === "/budget/calls") return [];
    if (path === "/budget/resume") {
      requireRole("ADMIN");
      if (!v.pricesVerified)
        throw Error("Xác nhận cấu hình giá trước khi mở lại.");
      data.budget.paused = false;
      return {};
    }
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
    syncDemoSessions(data, actor);
    const result = await request(path, method, input);
    if (method !== "GET") {
      if (path === "/sessions/join")
        saveDemoSession(data, `/sessions/${result.id}`);
      else if (
        /^\/sessions\/[^/]+\/(answers|submit|start|close|stop-joining|allow-review|release)(\/|$)/.test(
          path,
        )
      )
        saveDemoSession(data, path);
      syncDemoSessions(data, actor);
    }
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
export const prototype = createPrototype({ demo: true });
export function enablePrototype() {
  setLocalTransport(prototype.request);
}
