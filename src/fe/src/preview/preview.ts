import type { Row, User } from "../shared/api/api";
// Isolated visual fixtures. No API writes, no official textbook content or real results.
export const previewUser: User = {
  id: "preview-student",
  schoolId: "preview",
  name: "Minh An",
  username: "minhan",
  assignments: [{ role: "STUDENT", subject: "TIN6", classId: "preview-6a" }],
};
export const previewLessons: Row[] = [
  {
    id: "p1",
    chapter: "Chủ đề 01 · Máy tính và cộng đồng",
    title: "Thông tin và dữ liệu",
    position: 1,
    completed: true,
    content_count: 1,
  },
  {
    id: "p2",
    chapter: "Chủ đề 01 · Máy tính và cộng đồng",
    title: "Xử lí thông tin",
    position: 2,
    completed: false,
    content_count: 1,
  },
  {
    id: "p3",
    chapter: "Chủ đề 01 · Máy tính và cộng đồng",
    title: "Thông tin trong máy tính",
    position: 3,
    completed: false,
    content_count: 1,
  },
  {
    id: "p4",
    chapter: "Chủ đề 02 · Mạng máy tính và Internet",
    title: "Mạng máy tính",
    position: 4,
    completed: false,
    content_count: 0,
  },
  {
    id: "p5",
    chapter: "Chủ đề 02 · Mạng máy tính và Internet",
    title: "Internet",
    position: 5,
    completed: false,
    content_count: 0,
  },
  ...[
    ["Chủ đề 3. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin", "Mạng thông tin toàn cầu"],
    ["Chủ đề 3. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin", "Tìm kiếm thông tin trên Internet"],
    ["Chủ đề 3. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin", "Thư điện tử"],
    ["Chủ đề 4. Đạo đức, pháp luật và văn hoá trong môi trường số", "An toàn thông tin trên Internet"],
    ["Chủ đề 5. Ứng dụng tin học", "Sơ đồ tư duy"],
    ["Chủ đề 5. Ứng dụng tin học", "Định dạng văn bản"],
    ["Chủ đề 5. Ứng dụng tin học", "Trình bày thông tin ở dạng bảng"],
    ["Chủ đề 5. Ứng dụng tin học", "Tìm kiếm và thay thế"],
    ["Chủ đề 5. Ứng dụng tin học", "Thực hành tổng hợp: Hoàn thiện sổ lưu niệm"],
    ["Chủ đề 6. Giải quyết vấn đề với sự trợ giúp của máy tính", "Thuật toán"],
    ["Chủ đề 6. Giải quyết vấn đề với sự trợ giúp của máy tính", "Các cấu trúc điều khiển"],
    ["Chủ đề 6. Giải quyết vấn đề với sự trợ giúp của máy tính", "Chương trình máy tính"],
  ].map(([chapter, title], index) => ({
    id: `p${index + 6}`,
    title: `Bài ${index + 6}. ${title}`,
    chapter,
    position: index + 6,
    completed: false,
    content_count: 0,
  })),
];
export const previewProfile: Row = {
  name: "Minh An",
  mastery: [
    {
      unit_id: "p1",
      title: "Thông tin và dữ liệu",
      mastery: 85,
      evidence_count: 5,
    },
    { unit_id: "p2", title: "Xử lí thông tin", mastery: 60, evidence_count: 5 },
    {
      unit_id: "p3",
      title: "Biểu diễn thông tin",
      mastery: 40,
      evidence_count: 5,
    },
  ],
  results: [
    {
      title: "Đánh giá chủ đề 1",
      score: 7,
      max_score: 10,
      submitted_at: "2026-10-14T02:00:00Z",
    },
  ],
  comments: [
    {
      body: "Em hãy tiếp tục luyện tập và ghi lại những điều còn thắc mắc nhé.",
      author: "Giáo viên minh họa",
      visibility: "STUDENT_AND_PARENT_VISIBLE",
    },
  ],
  paths: [
    {
      id: "preview-path",
      summary: "Cùng hiểu rõ hơn cách máy tính xử lí thông tin",
      status: "ASSIGNED",
      items: [
        {
          id: "i1",
          lesson_id: "p2",
          title: "Ôn lại bài Xử lí thông tin",
          reason: "Củng cố nội dung từ bài đánh giá minh họa",
          completed_at: null,
        },
        {
          id: "i2",
          lesson_id: "p3",
          title: "Luyện tập cùng giáo viên",
          reason: "Chuẩn bị cho lần đánh giá tiếp theo",
          completed_at: null,
        },
      ],
    },
  ],
};
export const previewOverview: Row = {
  subject: { code: "TIN6", name: "Tin học", grade: 6 },
  school: { id: "preview", name: "THCS EduPath · Minh họa" },
  lessons: previewLessons,
  profile: previewProfile,
  classes: [{ id: "preview-6a", name: "6A" }],
  units: [],
  children: [{ id: "preview-student", name: "Minh An" }],
  students: [{ id: "preview-student", name: "Minh An", class_name: "6A" }],
  assessments: [
    {
      id: "pa1",
      title: "Đánh giá chủ đề 1",
      status: "PUBLISHED",
      duration_seconds: 900,
    },
  ],
  sessions: [],
};

const previewSubjects = [
  ["TIN6", "Tin học 6"],
  ["TOAN6", "Toán 6"],
  ["VAN6", "Ngữ văn 6"],
  ["ANH6", "Tiếng Anh 6"],
  ["KHTN6", "Khoa học tự nhiên 6"],
  ["LSDL6", "Lịch sử và Địa lí 6"],
  ["GDCD6", "Giáo dục công dân 6"],
  ["CONGNGHE6", "Công nghệ 6"],
].map(([code, name]) => ({
  code,
  name: name.replace(/ 6$/, ""),
  published_count: code === "TIN6" ? 1 : 0,
  lesson_count: code === "TIN6" ? 5 : 0,
}));
const previewClasses = [6, 7, 8, 9].map((g) => ({
  id: g === 6 ? "preview-6a" : `preview-${g}a`,
  name: `${g}A`,
  grade: g,
  academic_year_id: "preview-year",
  year_name: "2026 – 2027",
  student_count: g === 6 ? 40 : 0,
}));
const previewUsers: Row[] = [
  ...Array.from({ length: 40 }, (_, i) => ({
    id: i === 0 ? "preview-student" : `preview-student-${i}`,
    name:
      i === 0
        ? "Minh An"
        : `Học sinh minh họa ${String(i + 1).padStart(2, "0")}`,
    username: `hocsinh${i + 1}`,
    roles: ["STUDENT"],
    active: true,
  })),
  {
    id: "preview-teacher",
    name: "Nguyễn Thị Lan",
    username: "giaovien.lan",
    roles: ["TEACHER"],
    active: true,
  },
  {
    id: "preview-head",
    name: "Trần Minh Khoa",
    username: "to.truong",
    roles: ["SUBJECT_HEAD", "TEACHER"],
    active: true,
  },
  {
    id: "preview-parent",
    name: "Phụ huynh Minh An",
    username: "phuhuynh.minhan",
    roles: ["PARENT"],
    active: true,
  },
  {
    id: "preview-admin",
    name: "Quản trị nhà trường",
    username: "admin",
    roles: ["ADMIN"],
    active: true,
  },
];
previewOverview.subjects = previewSubjects;
previewOverview.users = previewUsers;
previewOverview.management = {
  subjects: previewSubjects,
  classes: previewClasses,
  class_subjects: [
    { class_id: "preview-6a", school_id: "preview", subject: "TIN6" },
  ],
  years: [
    {
      id: "preview-year",
      name: "2026 – 2027",
      start_date: "2026-09-01",
      end_date: "2027-05-31",
    },
  ],
  assignments: previewUsers.map((u) => ({
    user_id: u.id,
    user_name: u.name,
    role: u.roles[0],
    class_id: "preview-6a",
    class_name: "6A",
    subject: "TIN6",
    subject_name: "Tin học 6",
  })),
  stats: {
    assessments: 1,
    live_sessions: 0,
    review_paths: 1,
    review_sources: 0,
  },
  audit: [
    {
      id: 4,
      action: "ASSIGNMENT_ADDED",
      entity_id: "preview-teacher",
      actor: "Quản trị nhà trường",
      created_at: "2026-10-14T03:30:00Z",
    },
    {
      id: 3,
      action: "SCHOOL_SUBJECTS_SAVED",
      entity_id: "TIN6",
      actor: "Quản trị nhà trường",
      created_at: "2026-10-14T03:20:00Z",
    },
    {
      id: 2,
      action: "USER_CREATED",
      entity_id: "preview-student",
      actor: "Quản trị nhà trường",
      created_at: "2026-10-14T02:30:00Z",
    },
  ],
};
previewOverview.budget = {
  ceiling: 2500000,
  spent: 0,
  reserved: 0,
  paused: false,
};
previewOverview.students = previewUsers
  .filter((u) => u.roles.includes("STUDENT"))
  .map((u) => ({
    id: u.id,
    name: u.name,
    class_name: "6A",
    class_ids: ["preview-6a"],
  }));
previewOverview.knowledge = [
  {
    id: "preview-book",
    subject: "TIN6",
    grade: 6,
    title: "Tin học 6 · Nguồn minh họa",
    version_label: "Bản mẫu UI",
    book_series: "Kết nối tri thức với cuộc sống",
    status: "PUBLISHED",
    chunk_count: 1,
    chunks: [
      {
        id: "preview-chunk",
        page: 1,
        position: 0,
        lesson_id: "p1",
        content:
          "Đây là đoạn minh họa cách trình bày nguồn và liên kết bài học. Nội dung SGK chính thức sẽ xuất hiện sau khi nhà trường tải lên và phê duyệt.",
      },
    ],
  },
];
previewOverview.management.parent_links = [
  {
    parent_id: "preview-parent",
    student_id: "preview-student",
    parent_name: "Phụ huynh Minh An",
    student_name: "Minh An",
  },
];
previewOverview.management.sources = previewOverview.knowledge.map(
  (s: Row) => ({
    ...s,
    subject: "TIN6",
    error: "",
    created_at: "2026-10-14T01:00:00Z",
  }),
);
previewOverview.sessions = [
  {
    id: "preview-session",
    title: "Đánh giá chủ đề 1 · Minh họa",
    join_code: "123456",
    state: "COMPLETED",
  },
];
previewOverview.sessionDetails = {
  "preview-session": {
    ...previewOverview.sessions[0],
    released_at: "2026-10-14T02:30:00Z",
    participants: previewOverview.students.map((s: Row, i: number) => ({
      student_id: s.id,
      name: s.name,
      submitted_at: "2026-10-14T02:00:00Z",
      event_count: i === 0 ? 1 : 0,
    })),
  },
};
previewOverview.analytics = {
  "preview-session": {
    knowledge: [
      { id: "p1", title: "Thông tin và dữ liệu", mastery: 80 },
      { id: "p2", title: "Xử lí thông tin", mastery: 60 },
    ],
    questions: [
      {
        id: "pq1",
        position: 0,
        stem: "Thiết bị nào thường dùng để nhập văn bản?",
        unit_title: "Thông tin và dữ liệu",
        submissions: 40,
        correct_count: 32,
        correct_percentage: 80,
      },
      {
        id: "pq2",
        position: 1,
        stem: "Chọn mô tả phù hợp về xử lí thông tin.",
        unit_title: "Xử lí thông tin",
        submissions: 40,
        correct_count: 24,
        correct_percentage: 60,
      },
    ],
    events: [
      {
        id: "preview-event",
        name: "Minh An",
        type: "TAB_BLUR",
        received_at: "2026-10-14T01:55:00Z",
      },
    ],
  },
};
