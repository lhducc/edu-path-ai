import type { Row } from "../../shared/api/api";
import {
  correctChoices,
  isMultipleChoice,
} from "../../shared/quiz/choiceAnswers";
import { validQuestionContent } from "../../shared/quiz/QuestionEditor";
import {
  answeredQuestions,
  responsePoints,
  responseOutcome,
  type QuestionResponse,
  type StructuredQuestion,
} from "../../shared/quiz/questionResponses";

export type TestMode = "COMMON" | "RANDOM" | "MANUAL";
export type Variant = { code: string; questions: Row[] };
export type Allocation = { unitId: string; difficulty: string; count: number };
export type TestConfig = {
  title: string;
  mode: TestMode;
  duration: number;
  questionCount: number;
  allocation: "BALANCED" | "MANUAL";
  shuffleQuestions: boolean;
  shuffleChoices: boolean;
  autoCollectAfter?: number;
};
export type TestEvent = { type: string; at: number };
export type Participant = {
  id: string;
  name: string;
  code: string;
  avatar?: string;
  joined: boolean;
  submitted: boolean;
  variant: string;
  questions: Row[];
  answers: Record<string, number>;
  selections?: Record<string, number[]>;
  responses?: Record<string, QuestionResponse>;
  score?: number | null;
  maxScore?: number;
  pendingCount?: number;
  autoScore?: number;
  autoMaxScore?: number;
  essayGrades?: Record<
    string,
    { score: number; comment: string; revision: number }
  >;
  connection: "ONLINE" | "OFFLINE";
  away: boolean;
  fullscreenExit: boolean;
  events: TestEvent[];
};
export type TestRoom = {
  round?: number;
  config?: Partial<TestConfig>;
  variants?: Variant[];
  id: string;
  classId: string;
  name: string;
  joinCode: string;
  state:
    | "CREATED"
    | "WAITING_ROOM"
    | "IN_PROGRESS"
    | "GRADING"
    | "COMPLETED"
    | "CANCELLED";
  participants: Participant[];
  startedAt?: number;
  endAt?: number;
  released: boolean;
  reviewAllowed?: boolean;
  autoCollectAfter?: number;
  lateRequests?: {
    student_id: string;
    name: string;
    username: string;
    requested_at: string;
  }[];
};
export type TestPlan = TestConfig & {
  sourceIds?: string[];
  id: string;
  owner: string;
  subject: string;
  grade: number;
  createdAt: number;
  variants: Variant[];
  rooms: TestRoom[];
  synthetic: boolean;
};
export const modeNames: Record<TestMode, string> = {
  COMMON: "Một đề chung",
  RANDOM: "Sinh mã từ bộ nguồn",
  MANUAL: "Soạn từng mã đề",
};
export const roomNames: Record<TestRoom["state"], string> = {
  CREATED: "Chưa mở phòng",
  WAITING_ROOM: "Phòng chờ",
  IN_PROGRESS: "Đang kiểm tra",
  GRADING: "Đang chấm",
  COMPLETED: "Đã kết thúc",
  CANCELLED: "Đã hủy",
};
export function sessionTitle(plan: TestPlan, room: TestRoom) {
  return room.config?.title && room.config.title !== plan.title
    ? room.config.title
    : `${plan.title} - ${room.name}`;
}
export function validCollectionLimit(value: number) {
  return Number.isInteger(value) && value >= 0 && value <= 2147483647;
}
export const eventNames: Record<string, string> = {
  TAB_BLUR: "Rời màn hình làm bài",
  FOCUS_RETURN: "Quay lại màn hình làm bài",
  FULLSCREEN_EXIT: "Thoát toàn màn hình",
  FULLSCREEN_RETURN: "Vào lại toàn màn hình",
  DISCONNECTED: "Mất kết nối",
  RECONNECTED: "Kết nối lại",
};

function shuffled<T>(items: T[], random = Math.random) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
export function settlePreviewGrades(room: TestRoom) {
  for (const p of room.participants.filter((p) => p.submitted)) {
    const essays = p.questions.filter((q) => q.kind === "ESSAY"),
      auto = p.questions.filter((q) => q.kind !== "ESSAY");
    p.autoScore =
      Math.round(
        auto.reduce(
          (n, q) =>
            n +
            responsePoints(
              q as StructuredQuestion,
              p.answers[q.id],
              p.selections?.[q.id],
              p.responses?.[q.id],
            ),
          0,
        ) * 10000,
      ) / 10000;
    p.autoMaxScore = auto.reduce((n, q) => n + (q.weight || 1), 0);
    p.maxScore = p.questions.reduce((n, q) => n + (q.weight || 1), 0);
    p.pendingCount = essays.filter((q) => !p.essayGrades?.[q.id]).length;
    p.score = p.pendingCount
      ? null
      : Math.round(
          (p.autoScore +
            essays.reduce(
              (n, q) => n + (p.essayGrades?.[q.id]?.score || 0),
              0,
            )) *
            10000,
        ) / 10000;
  }
  if (
    room.state === "COMPLETED" &&
    room.participants.some((p) => p.submitted && p.pendingCount)
  )
    room.state = "GRADING";
  if (
    room.state === "GRADING" &&
    !room.participants.some((p) => p.submitted && p.pendingCount)
  )
    room.state = "COMPLETED";
}
const signature = (questions: Row[]) => {
  const counts: Record<string, number> = {};
  questions.forEach((q) => {
    const k = `${q.unitId}|${q.difficulty}`;
    counts[k] = (counts[k] || 0) + 1;
  });
  return JSON.stringify(Object.entries(counts).sort());
};
function validateQuestions(questions: Row[]) {
  if (
    !questions.length ||
    new Set(questions.map((q) => q.id)).size !== questions.length ||
    new Set(questions.map((q) => q.stem?.trim().toLocaleLowerCase("vi")))
      .size !== questions.length
  )
    throw new Error("Một mã đề cần có câu hỏi và không được lặp câu.");
  if (
    questions.some(
      (q) =>
        !q.id ||
        !q.stem?.trim() ||
        !q.unitId ||
        !q.difficulty ||
        !Array.isArray(q.choices) ||
        !validQuestionContent(q) ||
        !Number.isFinite(q.weight ?? 1) ||
        (q.weight ?? 1) <= 0,
    )
  )
    throw new Error(
      "Cần kiểm tra nội dung, đáp án, trọng số và liên kết kiến thức của câu hỏi.",
    );
}
export function validateVariants(
  variants: Variant[],
  count: number,
  mode: TestMode,
) {
  if (!Number.isInteger(count) || count < 1 || count > 100)
    throw new Error("Số câu mỗi đề cần từ 1 đến 100.");
  if (
    !variants.length ||
    variants.length > 8 ||
    (mode === "COMMON" ? variants.length !== 1 : variants.length < 2)
  )
    throw new Error("Đề chung cần một mã; khác đề cần từ 2 đến 8 mã.");
  if (
    variants.some((v) => !/^[A-Za-z0-9-]{1,12}$/.test(v.code)) ||
    new Set(variants.map((v) => v.code.toUpperCase())).size !== variants.length
  )
    throw new Error(
      "Mã đề cần khác nhau, tối đa 12 ký tự chữ, số hoặc dấu gạch nối.",
    );
  variants.forEach((v) => validateQuestions(v.questions));
  const weight = (v: Variant) =>
    v.questions.reduce((n, q) => n + (q.weight ?? 1), 0);
  if (
    variants.some(
      (v) =>
        v.questions.length !== count ||
        Math.abs(weight(v) - weight(variants[0])) > 0.00001 ||
        signature(v.questions) !== signature(variants[0].questions),
    )
  )
    throw new Error(
      "Các mã phải cùng số câu, tổng trọng số và phân bổ kiến thức/mức độ.",
    );
}
export function generateVariants(
  pool: Row[],
  allocation: Allocation[],
  amount: number,
  random = Math.random,
): Variant[] {
  if (!Number.isInteger(amount) || amount < 2 || amount > 8)
    throw new Error("Chọn từ 2 đến 8 mã đề.");
  validateQuestions(pool);
  if (
    !allocation.length ||
    allocation.some((a) => !Number.isInteger(a.count) || a.count < 0) ||
    new Set(allocation.map((a) => `${a.unitId}|${a.difficulty}`)).size !==
      allocation.length
  )
    throw new Error("Phân bổ cần số nguyên không âm, không trùng nhóm.");
  const groups = allocation
    .filter((a) => a.count > 0)
    .map((a) => {
      const questions = pool.filter(
        (q) => q.unitId === a.unitId && q.difficulty === a.difficulty,
      );
      if (questions.length < a.count)
        throw new Error(
          `Nhóm ${a.unitId} / ${a.difficulty} chỉ có ${questions.length} câu, cần ${a.count}.`,
        );
      return { ...a, questions };
    });
  if (!groups.length) throw new Error("Chọn ít nhất một câu trong phân bổ.");
  const variants: Variant[] = [];
  const used = new Set<string>();
  for (let trial = 0; variants.length < amount && trial < 300; trial++) {
    const questions = groups.flatMap((g) =>
      shuffled(g.questions, random).slice(0, g.count),
    );
    const key = questions
      .map((q) => q.id)
      .sort()
      .join("|");
    if (!used.has(key)) {
      used.add(key);
      variants.push({
        code: String(101 + variants.length),
        questions: structuredClone(questions),
      });
    }
  }
  if (variants.length < amount)
    throw new Error(
      "Bộ nguồn chưa tạo được đủ mã khác nội dung. Giảm số mã/số câu hoặc bổ sung nguồn.",
    );
  validateVariants(
    variants,
    groups.reduce((n, g) => n + g.count, 0),
    "RANDOM",
  );
  return variants;
}

export function createTestPlan(
  config: TestConfig,
  variants: Variant[],
  classes: Row[],
  roster: Row[],
  meta: {
    id: string;
    owner: string;
    subject: string;
    grade: number;
    synthetic?: boolean;
  },
): TestPlan {
  if (
    !Object.hasOwn(modeNames, config.mode) ||
    !["BALANCED", "MANUAL"].includes(config.allocation)
  )
    throw new Error("Chọn cách chuẩn bị và phân mã đề hợp lệ.");
  if (
    !config.title?.trim() ||
    config.title.length > 200 ||
    !Number.isInteger(config.duration) ||
    config.duration < 1 ||
    config.duration > 180
  )
    throw new Error("Cần tên bài kiểm tra và thời lượng từ 1 đến 180 phút.");
  validateVariants(variants, config.questionCount, config.mode);
  if (!validCollectionLimit(config.autoCollectAfter ?? 0))
    throw new Error("Chọn không tự thu, hoặc tự thu sau 3/5 lần rời màn hình.");
  if (
    !classes.length ||
    new Set(classes.map((c) => c.id)).size !== classes.length
  )
    throw new Error("Chọn ít nhất một lớp, không chọn lặp.");
  return structuredClone({
    ...config,
    ...meta,
    synthetic: !!meta.synthetic,
    title: config.title.trim(),
    createdAt: Date.now(),
    variants,
    rooms: classes.map((c, i) => ({
      id: `${meta.id}-${i}`,
      classId: c.id,
      name: c.name,
      joinCode: String(Math.floor(100000 + Math.random() * 900000)),
      state: "CREATED",
      released: false,
      autoCollectAfter: config.autoCollectAfter || 0,
      participants: roster
        .filter((s) => s.class_id === c.id)
        .map((s) => ({
          id: s.id,
          name: s.name,
          code: s.student_code || s.id,
          avatar: s.avatar_url,
          joined: false,
          submitted: false,
          variant: "",
          questions: [],
          answers: {},
          connection: "ONLINE",
          away: false,
          fullscreenExit: false,
          events: [],
        })),
    })),
  });
}

// FE-only simulator. Server transitions, durable timing and audit are tracked in docs/29.
export function updateTestRoom(
  plan: TestPlan,
  roomId: string,
  action: string,
  studentId = "",
  value = "",
  now = Date.now(),
  studentIds: string[] = [],
): TestPlan {
  const next = structuredClone(plan);
  const room = next.rooms.find((r) => r.id === roomId);
  if (!room) throw new Error("Không tìm thấy phiên lớp.");
  const settings = {
    ...next,
    ...room.config,
    variants: room.variants || next.variants,
  };
  const student = room.participants.find((p) => p.id === studentId);
  const requireState = (...states: TestRoom["state"][]) => {
    if (!states.includes(room.state))
      throw new Error("Thao tác không phù hợp với trạng thái phiên.");
  };
  if (action === "SET_COLLECTION_RULE") {
    requireState("CREATED", "WAITING_ROOM");
    const limit = Number(value);
    if (!value.trim() || !validCollectionLimit(limit))
      throw new Error("Nhập số lần rời màn hình hợp lệ.");
    room.autoCollectAfter = limit;
    room.config = { ...room.config, autoCollectAfter: limit };
  } else if (action === "RESET_DEMO") {
    if (!plan.synthetic)
      throw new Error("Chỉ đặt lại phiên có danh sách tổng hợp.");
    room.state = "CREATED";
    room.released = false;
    delete room.startedAt;
    delete room.endAt;
    room.participants.forEach((p) => {
      p.joined = false;
      p.submitted = false;
      p.variant = "";
      p.questions = [];
      p.answers = {};
      p.selections = {};
      p.responses = {};
      delete p.score;
      delete p.maxScore;
      delete p.autoScore;
      delete p.autoMaxScore;
      delete p.pendingCount;
      delete p.essayGrades;
      p.events = [];
      p.away = false;
      p.fullscreenExit = false;
      p.connection = "ONLINE";
    });
  } else if (action === "OPEN") {
    requireState("CREATED");
    room.state = "WAITING_ROOM";
  } else if (action === "CANCEL") {
    requireState("CREATED", "WAITING_ROOM");
    room.state = "CANCELLED";
  } else if (action === "JOIN" || action === "JOIN_ALL") {
    requireState("WAITING_ROOM");
    if (action === "JOIN" && !student) throw new Error("Chọn học sinh.");
    room.participants
      .filter((p) => action === "JOIN_ALL" || p.id === studentId)
      .forEach((p) => {
        p.joined = true;
      });
  } else if (action === "ASSIGN" || action === "ASSIGN_MANY") {
    requireState("WAITING_ROOM");
    const ids = action === "ASSIGN" ? [studentId] : [...new Set(studentIds)];
    if (
      !ids.length ||
      ids.some((id) => !room.participants.some((p) => p.id === id)) ||
      !settings.variants.some((v) => v.code === value) ||
      settings.allocation !== "MANUAL"
    )
      throw new Error("Chọn học sinh và mã đề hợp lệ.");
    room.participants
      .filter((p) => ids.includes(p.id))
      .forEach((p) => {
        p.variant = value;
      });
  } else if (action === "START") {
    requireState("WAITING_ROOM");
    const joined = room.participants.filter((p) => p.joined);
    if (!joined.length) throw new Error("Chưa có học sinh vào phòng.");
    if (settings.allocation === "MANUAL" && joined.some((p) => !p.variant))
      throw new Error("Gán mã cho tất cả học sinh đã vào phòng.");
    const codes = shuffled(
      joined.map(
        (_, i) => settings.variants[i % settings.variants.length].code,
      ),
    );
    joined.forEach((p, i) => {
      if (settings.allocation === "BALANCED") p.variant = codes[i];
      const variant = settings.variants.find((v) => v.code === p.variant)!;
      p.questions = structuredClone(variant.questions);
      if (settings.shuffleQuestions) {
        if (p.questions.some((q) => q.groupId))
          throw new Error("Không đảo thứ tự câu có ngữ liệu nhóm.");
        p.questions = shuffled(p.questions);
      }
      if (settings.shuffleChoices)
        p.questions = p.questions.map((q) => {
          if (
            (q.kind && !["CHOICE", "MATCHING"].includes(q.kind)) ||
            !q.shuffleSafe ||
            q.groupId ||
            [q.stem, q.explanation || "", ...q.choices].some((text) =>
              /(đáp án|phương án|cả|câu)\s+[A-Z](\b|\s)|(^|\s)[A-Z]\s+(và|hoặc)\s+[A-Z]($|\s|[.,;:!?])|tất cả.*trên|các.*trên.*đúng/i.test(
                text,
              ),
            )
          )
            return q;
          const choices = shuffled<{ text: string; index: number }>(
            q.choices.map((text: string, index: number) => ({ text, index })),
          );
          const keys = choices.flatMap((c, i) =>
            correctChoices(q).includes(c.index) ? [i] : [],
          );
          return {
            ...q,
            choices: choices.map((c) => c.text),
            correct: q.kind === "MATCHING" ? 0 : keys[0],
            ...(q.kind === "MATCHING"
              ? {
                  correctMatches: Object.fromEntries(
                    Object.entries(q.correctMatches || {}).map(
                      ([id, index]) => [
                        id,
                        choices.findIndex((c) => c.index === index),
                      ],
                    ),
                  ),
                }
              : {}),
            ...(isMultipleChoice(q) ? { correctAnswers: keys } : {}),
          };
        });
    });
    room.state = "IN_PROGRESS";
    room.startedAt = now;
    room.endAt = now + settings.duration * 60000;
  } else if (action === "COLLECT") {
    requireState("IN_PROGRESS");
    if (!room.endAt || now >= room.endAt)
      throw new Error("Đã hết giờ; kết thúc phiên để thu bài.");
    if (
      !studentIds.length ||
      studentIds.length > 200 ||
      new Set(studentIds).size !== studentIds.length ||
      studentIds.some(
        (id) => !room.participants.some((p) => p.id === id && p.joined),
      )
    )
      throw new Error("Chỉ thu bài học sinh đã vào phiên này.");
    room.participants
      .filter((p) => studentIds.includes(p.id))
      .forEach((p) => {
        p.submitted = true;
        p.away = false;
        p.fullscreenExit = false;
      });
  } else if (action === "CLOSE") {
    requireState("IN_PROGRESS");
    room.state = "COMPLETED";
    room.participants
      .filter((p) => p.joined)
      .forEach((p) => {
        p.submitted = true;
        p.away = false;
        p.fullscreenExit = false;
      });
  } else if (action === "RELEASE") {
    requireState("COMPLETED");
    room.released = true;
  } else if (action === "ALLOW_REVIEW") {
    requireState("COMPLETED");
    room.reviewAllowed = true;
  } else {
    requireState("IN_PROGRESS");
    if (!room.endAt || now >= room.endAt)
      throw new Error("Đã hết giờ; kết thúc phiên để thu bài.");
    if (action === "PROGRESS") {
      room.participants
        .filter(
          (p) =>
            p.joined && !p.submitted && p.connection === "ONLINE" && !p.away,
        )
        .forEach((p, i) => {
          const target = Math.min(
            p.questions.length,
            participantAnswered(p) + 1 + (i % 3),
          );
          p.questions.slice(0, target).forEach((q, j) => {
            if (q.kind && q.kind !== "CHOICE") {
              p.responses ||= {};
              p.responses[q.id] ||=
                q.kind === "TRUE_FALSE"
                  ? {
                      statements: Object.fromEntries(
                        q.statements.map((s: Row) => [s.id, s.correct]),
                      ),
                    }
                  : q.kind === "MATCHING"
                    ? { matches: { ...q.correctMatches } }
                    : { text: q.acceptedAnswers?.[0] || "" };
              return;
            }
            if (isMultipleChoice(q)) {
              p.selections ||= {};
              p.selections[q.id] ||= correctChoices(q);
              return;
            }
            p.answers[q.id] ??=
              (j + i) % 4 === 0
                ? (q.correct + 1) % q.choices.length
                : q.correct;
          });
        });
    } else {
      if (!student || !student.joined || student.submitted)
        throw new Error("Chọn học sinh đang làm bài.");
      if (action === "SUBMIT") {
        if (student.connection === "OFFLINE")
          throw new Error("Học sinh đang mất kết nối.");
        student.submitted = true;
        student.away = false;
        student.fullscreenExit = false;
      } else if (Object.hasOwn(eventNames, action)) {
        if (
          (action === "TAB_BLUR" && student.away) ||
          (action === "FOCUS_RETURN" && !student.away) ||
          (action === "DISCONNECTED" && student.connection === "OFFLINE") ||
          (action === "RECONNECTED" && student.connection === "ONLINE") ||
          (action === "FULLSCREEN_EXIT" && student.fullscreenExit) ||
          (action === "FULLSCREEN_RETURN" && !student.fullscreenExit)
        )
          return plan;
        if (action === "TAB_BLUR" || action === "FOCUS_RETURN")
          student.away = action === "TAB_BLUR";
        if (action === "DISCONNECTED" || action === "RECONNECTED")
          student.connection = action === "DISCONNECTED" ? "OFFLINE" : "ONLINE";
        if (action === "FULLSCREEN_EXIT" || action === "FULLSCREEN_RETURN")
          student.fullscreenExit = action === "FULLSCREEN_EXIT";
        student.events.push({ type: action, at: now });
        if (
          action === "TAB_BLUR" &&
          room.autoCollectAfter &&
          student.events.filter((e) => e.type === "TAB_BLUR").length >=
            room.autoCollectAfter
        ) {
          student.submitted = true;
          student.away = false;
          student.fullscreenExit = false;
        }
      } else throw new Error("Không hỗ trợ thao tác demo này.");
    }
  }
  settlePreviewGrades(room);
  return next;
}
export const needsAttention = (p: Participant) =>
  p.joined &&
  !p.submitted &&
  (p.away || p.fullscreenExit || p.connection === "OFFLINE");
export function prioritizeParticipants(
  people: Participant[],
  pinnedIds: string[],
) {
  const rank = new Map(pinnedIds.map((id, i) => [id, i]));
  return [...people].sort(
    (a, b) =>
      (rank.get(a.id) ?? pinnedIds.length) -
      (rank.get(b.id) ?? pinnedIds.length),
  );
}
export function participantQuestionOutcome(p: Participant, q: Row) {
  if (q.kind !== "ESSAY")
    return responseOutcome(
      q as StructuredQuestion,
      p.answers[q.id],
      p.selections?.[q.id],
      p.responses?.[q.id],
    );
  const grade = p.essayGrades?.[q.id];
  if (!grade) return "PENDING";
  if (grade.score >= (q.weight || 1)) return "CORRECT";
  if (grade.score > 0) return "PARTIAL";
  return p.responses?.[q.id]?.text?.trim() ? "INCORRECT" : "UNANSWERED";
}

export function participantScore(p: Participant) {
  if (p.pendingCount) return null;
  if (p.score !== undefined && p.score !== null && p.maxScore)
    return Number(((p.score / p.maxScore) * 10).toFixed(4));
  const possible = p.questions.reduce((n, q) => n + (q.weight ?? 1), 0);
  const earned = p.questions.reduce(
    (n, q) =>
      n +
      responsePoints(
        q as StructuredQuestion,
        p.answers[q.id],
        p.selections?.[q.id],
        p.responses?.[q.id],
      ),
    0,
  );
  return possible ? (earned / possible) * 10 : 0;
}
export const participantAnswered = (p: Participant) =>
  Object.keys(answeredQuestions(p.answers, p.selections, p.responses)).length;

export function testFixtureDecks(): Row[] {
  const pool = Array.from({ length: 100 }, (_, i) => {
    const n = Math.floor(i / 4) + 2;
    const bytes = i % 2 === 0;
    const correct = bytes ? n * 8 : n * 3;
    return {
      id: `test-sample-${i}`,
      unitId: bytes ? "p3" : "p2",
      lessonId: bytes ? "p3" : "p2",
      difficulty: i % 4 < 2 ? "EASY" : "MEDIUM",
      weight: 1,
      correct: 0,
      shuffleSafe: true,
      stem: bytes
        ? `Một vùng dữ liệu có ${n} byte. Vùng dữ liệu đó tương ứng bao nhiêu bit?`
        : `Một chương trình nhận số ${n} rồi nhân với 3. Giá trị đầu ra là bao nhiêu?`,
      choices: [
        String(correct),
        String(correct + 1),
        String(correct + 3),
        String(correct - 1),
      ],
      explanation: bytes
        ? `${n} × 8 = ${correct} bit.`
        : `${n} × 3 = ${correct}.`,
      source: "Bài tập tổng hợp minh họa, không phải trích SGK đã nghiệm thu",
    };
  });
  // Distinct stems across difficulty groups as well as numbers.
  pool.forEach((q, i) => {
    if (i % 4 >= 2) q.stem = `Hãy tính kết quả: ${q.stem}`;
  });
  return [
    {
      id: "test-common",
      title: "Kiểm tra 15 phút · Thông tin và dữ liệu",
      questions: pool.slice(0, 20),
    },
    {
      id: "test-pool",
      title: "Bộ nguồn kiểm tra · 100 câu minh họa",
      questions: pool,
    },
    {
      id: "test-code-102",
      title: "Kiểm tra 15 phút · Mã 102",
      questions: pool.slice(20, 40),
    },
  ].map((d) => ({
    ...d,
    subject: "TIN6",
    grade: 6,
    owner: "preview-teacher",
    reviewed: true,
    intendedUse: "TEST",
  }));
}
export function testFixtureRoster(classes: Row[]) {
  const first = [
    "Minh Anh",
    "Hoàng An",
    "Ngọc Bảo",
    "Gia Hân",
    "Đức Huy",
    "Khánh Linh",
    "Tuấn Minh",
    "Phương Nhi",
    "Quang Phúc",
    "Thảo Vy",
  ];
  const last = ["Nguyễn", "Trần", "Lê", "Phạm"];
  return classes.flatMap((c, k) =>
    Array.from({ length: 40 }, (_, i) => ({
      id: `demo-${c.id}-${i}`,
      class_id: c.id,
      name: `${last[Math.floor(i / 10)]} ${first[i % 10]}`,
      student_code: `MH${k + 1}${String(i + 1).padStart(3, "0")}`,
    })),
  );
}
