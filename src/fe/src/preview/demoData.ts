import seed from "./demoSeed.json";
import type { Row } from "../shared/api/api";
import { setupState } from "../features/school/setup/setupModel";
import {
  createTestPlan,
  updateTestRoom,
} from "../features/assessments/testModel";

// Only names and published curriculum material come from the approved local snapshot.
// Identities, enrollment, academic evidence and relationships below are fictional.
export function seedDemo(data: Row, question: (n: number) => Row) {
  const clone = <T>(value: T): T => structuredClone(value);
  data.lessons = clone(seed.lessons);
  data.knowledge = clone(seed.sources);
  data.units = clone(seed.units);
  const byteUnit =
    data.units.find((u: Row) => u.title.startsWith("Byte và"))?.id || "p3";
  data.bank.forEach((q: Row) => {
    if (q.stem === "Một byte gồm bao nhiêu bit?") q.unitId = byteUnit;
  });
  data.knowledgeWorkspace = {
    chapters: [],
    sections: clone(seed.sections),
    links: clone(seed.links),
    grants: [],
    editors: data.lessons.map((l: Row) => ({
      lesson_id: l.id,
      user_id: "preview-teacher",
      name: "Nguyễn Thị Lan",
    })),
  };
  const classes = ["6A4", "6A7"].map((name, i) => ({
    id: i ? "preview-6a2" : "preview-6a",
    name,
    grade: 6,
    academic_year_id: "preview-year",
    year_name: "2026 – 2027",
    student_count: seed.names.filter((_, n) => n % 2 === i).length,
    status: "READY",
    setup_status: "READY",
    homeroom_teacher_id: i ? "" : "preview-teacher",
  }));
  const students = seed.names.map((name, i) => ({
    id: i ? `preview-student-${i}` : "preview-student",
    name,
    username: `demo.hs${i + 1}`,
    student_code: `DEMO${String(i + 1).padStart(3, "0")}`,
    active: true,
    roles: ["STUDENT"],
    cohort_name: "Khóa 2026",
    class_ids: [classes[i % 2].id],
    class_name: classes[i % 2].name,
    year_name: "2026 – 2027",
  }));
  data.users = [
    ...students,
    ...data.users.filter((u: Row) => !u.roles.includes("STUDENT")),
  ];
  const teacher = data.users.find((u: Row) => u.id === "preview-teacher");
  teacher.name = seed.teacherName;
  teacher.roles = ["TEACHER", "SUBJECT_HEAD"];
  data.students = students;
  data.classes = classes;
  data.management.classes = classes;
  data.management.years[0].status = "ACTIVE";
  data.management.years[0].active = true;
  data.management.class_subjects = classes.map((c) => ({
    class_id: c.id,
    subject: "TIN6",
  }));
  data.management.assignments = [
    ...classes.map((c) => ({
      user_id: "preview-teacher",
      user_name: "Nguyễn Thị Lan",
      role: "TEACHER",
      subject: "TIN6",
      grade: 6,
      class_id: c.id,
      class_name: c.name,
    })),
    {
      user_id: "preview-head",
      user_name: "Trần Minh Khoa",
      role: "SUBJECT_HEAD",
      subject: "TIN6",
      grade: 6,
      class_id: "",
      class_name: "",
    },
    {
      user_id: "preview-teacher",
      user_name: seed.teacherName,
      role: "SUBJECT_HEAD",
      subject: "TIN6",
      grade: 6,
      class_id: "",
      class_name: "",
    },
  ];
  data.management.assignments.forEach((a: Row) => {
    if (a.user_id === teacher.id) a.user_name = teacher.name;
  });
  data.knowledgeWorkspace.editors.forEach((e: Row) => {
    e.name = teacher.name;
  });
  data.enrollments = students.map((s) => ({
    student_id: s.id,
    class_id: s.class_ids[0],
    class_name: s.class_name,
    grade: 6,
    year_id: "preview-year",
    year_name: s.year_name,
    started_at: "2026-09-01",
    ended_at: null,
  }));
  data.management.parent_links = [
    {
      parent_id: "preview-parent",
      student_id: students[0].id,
      parent_name: "Phụ huynh",
      student_name: students[0].name,
    },
  ];
  data.users.find((u: Row) => u.id === "preview-parent").name =
    `Phụ huynh ${students[0].name}`;
  data.subjects.forEach((s: Row) => {
    s.lesson_count = s.code === "TIN6" ? 17 : 0;
    s.published_count = s.code === "TIN6" ? seed.sources.length : 0;
  });
  data.subject.name = "Tin học";
  data.profile.name = students[0].name;
  data.profile.comments = [
    {
      id: "demo-comment",
      student_id: students[0].id,
      author: seed.teacherName,
      body: "Em đã tiến bộ khi phân biệt thông tin và dữ liệu. Hãy luyện thêm cách biểu diễn thông tin trong máy tính.",
      visibility: "STUDENT_AND_PARENT_VISIBLE",
      created_at: "2026-10-20T02:00:00Z",
    },
  ];
  data.profile.paths = [
    {
      id: "demo-path",
      student_id: students[0].id,
      summary: "Củng cố cách biểu diễn thông tin trong máy tính",
      status: "ASSIGNED",
      items: [
        {
          id: "demo-path-read",
          title: "Đọc lại Bài 3 và các ví dụ về dãy bit",
          lesson_id: "p3",
          unit_id: byteUnit,
          reason: "Ôn lại phần còn nhầm trong bài đánh giá.",
        },
        {
          id: "demo-path-practice",
          title: "Luyện tập và giải thích cách mã hóa thông tin",
          lesson_id: "p3",
          unit_id: byteUnit,
          reason: "Chuẩn bị cho lần đánh giá lại.",
        },
      ],
    },
  ];
  data.grades = students.flatMap((s, i) =>
    ["REGULAR", "MIDTERM"].map((category, n) => ({
      id: `demo-grade-${i}-${n}`,
      student_id: s.id,
      student_name: s.name,
      student_code: s.student_code,
      teacher_id: "preview-teacher",
      subject: "TIN6",
      subject_name: "Tin học",
      grade: 6,
      academic_year_id: "preview-year",
      year_name: s.year_name,
      class_id: s.class_ids[0],
      class_name: s.class_name,
      semester: 1,
      category,
      title: n ? "Đánh giá giữa học kỳ I" : "Đánh giá chủ đề 1",
      score: i ? 5 + ((i * 3 + n) % 11) / 2 : 7,
      max_score: 10,
      revision: 1,
      published_at: "2026-10-20T02:00:00Z",
    })),
  );
  const questions = [3, 4, 5, 6].map((n, i) => ({
    ...clone(data.bank.find((q: Row) => q.id === question(n).id)),
    id: `demo-test-q${i}`,
    weight: 2.5,
  }));
  const deck = {
    id: "demo-test-deck",
    owner: "preview-teacher",
    subject: "TIN6",
    grade: 6,
    title: "Đánh giá chủ đề 1",
    reviewed: true,
    intendedUse: "TEST",
    questions,
  };
  data.decks = [data.decks[0], deck];
  const config = {
    title: deck.title,
    mode: "COMMON" as const,
    duration: 15,
    questionCount: questions.length,
    allocation: "BALANCED" as const,
    shuffleQuestions: false,
    shuffleChoices: false,
    autoCollectAfter: 0,
  };
  const roster = students.map((s) => ({ ...s, class_id: s.class_ids[0] }));
  let completed = createTestPlan(
    config,
    [{ code: "101", questions }],
    classes,
    roster,
    {
      id: "demo-completed",
      owner: "preview-teacher",
      subject: "TIN6",
      grade: 6,
      synthetic: false,
    },
  );
  for (const room of completed.rooms) {
    completed = updateTestRoom(completed, room.id, "OPEN");
    completed = updateTestRoom(completed, room.id, "JOIN_ALL");
    completed = updateTestRoom(completed, room.id, "START");
    completed = updateTestRoom(completed, room.id, "PROGRESS");
    completed.rooms
      .find((r) => r.id === room.id)!
      .participants.forEach((p, i) => {
        p.questions.forEach((q, n) => {
          p.answers[q.id] =
            n < 3 - (i % 3) ? q.correct : (q.correct + 1) % q.choices.length;
        });
      });
    completed = updateTestRoom(completed, room.id, "CLOSE");
    completed = updateTestRoom(completed, room.id, "RELEASE");
    completed = updateTestRoom(completed, room.id, "ALLOW_REVIEW");
  }
  let waiting = createTestPlan(
    { ...config, title: "Luyện tập kiểm tra · Tin học 6" },
    [{ code: "101", questions }],
    [classes[0]],
    roster,
    {
      id: "demo-waiting",
      owner: "preview-teacher",
      subject: "TIN6",
      grade: 6,
      synthetic: false,
    },
  );
  waiting = updateTestRoom(waiting, waiting.rooms[0].id, "OPEN");
  waiting.rooms[0].joinCode = "123456";
  data.testPlans = [completed, waiting];
  for (const room of completed.rooms)
    for (const p of room.participants) {
      data.grades.find(
        (g: Row) => g.student_id === p.id && g.category === "REGULAR",
      ).score = p.score;
    }
  data.profile.results = [];
  data.sessions = [];
  data.sessionDetails = {};
  data.quizAttempts = [
    {
      id: "demo-practice-attempt",
      deliveryId: "delivery-1",
      studentId: students[0].id,
      studentName: students[0].name,
      mode: "STUDY",
      questions: clone(data.deliveries[0].questions),
      answers: Object.fromEntries(
        data.deliveries[0].questions.map((q: Row) => [q.id, q.correct]),
      ),
      score: data.deliveries[0].questions.length,
      total: data.deliveries[0].questions.length,
      correctCount: data.deliveries[0].questions.length,
      incorrectCount: 0,
      unansweredCount: 0,
      partialCount: 0,
      submittedAt: "2026-10-20T02:00:00Z",
    },
  ];
  data.demo = true;
  const setup = setupState(data);
  setup.grades = [6, 7, 8, 9].map((grade) => ({
    id: String(grade),
    name: `Khối ${grade}`,
  }));
  setup.curriculum = Object.fromEntries(
    setup.grades.map((g: Row) => [g.id, data.subjects.map((s: Row) => s.code)]),
  );
}
