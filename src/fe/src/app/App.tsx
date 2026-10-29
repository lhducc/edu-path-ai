import { useFocusMode } from "./useFocusMode";
import { PublishedLesson } from "../features/knowledge/PublishedLesson";
import { StudyBook } from "../features/knowledge/StudyBook";
import { KnowledgeWorkspace } from "../features/knowledge/KnowledgeWorkspace";
import { Login } from "../features/auth/Login";
import { PasswordForm } from "../features/auth/PasswordForm";
import { useAuthSession } from "../features/auth/useAuthSession";
import { rememberCourse } from "../features/auth/courseSelection";
import { LessonAssistant } from "../features/assistant/LessonAssistant";
import {
  Toast,
  type ToastMessage,
  type FeedbackKind,
} from "../shared/ui/Feedback";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Compass,
  Home,
  Route,
  ClipboardCheck,
  FileText,
  ChartNoAxesCombined,
  LogOut,
  ShieldCheck,
  Sparkles,
  Check,
  ChevronRight,
  Menu,
  Users,
  Library,
  Settings,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import {
  api,
  setApiSubject,
  isPrototype,
  type User,
  type Row,
} from "../shared/api/api";
import { prototype } from "../preview/prototype";
import {
  QuizWorkspace,
  TeacherClasses,
  TeacherOverview,
  PrototypeBudget,
} from "../features/practice/QuizWorkspace";
import { previewOverview, previewUser } from "../preview/preview";
import {
  Logo,
  Section,
  Empty,
  LessonCard,
  FeedbackContext,
  ClearFeedbackContext,
} from "../shared/ui/components";
import { Exam } from "../features/assessments/Exam";
import { TestWorkspace } from "../features/assessments/TestWorkspace";
import { FamilyContext } from "../features/family/FamilyContext";
import {
  adminNavigation,
  navigationGroups,
  navigationParent,
} from "./navigation";
import { SchoolSetup } from "../features/school/setup/SchoolSetup";
import { Teacher, Profile, Paths } from "../features/learning/Workspace";
import {
  createSupportDrafts,
  warnSupportReload,
  type SupportDrafts,
} from "../features/learning/supportDrafts";
import {
  SchoolAdmin,
  SubjectDirectory,
  StaffOverview,
} from "../features/school/School";
import { QuestionBank, Gradebook } from "../features/learning/LMS";
import { ReportCard } from "../features/learning/ReportCard";

export type Context = {
  supportDrafts?: SupportDrafts;
  user: User;
  data: Row;
  preview: boolean;
  prototype?: boolean;
  notify: (m: string, kind?: FeedbackKind) => void;
  reload: () => Promise<void>;
  navigate: (page: string, id?: string) => void;
  role?: string;
  parentStudentId?: string;
  selectChild?: (id: string) => void;
  selectSubject?: (
    code: string,
    grade?: number,
    destination?: string,
  ) => Promise<void>;
};
const roleNames: Record<string, string> = {
  STUDENT: "Học sinh",
  TEACHER: "Giáo viên",
  PARENT: "Phụ huynh",
  SUBJECT_HEAD: "Tổ trưởng chuyên môn",
  ADMIN: "Quản trị trường",
};
export default function App() {
  const preview = new URLSearchParams(location.search).get("preview") === "1";
  const session = useAuthSession(
    preview,
    preview && new URLSearchParams(location.search).get("screen") !== "login"
      ? isPrototype()
        ? prototype.overview().user
        : previewUser
      : null,
    preview ? (isPrototype() ? prototype.overview() : previewOverview) : {},
  );
  const { user, setUser, data, setData, loading, setLoading } = session;
  const supportSession = useRef({
    userId: user?.id,
    drafts: createSupportDrafts(),
  });
  if (supportSession.current.userId !== user?.id)
    supportSession.current = {
      userId: user?.id,
      drafts: createSupportDrafts(),
    };
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      warnSupportReload(supportSession.current.drafts, event);
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const [page, setPage] = useState("home");
  const [entity, setEntity] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState<FeedbackKind>("error");
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastSequence = useRef(0);
  const [menu, setMenu] = useState(false);
  const [compactNav, setCompactNav] = useState(false);
  const [practiceFocused, setPracticeFocused] = useState(false);
  const [testFocused, setTestFocused] = useState(false);
  const contentRef = useRef<HTMLElement>(null);
  const navigationRef = useRef<HTMLElement>(null);
  const [selectedRole, setSelectedRole] = useState("");
  const [parentStudent, setParentStudent] = useState("");
  useEffect(() => {
    if (!menu) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menu]);
  const subjectRequest = useRef(0);
  const notify = (message: string, kind: FeedbackKind = "error") => {
    if (!message) {
      setNotice("");
      setToast(null);
      return;
    }
    if (kind === "success" || kind === "info") {
      if (kind === "success" && noticeKind === "error") setNotice("");
      setToast({ id: ++toastSequence.current, message, kind });
      return;
    }
    setNoticeKind(kind);
    setNotice(message);
  };
  const navigate = (next: string, id = "") => {
    if (next === "sources" || next === "curriculum") next = "knowledge";
    if (isPrototype() && next === "accounts") {
      next = "intake";
      id = id === "parents" ? "parents" : "issue";
    }
    if (next === "assignments" && isPrototype()) next = "users";
    if (next === "parents") {
      next = "intake";
      id = "parents";
    }
    setPage(next);
    setEntity(id);
    setMenu(false);
    setNotice("");
    setToast(null);
    window.scrollTo({ top: 0, behavior: "instant" });
    contentRef.current?.scrollTo({ top: 0, behavior: "instant" });
  };
  async function reload() {
    if (preview && !isPrototype()) return;
    await session.reload();
  }
  async function selectSubject(
    code: string,
    requestedGrade?: number,
    destination?: string,
  ) {
    const assignment = user?.assignments.find(
      (a) =>
        a.subject === code &&
        a.role === role &&
        (!requestedGrade || (a.grade || 6) === requestedGrade),
    );
    const grade =
      requestedGrade ||
      (role === "SUBJECT_HEAD" || role === "PARENT"
        ? data.subject?.grade || 6
        : assignment?.grade || 6);
    if (
      isPrototype() &&
      role !== "SUBJECT_HEAD" &&
      (code !== "TIN6" || grade !== 6)
    ) {
      notify(
        "Phạm vi này chưa có nội dung trong kịch bản mẫu. Chương trình demo đang ở Tin học khối 6.",
        "info",
      );
      return;
    }
    if (preview && !isPrototype()) {
      if (code !== "TIN6" || grade !== 6) {
        notify("Môn này chưa có dữ liệu minh họa.", "info");
        return;
      }
      setData(previewOverview);
      navigate(
        destination ||
          (role === "PARENT" || role === "SUBJECT_HEAD" ? page : "map"),
      );
      return;
    }
    const previous = data.subject?.code || "TIN6";
    const previousGrade = data.subject?.grade || 6;
    const request = ++subjectRequest.current;
    setLoading(true);
    setApiSubject(code, grade);
    try {
      if (isPrototype() && role === "SUBJECT_HEAD")
        await api("/prototype-scope", "POST", { subject: code, grade });
      const next = await api("/overview");
      if (request !== subjectRequest.current) return;
      setData(next);
      if (user && !preview)
        rememberCourse(
          user,
          next.subject?.code || code,
          next.subject?.grade || grade,
        );
      navigate(
        destination ||
          (role === "PARENT" || role === "SUBJECT_HEAD" ? page : "map"),
      );
    } catch (e) {
      if (request !== subjectRequest.current) return;
      setApiSubject(previous, previousGrade);
      notify((e as Error).message);
    } finally {
      if (request === subjectRequest.current) setLoading(false);
    }
  }
  useEffect(() => {
    setSelectedRole("");
    setParentStudent("");
    setPage("home");
    setEntity("");
    setNotice("");
    setToast(null);
    subjectRequest.current++;
  }, [user?.id]);
  const ctx: Context = {
    supportDrafts: supportSession.current.drafts,
    user: user || previewUser,
    data,
    preview: preview && !isPrototype(),
    prototype: isPrototype(),
    notify,
    reload,
    navigate,
    selectSubject,
    parentStudentId: (data.children || []).some(
      (c: Row) => c.id === parentStudent,
    )
      ? parentStudent
      : data.children?.[0]?.id || "",
    selectChild: (id: string) => {
      setParentStudent(id);
      setNotice("");
    },
  };
  const chosenRole =
    selectedRole && user?.assignments.some((a) => a.role === selectedRole)
      ? selectedRole
      : user?.assignments[0]?.role || "STUDENT";
  const combinedTeacher =
    user?.assignments.some((a) => a.role === "TEACHER") &&
    user?.assignments.some((a) => a.role === "SUBJECT_HEAD");
  const role =
    combinedTeacher && chosenRole === "SUBJECT_HEAD" ? "TEACHER" : chosenRole;
  const availableRoles = [
    ...new Set(user?.assignments.map((a) => a.role) || []),
  ].filter((r) => !(combinedTeacher && r === "SUBJECT_HEAD"));
  ctx.role = role;
  const nav =
    role === "STUDENT"
      ? [
          { id: "home", label: "Trang chủ", icon: Home },
          { id: "subjects", label: "Môn học của em", icon: Compass },
          { id: "practice", label: "Ôn luyện", icon: BookOpen },
          { id: "tests", label: "Kiểm tra", icon: ClipboardCheck },
          { id: "paths", label: "Lộ trình của em", icon: Route },
          { id: "gradebook", label: "Sổ liên lạc", icon: Library },
          { id: "profile", label: "Tiến bộ", icon: ChartNoAxesCombined },
        ]
      : role === "TEACHER"
        ? [
            { id: "home", label: "Tổng quan lớp", icon: Home },
            {
              id: "teacher",
              label: "Ôn luyện",
              icon: FileText,
            },
            { id: "test-plans", label: "Kiểm tra", icon: ClipboardCheck },
            { id: "bank", label: "Ngân hàng câu hỏi", icon: Library },
            { id: "gradebook", label: "Sổ điểm", icon: ClipboardCheck },
            {
              id: "students",
              label: "Lớp học",
              icon: Users,
            },
            { id: "map", label: "Học liệu & chương trình", icon: Library },
          ]
        : role === "SUBJECT_HEAD"
          ? [
              { id: "home", label: "Tổng quan", icon: Home },
              {
                id: "knowledge",
                label: "Học liệu & chương trình",
                icon: Library,
              },
            ]
          : role === "ADMIN"
            ? adminNavigation
            : [
                { id: "home", label: "Tổng quan", icon: Home },
                { id: "gradebook", label: "Sổ liên lạc", icon: Library },
                {
                  id: "profile",
                  label: "Tiến bộ của con",
                  icon: ChartNoAxesCombined,
                },
              ];
  const navigationPage = navigationParent(page);
  useEffect(() => {
    navigationRef.current?.scrollTo({ top: 0 });
  }, [role]);
  if (loading)
    return (
      <div className="loading-screen">
        <Logo />
        <span className="spinner" />
        <p>Đang mở hành trình của em…</p>
      </div>
    );
  if (session.startupError)
    return (
      <div className="loading-screen">
        <Logo />
        <p role="alert">{session.startupError}</p>
        <button
          className="button primary"
          onClick={() => void session.restore()}
        >
          Thử lại
        </button>
      </div>
    );
  if (!user)
    return <Login onLogin={session.acceptLogin} notice={session.authNotice} />;
  if (user.mustChangePassword && !preview)
    return <PasswordForm forced onDone={session.acceptLogin} />;
  const activeTest = page === "exam";
  const studying = page === "lesson";
  return (
    <ClearFeedbackContext.Provider value={() => setNotice("")}>
      <FeedbackContext.Provider value={notice}>
        <div
          className={`app-shell role-${role.toLowerCase()} ${compactNav ? "compact-nav" : ""} ${activeTest ? "exam-shell" : ""} ${activeTest || studying || (["practice", "teacher", "exam-author"].includes(page) && practiceFocused) || (["test-plans", "test-room", "exam-author"].includes(page) && testFocused) ? "focus-shell" : ""}`}
        >
          <aside className={`sidebar ${menu ? "open" : ""}`}>
            <button
              className="icon-button sidebar-close mobile-only"
              aria-label="Đóng thanh điều hướng"
              onClick={() => setMenu(false)}
            >
              <X size={20} />
            </button>
            <a
              href={preview ? "/?preview=1" : "/"}
              className="brand"
              aria-label="EduPath AI"
            >
              <Logo />
            </a>
            <div className="school-label">
              <div>
                <strong>{data.school?.name || "Nhà trường EduPath"}</strong>
                <small>{roleNames[role]}</small>
              </div>
            </div>
            <div className="nav-heading">
              <p className="nav-caption">ĐIỀU HƯỚNG</p>
              <button
                className="icon-button collapse-nav"
                aria-label={
                  compactNav
                    ? "Mở rộng thanh điều hướng"
                    : "Thu gọn thanh điều hướng"
                }
                onClick={() => setCompactNav(!compactNav)}
              >
                {compactNav ? (
                  <PanelLeftOpen size={18} />
                ) : (
                  <PanelLeftClose size={18} />
                )}
              </button>
            </div>
            <nav ref={navigationRef} aria-label="Điều hướng chính">
              {navigationGroups(role).map((group) => {
                const folded = role === "ADMIN" && group.title === "Vận hành";
                const Container = folded ? "details" : "section";
                const Heading = folded ? "summary" : "div";
                return (
                  <Container
                    className={`nav-group ${folded ? "nav-fold" : ""}`}
                    key={group.title}
                    {...(folded
                      ? { open: group.pages.includes(page) || undefined }
                      : {})}
                  >
                    <Heading
                      className="nav-group-heading"
                      aria-label={group.title}
                    >
                      <h2>{group.title}</h2>
                      {folded && <Settings className="fold-icon" size={16} />}
                    </Heading>
                    {nav
                      .filter((n) => group.pages.includes(n.id))
                      .map((n) => (
                        <button
                          key={n.id}
                          title={n.label}
                          aria-label={n.label}
                          className={
                            navigationPage === n.id ||
                            (["lesson", "map"].includes(page) &&
                              n.id === "subjects" &&
                              role === "STUDENT")
                              ? "active"
                              : ""
                          }
                          onClick={() => navigate(n.id)}
                          aria-current={
                            navigationPage === n.id ? "page" : undefined
                          }
                        >
                          <n.icon size={20} />
                          <span>{n.label}</span>
                          {navigationPage === n.id && (
                            <span className="nav-dot" />
                          )}
                        </button>
                      ))}
                  </Container>
                );
              })}
            </nav>
            <div className="sidebar-bottom">
              <button className="user-card" onClick={() => navigate("account")}>
                <span className="avatar">{user.name.slice(0, 1)}</span>
                <span>
                  <strong>{user.name}</strong>
                  <small>{roleNames[role]}</small>
                </span>
                <Settings size={17} />
              </button>
            </div>
          </aside>
          <div className="main-shell">
            <header className="topbar">
              <button
                className="icon-button mobile-only"
                aria-label="Mở menu"
                onClick={() => setMenu(!menu)}
              >
                <Menu size={22} />
              </button>
              <span className="breadcrumb">
                {role === "ADMIN"
                  ? "Nhà trường"
                  : role === "TEACHER"
                    ? "Giảng dạy"
                    : role === "SUBJECT_HEAD"
                      ? "Tổ chuyên môn"
                      : "Không gian học tập"}{" "}
                <ChevronRight size={14} />
                <strong>
                  {nav.find((n) => n.id === navigationPage)?.label ||
                    (["map", "lesson"].includes(page)
                      ? "Chương trình học"
                      : page === "sessions"
                        ? "Phòng kiểm tra"
                        : page === "test-room"
                          ? "Phòng kiểm tra"
                          : page === "exam"
                            ? "Đang kiểm tra"
                            : "Tài khoản")}
                </strong>
              </span>
              <div className="topbar-right">
                {preview && (
                  <details
                    className="preview-tools"
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.currentTarget.removeAttribute("open");
                        e.currentTarget.querySelector("summary")?.focus();
                      }
                    }}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget))
                        e.currentTarget.removeAttribute("open");
                    }}
                  >
                    <summary aria-label="Tùy chọn bản xem thiết kế">
                      <Monitor size={16} />
                      <span>Bản xem thiết kế</span>
                    </summary>
                    <div className="preview-popover">
                      <strong>Không gian minh họa</strong>
                      <p>Dữ liệu minh họa, không phải kết quả học tập thật.</p>
                      <label>
                        Vai trò đang xem
                        <select
                          aria-label="Xem vai trò"
                          value={role}
                          onChange={(e) => {
                            if (isPrototype()) {
                              setUser(prototype.role(e.target.value));
                              setData(prototype.overview());
                              setSelectedRole("");
                              setParentStudent("");
                              setApiSubject("TIN6", 6);
                              e.currentTarget
                                .closest("details")
                                ?.removeAttribute("open");
                              navigate("home");
                              return;
                            }
                            setSelectedRole("");
                            setUser({
                              ...previewUser,
                              id: (
                                {
                                  STUDENT: "preview-student",
                                  ADMIN: "preview-admin",
                                  TEACHER: "preview-teacher",
                                  SUBJECT_HEAD: "preview-head",
                                  PARENT: "preview-parent",
                                } as Record<string, string>
                              )[e.target.value],
                              name:
                                e.target.value === "STUDENT"
                                  ? "Minh An"
                                  : roleNames[e.target.value],
                              assignments: [
                                {
                                  role: e.target.value,
                                  subject: ["ADMIN", "PARENT"].includes(
                                    e.target.value,
                                  )
                                    ? ""
                                    : "TIN6",
                                  classId: ["STUDENT", "TEACHER"].includes(
                                    e.target.value,
                                  )
                                    ? "preview-6a"
                                    : "",
                                },
                              ],
                            });
                            e.currentTarget
                              .closest("details")
                              ?.removeAttribute("open");
                            navigate("home");
                          }}
                        >
                          {Object.entries(roleNames).map(([key, value]) => (
                            <option
                              key={key}
                              value={key}
                              disabled={
                                data.setupScenario === "EMPTY" &&
                                !data.users?.some(
                                  (u: Row) =>
                                    u.active && u.roles?.includes(key),
                                )
                              }
                            >
                              {value}
                            </option>
                          ))}
                        </select>
                      </label>
                      {isPrototype() && (
                        <>
                          {data.setupScenario === "EMPTY" && (
                            <label>
                              Tài khoản đang xem
                              <select
                                aria-label="Tài khoản mô phỏng đang xem"
                                value={user?.id}
                                onChange={(e) => {
                                  setUser(prototype.role(role, e.target.value));
                                  setData(prototype.overview());
                                  setSelectedRole("");
                                  setParentStudent("");
                                  navigate("home");
                                }}
                              >
                                {data.users
                                  ?.filter(
                                    (u: Row) =>
                                      u.active && u.roles?.includes(role),
                                  )
                                  .map((u: Row) => (
                                    <option key={u.id} value={u.id}>
                                      {u.name} · {u.username}
                                    </option>
                                  ))}
                              </select>
                            </label>
                          )}
                          <p>
                            Thao tác chỉ lưu trong tab. AI và tài liệu là kịch
                            bản mẫu; không kết nối backend.
                          </p>
                          <button
                            className="button secondary"
                            onClick={() => {
                              prototype.reset();
                              supportSession.current.drafts.clear();
                              setUser(prototype.role(role));
                              setData(prototype.overview());
                              navigate("home");
                            }}
                          >
                            Đặt lại dữ liệu mẫu
                          </button>
                          <button
                            className="button secondary"
                            onClick={(e) => {
                              prototype.resetEmpty();
                              supportSession.current.drafts.clear();
                              setUser(prototype.role("ADMIN"));
                              setSelectedRole("");
                              setParentStudent("");
                              setData(prototype.overview());
                              e.currentTarget
                                .closest("details")
                                ?.removeAttribute("open");
                              navigate("years");
                            }}
                          >
                            Bắt đầu trường trống
                          </button>
                          <button
                            className="button secondary"
                            onClick={(e) => {
                              const yearId = prototype.resetSetupDemo();
                              supportSession.current.drafts.clear();
                              setUser(prototype.role("ADMIN"));
                              setSelectedRole("");
                              setParentStudent("");
                              setData(prototype.overview());
                              e.currentTarget
                                .closest("details")
                                ?.removeAttribute("open");
                              navigate("classes", yearId);
                            }}
                          >
                            Demo chuyển năm: 38 lên lớp, 2 lưu ban
                          </button>
                        </>
                      )}
                    </div>
                  </details>
                )}

                <span className="semester">
                  <span />
                  {data.academicYear?.name ||
                    data.management?.years?.find(
                      (y: Row) => y.active || y.status === "ACTIVE",
                    )?.name ||
                    data.management?.years?.[0]?.name ||
                    data.school?.name ||
                    "EduPath AI"}
                </span>
                {!activeTest && !preview && availableRoles.length > 1 && (
                  <select
                    aria-label="Chuyển không gian vai trò"
                    value={role}
                    onChange={(e) => {
                      setSelectedRole(e.target.value);
                      const next = user.assignments.find(
                        (a) => a.role === e.target.value,
                      );
                      if (next)
                        selectSubject(next.subject, next.grade || 6, "home");
                      else navigate("home");
                    }}
                  >
                    {availableRoles.map((r) => (
                      <option key={r} value={r}>
                        {roleNames[r]}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  className="mini-avatar"
                  onClick={() => navigate("account")}
                  aria-label="Tài khoản"
                  disabled={activeTest}
                >
                  {user.name.slice(0, 1)}
                </button>
              </div>
            </header>
            {notice && (
              <div className={`app-feedback ${noticeKind}`} role="alert">
                <span>{notice}</span>
                <button
                  aria-label="Đóng thông báo"
                  onClick={() => setNotice("")}
                >
                  ×
                </button>
              </div>
            )}
            {!activeTest &&
              role !== "ADMIN" &&
              role !== "PARENT" &&
              !(page === "gradebook" && role !== "TEACHER") &&
              !(
                role === "STUDENT" &&
                !user.assignments.some((a) => a.role === "STUDENT" && a.subject)
              ) && (
                <div className="course-context">
                  <BookOpen size={16} />
                  <label>
                    Môn học đang chọn
                    {(role === "TEACHER" || role === "SUBJECT_HEAD") &&
                    new Set(
                      user.assignments
                        .filter((a) => a.role === role)
                        .map((a) => a.subject),
                    ).size === 1 ? (
                      <strong>
                        {data.subject?.name || "Môn được phân công"}
                      </strong>
                    ) : (
                      <select
                        aria-label="Môn học đang chọn"
                        value={data.subject?.code || "TIN6"}
                        onChange={(e) => selectSubject(e.target.value)}
                      >
                        {(data.subjects || [])
                          .filter(
                            (s: Row) =>
                              role === "PARENT" ||
                              user.assignments.some(
                                (a) => a.role === role && a.subject === s.code,
                              ),
                          )
                          .map((s: Row) => (
                            <option key={s.code} value={s.code}>
                              {s.name}
                            </option>
                          ))}
                      </select>
                    )}
                  </label>
                  {role === "STUDENT" ||
                  (role === "TEACHER" &&
                    new Set(
                      user.assignments
                        .filter(
                          (a) =>
                            a.role === role && a.subject === data.subject?.code,
                        )
                        .map((a) => Number(a.grade || 6)),
                    ).size <= 1) ? (
                    <span className="grade-context">
                      Khối {data.subject?.grade || 6}
                    </span>
                  ) : (
                    <select
                      aria-label="Khối đang chọn"
                      value={data.subject?.grade || 6}
                      onChange={(e) =>
                        selectSubject(
                          data.subject?.code || "TIN6",
                          Number(e.target.value),
                        )
                      }
                    >
                      {(role === "PARENT"
                        ? [
                            ...new Set<number>(
                              (
                                data.management?.classes ||
                                data.classes ||
                                []
                              ).map((c: Row) => Number(c.grade)),
                            ),
                          ]
                        : [
                            ...new Set(
                              user.assignments
                                .filter(
                                  (a) =>
                                    a.role === role &&
                                    a.subject ===
                                      (data.subject?.code || "TIN6"),
                                )
                                .map((a) => Number(a.grade || 6)),
                            ),
                          ]
                      ).map((g) => (
                        <option key={g} value={g}>
                          Khối {g}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            {role === "PARENT" &&
              ["home", "profile", "gradebook"].includes(page) && (
                <FamilyContext ctx={ctx} progress={page !== "gradebook"} />
              )}
            <main
              ref={contentRef}
              key={`${role}:${data.subject?.code || "TIN6"}:${data.subject?.grade || 6}`}
              className={`content ${activeTest ? "test-content" : ""}`}
            >
              {page === "home" &&
                role === "STUDENT" &&
                !user.assignments.some(
                  (a) => a.role === "STUDENT" && a.subject,
                ) && (
                  <p className="scope-note">
                    Lớp của em chưa được cấu hình môn học. Nhà trường sẽ mở
                    chương trình cho cả lớp; em không cần đăng ký từng môn.
                  </p>
                )}
              {page === "home" &&
                (role === "STUDENT" ? (
                  <StudentHome ctx={ctx} />
                ) : role === "PARENT" ? (
                  <ParentHome key={ctx.parentStudentId} ctx={ctx} />
                ) : role === "TEACHER" ? (
                  <TeacherOverview ctx={ctx} />
                ) : role === "SUBJECT_HEAD" ? (
                  <StaffOverview ctx={ctx} head />
                ) : (
                  <SchoolAdmin ctx={ctx} />
                ))}
              {page === "map" &&
                (role !== "STUDENT" && !ctx.preview ? (
                  <KnowledgeWorkspace
                    key={`${data.subject?.code}:${data.subject?.grade}`}
                    ctx={ctx}
                  />
                ) : (
                  <LearningMap ctx={ctx} />
                ))}
              {page === "curriculum" && role === "SUBJECT_HEAD" && (
                <KnowledgeWorkspace
                  key={`${data.subject?.code}:${data.subject?.grade}`}
                  ctx={ctx}
                />
              )}
              {page === "subjects" &&
                role !== "ADMIN" &&
                role !== "SUBJECT_HEAD" && (
                  <SubjectDirectory ctx={ctx} staff={role === "TEACHER"} />
                )}
              {role === "ADMIN" &&
                [
                  "years",
                  "classes",
                  "subjects",
                  "users",
                  "assignments",
                  "budget",
                  "audit",
                  "parents",
                  "sources",
                  "settings",
                  "cohorts",
                  ...(isPrototype() ? ["accounts"] : []),
                ].includes(page) &&
                ([
                  "years",
                  "classes",
                  "subjects",
                  "cohorts",
                  "accounts",
                  "users",
                  "assignments",
                  "settings",
                ].includes(page) ? (
                  <SchoolSetup
                    key={`${page}-${entity}`}
                    ctx={ctx}
                    view={page}
                    initialSection={entity}
                    initialYear={page === "classes" ? entity : ""}
                  />
                ) : isPrototype() && page === "budget" ? (
                  <PrototypeBudget ctx={ctx} />
                ) : (
                  <SchoolAdmin ctx={ctx} view={page} />
                ))}
              {page === "lesson" && (
                <Lesson key={entity} ctx={ctx} id={entity} />
              )}
              {page === "paths" && <Paths ctx={ctx} />}
              {page === "tests" && <JoinTest ctx={ctx} />}
              {page === "exam" && <Exam ctx={ctx} id={entity} />}
              {page === "profile" && (
                <Profile
                  key={role === "PARENT" ? ctx.parentStudentId : user.id}
                  ctx={ctx}
                  studentId={
                    role === "PARENT" ? ctx.parentStudentId || "" : user.id
                  }
                />
              )}
              {page === "teacher" && role === "TEACHER" && (
                <QuizWorkspace
                  key="practice"
                  ctx={ctx}
                  teacher
                  onFocusChange={setPracticeFocused}
                />
              )}
              {page === "exam-author" && role === "TEACHER" && (
                <TestWorkspace key={`author-${entity}`} ctx={ctx} initialCreating={entity === "new"} onFocusChange={setTestFocused} />
              )}
              {page === "sessions" && (
                <Teacher ctx={ctx} sessionsOnly initialSessionId={entity} />
              )}
              {["test-plans", "test-room"].includes(page) &&
                role === "TEACHER" && (
                  <TestWorkspace
                    key={entity}
                    ctx={ctx}
                    sourceId={page === "test-plans" ? entity : ""}
                    initialSessionId={page === "test-room" ? entity : ""}
                    onFocusChange={setTestFocused}
                  />
                )}
              {page === "intake" && role === "ADMIN" && (
                <SchoolSetup
                  key={entity}
                  ctx={ctx}
                  view="intake"
                  initialSection={entity}
                />
              )}
              {page === "bank" && role === "TEACHER" && (
                <QuestionBank ctx={ctx} />
              )}
              {page === "practice" && role === "STUDENT" && (
                <QuizWorkspace ctx={ctx} onFocusChange={setPracticeFocused} />
              )}
              {page === "gradebook" &&
                (role !== "TEACHER" ? (
                  <ReportCard
                    key={role === "PARENT" ? ctx.parentStudentId : ctx.user.id}
                    ctx={ctx}
                  />
                ) : (
                  <Gradebook
                    key={role}
                    ctx={ctx}
                    teacher={role === "TEACHER"}
                    parent={false}
                  />
                ))}
              {page === "students" && (
                <TeacherClasses
                  key={entity}
                  ctx={ctx}
                  initialClassId={entity}
                />
              )}
              {page === "knowledge" && (
                <KnowledgeWorkspace
                  key={`${data.subject?.code}:${data.subject?.grade}`}
                  ctx={ctx}
                />
              )}
              {page === "account" && (
                <div className="account-workspace">
                  <section className="panel account-profile">
                    <span className="account-avatar">
                      {user.name.slice(0, 1)}
                    </span>
                    <div className="page-heading">
                      <h1>{user.name}</h1>
                      <p>
                        {roleNames[role]} · {user.username}
                      </p>
                    </div>
                    <p className="muted">{data.school?.name}</p>
                    <button
                      className="button secondary"
                      onClick={async () => {
                        if (preview) {
                          location.href = "/";
                          return;
                        }
                        try {
                          await session.logout();
                          navigate("home");
                        } catch (e) {
                          notify((e as Error).message);
                        }
                      }}
                    >
                      <LogOut size={17} />
                      Đăng xuất
                    </button>
                  </section>
                  {!preview ? (
                    <PasswordForm
                      onDone={async (u) => {
                        await session.acceptLogin(u);
                        notify(
                          "Đã đổi mật khẩu và thu hồi phiên cũ.",
                          "success",
                        );
                      }}
                    />
                  ) : (
                    <section className="panel account-security">
                      <h2>Bảo mật tài khoản</h2>
                      <p>Đăng nhập tài khoản của bạn để đổi mật khẩu.</p>
                      <a className="button secondary" href="/">
                        Về trang đăng nhập
                      </a>
                    </section>
                  )}
                </div>
              )}
            </main>
            <footer className="footer">
              <Logo />
              <span>Cùng em học đúng hướng, tiến xa mỗi ngày.</span>
              <span>
                <ShieldCheck size={14} />
                Kiến thức được nhà trường phê duyệt
              </span>
            </footer>
          </div>
          {!activeTest && (
            <nav className="bottom-nav">
              {(role === "STUDENT"
                ? [nav[0], nav[1], nav[3], nav[4]]
                : nav.slice(0, 4)
              ).map((n) => (
                <button
                  key={n.id}
                  className={page === n.id ? "active" : ""}
                  onClick={() => navigate(n.id)}
                >
                  <n.icon size={21} />
                  <span>
                    {n.label
                      .replace("Bản đồ học tập", "Khám phá")
                      .replace("Lộ trình của em", "Lộ trình")
                      .replace("Tổng quan lớp", "Tổng quan")}
                  </span>
                </button>
              ))}
              <button
                className={page === "account" ? "active" : ""}
                onClick={() => navigate("account")}
              >
                <span className="mobile-avatar">{user.name.slice(0, 1)}</span>
                <span>Cá nhân</span>
              </button>
            </nav>
          )}
          {menu && (
            <button
              className="scrim"
              aria-label="Đóng menu"
              onClick={() => setMenu(false)}
            />
          )}
        </div>
        {toast && (
          <Toast key={toast.id} value={toast} close={() => setToast(null)} />
        )}
      </FeedbackContext.Provider>
    </ClearFeedbackContext.Provider>
  );
}

export function StudentHome({ ctx }: { ctx: Context }) {
  const { data, user, navigate } = ctx;
  const lessons: Row[] = data.lessons || [];
  const next = lessons.find((l) => !l.completed && l.content_count);
  const path = data.profile?.paths?.find((p: Row) =>
    ["ASSIGNED", "IN_PROGRESS", "REASSESSMENT"].includes(p.status),
  );
  const done = lessons.filter((l) => l.completed).length;
  return (
    <>
      <div className="page-heading greeting">
        <div>
          <h1>Chào {user.name.split(" ").slice(-2).join(" ")}</h1>
        </div>
        {data.classes?.[0]?.name && (
          <span className="class-tag">Lớp {data.classes[0].name}</span>
        )}
      </div>
      <section className="next-task panel">
        <span className="icon-square mint">
          {path ? <Route size={24} /> : <BookOpen size={24} />}
        </span>
        <div>
          <p className="eyebrow">
            {path ? "LỘ TRÌNH ĐƯỢC GIAO" : "BÀI HỌC TIẾP THEO"}
          </p>
          <h2>{path?.summary || next?.title || "Chọn môn để bắt đầu"}</h2>
          <p>
            {path
              ? "Tiếp tục các bước giáo viên đã giao cho em."
              : next?.chapter ||
                "Bài học sẽ sẵn sàng khi nhà trường xuất bản học liệu."}
          </p>
        </div>
        <button
          className="button primary"
          onClick={() =>
            navigate(
              path ? "paths" : next ? "lesson" : "subjects",
              path ? "" : next?.id,
            )
          }
        >
          {path ? "Tiếp tục lộ trình" : next ? "Mở bài học" : "Xem môn học"}
          <ArrowRight size={17} />
        </button>
      </section>
      <div className="student-work-grid">
        <Section
          title="Bài học trong chương trình"
          action={
            <button className="text-button" onClick={() => navigate("map")}>
              Xem chương trình <ArrowRight size={15} />
            </button>
          }
        >
          <div className="lesson-list">
            {lessons.length ? (
              lessons
                .filter((l) => !l.completed)
                .slice(0, 3)
                .map((l) => (
                  <LessonCard
                    key={l.id}
                    lesson={l}
                    index={
                      Number(l.position) > 0
                        ? Number(l.position) - 1
                        : lessons.indexOf(l)
                    }
                    onClick={() => navigate("lesson", l.id)}
                  />
                ))
            ) : (
              <Empty title="Chưa có bài học">
                Nhà trường đang chuẩn bị chương trình.
              </Empty>
            )}
            {lessons.length > 0 && lessons.every((l) => l.completed) && (
              <p className="muted">Em đã hoàn thành các bài học hiện có.</p>
            )}
          </div>
        </Section>
        <Section title="Theo dõi việc học">
          <div className="panel compact-progress">
            <strong>
              {done}/{lessons.length} bài đã hoàn thành
            </strong>
            <div className="progress-track">
              <span
                style={{
                  width: `${lessons.length ? (done / lessons.length) * 100 : 0}%`,
                }}
              />
            </div>
            <p className="muted">
              Tiến độ đọc bài, không phải mức nắm vững kiến thức.
            </p>
            <button className="text-button" onClick={() => navigate("profile")}>
              Xem kết quả học tập <ChevronRight size={16} />
            </button>
          </div>
          <div className="quick-links">
            <button onClick={() => navigate("practice")}>
              <BookOpen size={19} />
              Ôn luyện
            </button>
            <button onClick={() => navigate("tests")}>
              <ClipboardCheck size={19} />
              Vào kiểm tra
            </button>
            <button
              onClick={() =>
                next ? navigate("lesson", next.id) : navigate("map")
              }
            >
              <Sparkles size={19} />
              Hỏi AI trong bài học
            </button>
          </div>
        </Section>
      </div>
    </>
  );
}
function LearningMap({ ctx }: { ctx: Context }) {
  const lessons: Row[] = ctx.data.lessons || [];
  const chapters = [...new Set(lessons.map((l) => l.chapter))];
  return (
    <>
      <div className="sr-only">
        <h1>{ctx.data.subject?.name || "Chương trình học"}</h1>
      </div>
      {chapters.length ? (
        chapters.map((ch, i) => (
          <Section
            key={ch}
            title={ch}
            eyebrow={`CHẶNG ${String(i + 1).padStart(2, "0")}`}
          >
            <div className="map-lessons">
              {lessons
                .filter((l) => l.chapter === ch)
                .map((l) => (
                  <LessonCard
                    key={l.id}
                    lesson={l}
                    index={
                      Number(l.position) > 0
                        ? Number(l.position) - 1
                        : lessons.indexOf(l)
                    }
                    onClick={() => ctx.navigate("lesson", l.id)}
                  />
                ))}
            </div>
          </Section>
        ))
      ) : (
        <Empty title="Bản đồ đang được nhà trường chuẩn bị" />
      )}
    </>
  );
}
export function Lesson({ ctx, id }: { ctx: Context; id: string }) {
  useFocusMode(true);
  const [sectionTitle, setSectionTitle] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [lesson, setLesson] = useState<Row | null>(null);
  const studyReading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setLesson(null);
    api(`/lessons/${id}`)
      .then(setLesson)
      .catch((e) => ctx.notify(e.message));
  }, [id, ctx.preview]);
  return (
    <>
      <button
        type="button"
        className="text-button back study-back"
        onClick={() => {
          if (!sectionId) {
            ctx.navigate("map");
            return;
          }
          setSectionId("");
          setSectionTitle("");
          studyReading.current
            ?.querySelector(".study-book")
            ?.scrollTo({ top: 0 });
          studyReading.current?.closest("main")?.scrollTo({ top: 0 });
        }}
      >
        <ArrowLeft size={17} />
        {sectionId ? "Các phần học" : "Bản đồ học tập"}
      </button>
      <div className="page-heading study-heading">
        <p className="eyebrow">{lesson?.chapter || "BÀI HỌC"}</p>
        <h1>{lesson?.title || "Đang mở bài học…"}</h1>
      </div>
      {!!lesson?.sections?.length && (
        <label className="study-mobile-section">
          Phần đang học
          <select
            value={sectionId}
            onChange={(event) => {
              const section = lesson.sections.find(
                (part: Row) => part.id === event.target.value,
              );
              setSectionId(section?.id || "");
              setSectionTitle(section?.title || "");
            }}
          >
            <option value="">Chọn phần học</option>
            {lesson.sections.map((part: Row) => (
              <option key={part.id} value={part.id}>
                {part.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="reading-grid study-reading-grid" ref={studyReading}>
        <StudyBook>
          {lesson?.sections?.length ||
          lesson?.chunks?.length ||
          lesson?.sectionPages?.length ? (
            <PublishedLesson
              lesson={lesson!}
              activeSectionId={sectionId}
              onSectionChange={(title, id) => {
                setSectionTitle(title);
                setSectionId(id);
              }}
            />
          ) : (
            <Empty title="Đang chuẩn bị nội dung">
              Em có thể quay lại khi nhà trường hoàn thành kiểm tra nguồn.
            </Empty>
          )}
          <button
            className="button primary study-complete"
            disabled={!lesson?.chunks?.length}
            onClick={async () => {
              try {
                await api(`/lessons/${id}/complete`, "POST", {});
                await ctx.reload();
                ctx.notify("Đã ghi nhận hoàn thành bài học.", "success");
              } catch (e) {
                ctx.notify((e as Error).message);
              }
            }}
          >
            <Check size={17} />
            Em đã đọc xong
          </button>
        </StudyBook>
        <aside className="panel lesson-assistant-panel">
          <LessonAssistant
            key={id}
            sectionTitle={sectionTitle}
            sectionId={sectionId}
            lessonId={id}
            title={lesson?.title || "Bài học"}
            available={!ctx.preview && !!lesson?.chunks?.length}
          />
        </aside>
      </div>
    </>
  );
}
export function JoinTest({ ctx }: { ctx: Context }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState<Row | null>(
    ctx.data.mySession || null,
  );
  useEffect(() => {
    if (ctx.preview || ctx.prototype) return;
    let alive = true;
    const refresh = () => {
      void api<Row | null>("/sessions/current")
        .then((value) => {
          if (alive) setCurrent(value);
        })
        .catch(() => {});
    };
    refresh();
    const timer = setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [ctx.preview, ctx.prototype]);
  return (
    <div className="exam-state-page">
      <h1 className="sr-only">Vào phòng kiểm tra</h1>
      <div className="join-panel panel">
        <span className="join-icon">
          <ClipboardCheck size={34} />
        </span>
        <h2>Vào phòng kiểm tra</h2>
        <p>Nhập mã 6 chữ số giáo viên đã chia sẻ.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (ctx.preview) {
              ctx.navigate("exam", "preview");
              return;
            }
            setBusy(true);
            try {
              const result = await api("/sessions/join", "POST", { code });
              ctx.navigate("exam", result.id);
            } catch (err) {
              ctx.notify((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label htmlFor="join-code">Mã phòng kiểm tra</label>
          <input
            id="join-code"
            className="code-input"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="000000"
            required
            autoComplete="off"
          />
          <button className="button primary full" disabled={busy}>
            {busy ? "Đang kiểm tra mã…" : "Tham gia phòng kiểm tra"}
            <ArrowRight size={17} />
          </button>
        </form>
        {current && (
          <div className="join-current">
            <span>
              {current.admission_status === "PENDING"
                ? "Đang chờ giáo viên duyệt"
                : "Phòng em đang tham gia"}
            </span>
            <strong>{current.title}</strong>
            <button
              className="button secondary full"
              onClick={() => ctx.navigate("exam", current.id)}
            >
              {current.admission_status === "PENDING"
                ? "Xem yêu cầu vào phòng"
                : "Tiếp tục phòng kiểm tra"}
            </button>
          </div>
        )}
        <div className="join-note">
          <ShieldCheck size={18} />
          <span>
            Nếu đến trễ, em cần giáo viên duyệt trước khi vào làm. Thời gian kết
            thúc vẫn theo cả lớp.
          </span>
        </div>
        {ctx.preview && (
          <button
            className="text-button"
            onClick={() => ctx.navigate("exam", "preview")}
          >
            Xem màn hình kiểm tra mobile
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
export function ParentHome({ ctx }: { ctx: Context }) {
  const child =
    ctx.data.children?.find((c: Row) => c.id === ctx.parentStudentId) ||
    ctx.data.children?.[0];
  return (
    <>
      <div className="page-heading">
        <h1>Đồng hành cùng {child?.name || "con"}</h1>
      </div>
      {child ? (
        <div className="family-profile">
          <Profile key={child.id} ctx={ctx} studentId={child.id} embedded />
        </div>
      ) : (
        <Empty title="Chưa có học sinh được liên kết">
          Liên hệ quản trị trường để xác nhận hồ sơ.
        </Empty>
      )}
    </>
  );
}
