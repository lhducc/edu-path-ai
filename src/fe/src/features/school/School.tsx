import { useTableSort } from "../../shared/table/tableSort";
import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Plus,
  Search,
  Users,
  Activity,
  Route,
} from "lucide-react";
import { api, type Row } from "../../shared/api/api";
import type { Context } from "../../app/App";
import {
  Badge,
  Empty,
  Section,
  ResponsiveTable,
  Modal,
  SearchSelect,
} from "../../shared/ui/components";
import { BudgetPanel } from "../budget/BudgetPanel";
import { CredentialSlip, ParentProvision } from "../learning/LMS";

export const roles: Record<string, string> = {
  ADMIN: "Quản trị trường",
  TEACHER: "Giáo viên",
  SUBJECT_HEAD: "Tổ trưởng chuyên môn",
  STUDENT: "Học sinh",
  PARENT: "Phụ huynh",
};
const sourceStates: Record<string, string> = {
  UPLOADED: "Đã tải lên",
  PROCESSING: "Đang xử lý",
  PROCESSING_FAILED: "Xử lý thất bại",
  DRAFT: "Bản nháp",
  READY_FOR_REVIEW: "Đang biên soạn",
  SUBMITTED: "Chờ duyệt",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Đã lưu trữ",
};
export function PageTitle({
  eyebrow,
  title,
  description,
  action,
  showTitle = true,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  showTitle?: boolean;
}) {
  return (
    <div
      className={
        showTitle
          ? "page-heading page-title"
          : action
            ? "page-actions"
            : "sr-only"
      }
    >
      <div className={showTitle ? undefined : "sr-only"}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
function Stat({
  label,
  value,
  detail,
  icon,
  tone = "blue",
}: {
  label: string;
  value: number | string;
  detail: string;
  icon: ReactNode;
  tone?: string;
}) {
  return (
    <div className={`stat-card ${tone}`}>
      <span className="stat-icon">{icon}</span>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}
const actionLabels: Record<string, string> = {
  USER_CREATED: "Tạo tài khoản",
  ASSIGNMENT_ADDED: "Thêm phân công",
  ASSIGNMENT_REMOVED: "Gỡ phân công",
  USER_STATUS_CHANGED: "Đổi trạng thái tài khoản",
  SCHOOL_YEARS_SAVED: "Cập nhật năm học",
  SCHOOL_CLASSES_SAVED: "Cập nhật lớp học",
  CLASS_HOMEROOM_ASSIGNED: "Phân công chủ nhiệm",
  SCHOOL_SUBJECTS_SAVED: "Cập nhật môn học",
  INSTALLATION_BOOTSTRAPPED: "Khởi tạo nhà trường",
};
export function SchoolAdmin({
  ctx,
  view = "home",
  embedded = false,
}: {
  ctx: Context;
  view?: string;
  embedded?: boolean;
}) {
  const m = ctx.data.management || {},
    classes: Row[] = m.classes || ctx.data.classes || [],
    subjects: Row[] = m.subjects || ctx.data.subjects || [],
    years: Row[] = m.years || [],
    users: Row[] = ctx.data.users || [],
    assignments: Row[] = m.assignments || [];
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState(""),
    [page, setPage] = useState(1),
    [editing, setEditing] = useState<Row | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [credentials, setCredentials] = useState<Row[]>([]);
  const [provisioning, setProvisioning] = useState(false);
  const [provisionBusy, setProvisionBusy] = useState(false);
  const [staffRole, setStaffRole] = useState("TEACHER");
  useEffect(() => {
    if (editing || provisioning) ctx.notify("");
  }, [!!editing, provisioning]);
  useEffect(() => setStaffRole("TEACHER"), [editing?.mode]);
  useEffect(() => {
    setSearch("");
    setFilter("");
    setPage(1);
    setEditing(null);
    setError("");
    setCredentials([]);
    setProvisioning(false);
  }, [view]);
  const active = users.filter((u) => u.active),
    studentCount = active.filter((u) => u.roles?.includes("STUDENT")).length,
    teacherCount = active.filter((u) => u.roles?.includes("TEACHER")).length;
  async function submit(
    e: FormEvent<HTMLFormElement>,
    fn: (f: FormData) => Promise<void>,
  ) {
    e.preventDefault();
    if (ctx.preview) {
      setError(
        "Đây là bản xem giao diện. Đăng nhập Admin để lưu dữ liệu thật.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await fn(new FormData(e.currentTarget));
      await ctx.reload();
      setEditing(null);
      ctx.notify("Đã lưu thay đổi và ghi nhận nhật ký.", "success");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const selectedUser =
    editing?.mode === "detail" ? users.find((u) => u.id === editing.id) : null;
  const names: Record<string, string> = {
    years: "Năm học",
    classes: "Lớp học",
    subjects: "Môn học",
    users: "Tài khoản & quyền",
    assignments: "Phân công",
    parents: "Liên kết phụ huynh",
    sources: "Trạng thái học liệu",
    settings: "Cài đặt trường",
    audit: "Nhật ký hoạt động",
    budget: "Ngân sách AI",
  };
  const create = () => {
    setError("");
    setEditing({ mode: view });
  };
  const canCreate = [
    "years",
    "classes",
    "subjects",
    "users",
    "assignments",
    "parents",
  ].includes(view);
  const sourceReady = subjects.filter(
    (s) => Number(s.published_count) > 0,
  ).length;
  const catalogRows: Row[] =
    view === "years"
      ? years
      : view === "classes"
        ? classes
        : view === "parents"
          ? m.parent_links || []
          : subjects;
  const foundUsers = users.filter(
    (u) =>
      (!filter || u.roles?.includes(filter)) &&
      `${u.name} ${u.username}`
        .toLocaleLowerCase("vi")
        .includes(search.toLocaleLowerCase("vi")),
  );
  const foundAssignments = assignments.filter(
    (a) =>
      (!filter || a.subject === filter) &&
      `${a.user_name} ${a.class_name} ${a.subject_name}`
        .toLocaleLowerCase("vi")
        .includes(search.toLocaleLowerCase("vi")),
  );
  const rows =
    view === "users"
      ? foundUsers
      : view === "assignments"
        ? foundAssignments
        : catalogRows.filter(
            (r) =>
              `${r.name || r.parent_name || ""} ${r.code || r.student_name || ""}`
                .toLocaleLowerCase("vi")
                .includes(search.toLocaleLowerCase("vi")) &&
              (!filter || String(r.grade) === filter),
          );
  const tableSort = useTableSort<Row>(
    rows,
    (r) =>
      view === "users"
        ? [
            r.name,
            r.roles.map((role: string) => roles[role] || role).join(" "),
            r.active ? "Hoạt động" : "Tạm khóa",
          ]
        : view === "assignments"
          ? [
              r.user_name,
              roles[r.role] || r.role,
              r.subject_name || r.subject,
              r.class_name,
            ]
          : view === "parents"
            ? [r.parent_name, r.student_name]
            : view === "years"
              ? [r.name, r.start_date, r.end_date]
              : view === "classes"
                ? [r.name, r.grade, r.year_name, r.student_count]
                : [r.name, r.code, r.published_count],
    () => setPage(1),
  );
  useEffect(() => {
    setPage((current) =>
      Math.min(current, Math.max(1, Math.ceil(rows.length / 12))),
    );
  }, [rows.length]);
  return (
    <>
      {!embedded && (
        <>
          <PageTitle
            showTitle={false}
            title={
              view === "home"
                ? "Tổng quan nhà trường"
                : names[view] || "Quản trị nhà trường"
            }
            description={
              view === "users"
                ? "Tài khoản toàn trường. Cấp học sinh tại mục Học sinh."
                : undefined
            }
            action={
              canCreate ? (
                <button className="button primary" onClick={create}>
                  <Plus size={17} />
                  {view === "users"
                    ? "Thêm nhân sự"
                    : `Thêm ${names[view]?.toLowerCase()}`}
                </button>
              ) : undefined
            }
          />
        </>
      )}
      {credentials.length > 0 && (
        <CredentialSlip rows={credentials} onClose={() => setCredentials([])} />
      )}
      {view === "parents" && (
        <div className="page-actions">
          <button
            className="button primary"
            onClick={() => setProvisioning(true)}
          >
            Cấp tài khoản phụ huynh
          </button>
          {embedded && (
            <button className="button secondary" onClick={create}>
              Liên kết tài khoản đã có
            </button>
          )}
        </div>
      )}
      {provisioning && (
        <Modal
          title="Cấp tài khoản phụ huynh"
          busy={provisionBusy}
          close={() => setProvisioning(false)}
        >
          <ParentProvision
            ctx={ctx}
            onBusyChange={setProvisionBusy}
            onCredentials={(rows) => {
              setCredentials(rows);
              setProvisioning(false);
            }}
          />
        </Modal>
      )}
      {view === "home" ? (
        <>
          <Section title="Việc cần xem">
            <div className="panel task-list">
              <div className="list-row">
                <div>
                  <strong>
                    {classes.filter((c) => !c.academic_year_id).length} lớp chưa
                    xác nhận năm học
                  </strong>
                  <small>Rà soát thông tin tổ chức lớp.</small>
                </div>
                <button
                  className="text-button"
                  onClick={() => ctx.navigate("classes")}
                >
                  Xem lớp <ChevronRight size={16} />
                </button>
              </div>
              <div className="list-row">
                <div>
                  <strong>
                    {
                      (m.sources || []).filter(
                        (v: Row) => v.status === "PROCESSING_FAILED",
                      ).length
                    }{" "}
                    nguồn xử lý thất bại
                  </strong>
                  <small>Theo dõi và phối hợp với tổ trưởng chuyên môn.</small>
                </div>
                <button
                  className="text-button"
                  onClick={() => ctx.navigate("sources")}
                >
                  Xem học liệu <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </Section>
          <div className="stat-grid">
            <Stat
              icon={<GraduationCap size={21} />}
              label="Học sinh"
              value={studentCount}
              detail="Tài khoản đang hoạt động"
            />
            <Stat
              icon={<Users size={21} />}
              label="Giáo viên"
              value={teacherCount}
              detail="Có vai trò giảng dạy"
              tone="violet"
            />
            <Stat
              icon={<Building2 size={21} />}
              label="Lớp học"
              value={classes.length}
              detail="Trong danh mục nhà trường"
              tone="green"
            />
            <Stat
              icon={<BookOpen size={21} />}
              label="Môn học"
              value={subjects.length}
              detail={`${sourceReady} môn có nguồn đã xuất bản`}
              tone="amber"
            />
          </div>
          <div className="dashboard-columns">
            <Section title="Sẵn sàng triển khai" eyebrow="THIẾT LẬP & VẬN HÀNH">
              <div className="panel readiness-list">
                {[
                  {
                    title: "Năm học & lớp học",
                    detail: classes.some((c) => !c.academic_year_id)
                      ? "Có lớp chưa xác nhận năm học"
                      : `${years.length} năm học · ${classes.length} lớp`,
                    ready:
                      years.length > 0 &&
                      !classes.some((c) => !c.academic_year_id),
                    page: "classes",
                  },
                  {
                    title: "Tài khoản & phân công",
                    detail: `${assignments.filter((a) => a.role === "TEACHER").length} phân công giảng dạy`,
                    ready: teacherCount > 0 && studentCount > 0,
                    page: "assignments",
                  },
                  {
                    title: "Nguồn tri thức đã duyệt",
                    detail: `${sourceReady}/${subjects.length} môn có nguồn sử dụng được`,
                    ready: sourceReady > 0,
                    page: "sources",
                  },
                  {
                    title: "Kiểm soát chi phí AI",
                    detail: ctx.data.budget?.paused
                      ? "AI đang tạm dừng để rà soát"
                      : "Theo dõi hạn mức và yêu cầu cần đối soát",
                    ready: !!ctx.data.budget && !ctx.data.budget.paused,
                    page: "budget",
                  },
                ].map((r) => (
                  <button
                    className="readiness-row"
                    key={r.title}
                    onClick={() => ctx.navigate(r.page)}
                  >
                    <span className={`step-status ${r.ready ? "ready" : ""}`}>
                      {r.ready ? <Check size={17} /> : <span />}
                    </span>
                    <span>
                      <strong>{r.title}</strong>
                      <small>{r.detail}</small>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                ))}
              </div>
            </Section>
            <Section
              title="Trong phạm vi nhà trường"
              eyebrow="HOẠT ĐỘNG HỌC TẬP"
            >
              <div className="panel activity-summary">
                <div>
                  <ClipboardCheck />
                  <strong>{m.stats?.assessments || 0}</strong>
                  <span>Bài kiểm tra đã tạo</span>
                </div>
                <div>
                  <Activity />
                  <strong>{m.stats?.live_sessions || 0}</strong>
                  <span>Phòng đang kiểm tra</span>
                </div>
                <div>
                  <Route />
                  <strong>{m.stats?.review_paths || 0}</strong>
                  <span>Lộ trình chờ giáo viên duyệt</span>
                </div>
                <p className="muted">
                  Số liệu từ hệ thống; trạng thái chờ duyệt không đồng nghĩa với
                  học sinh yếu.
                </p>
              </div>
            </Section>
          </div>
          <div className="dashboard-columns">
            <Section
              title="Quy mô theo khối"
              action={
                <button
                  className="text-button"
                  onClick={() => ctx.navigate("classes")}
                >
                  Xem lớp học <ArrowRight size={15} />
                </button>
              }
            >
              <div className="panel grade-chart">
                {[6, 7, 8, 9].map((g) => {
                  const count = classes.filter((c) => c.grade === g).length;
                  return (
                    <div className="grade-row" key={g}>
                      <span>Khối {g}</span>
                      <div>
                        <i
                          style={{
                            width: `${classes.length ? (100 * count) / classes.length : 0}%`,
                          }}
                        />
                      </div>
                      <strong>{count} lớp</strong>
                    </div>
                  );
                })}
                <p className="muted">
                  Phân bố lớp đã cấu hình, không phải kết quả học tập.
                </p>
              </div>
            </Section>
            <Section
              title="Hoạt động gần đây"
              action={
                <button
                  className="text-button"
                  onClick={() => ctx.navigate("audit")}
                >
                  Xem nhật ký
                </button>
              }
            >
              <div className="panel timeline">
                {m.audit?.length ? (
                  m.audit.slice(0, 4).map((a: Row) => (
                    <div key={a.id}>
                      <span className="timeline-dot" />
                      <div>
                        <strong>{actionLabels[a.action] || a.action}</strong>
                        <small>
                          {a.actor || "Hệ thống"} ·{" "}
                          {new Date(a.created_at).toLocaleString("vi-VN")}
                        </small>
                      </div>
                    </div>
                  ))
                ) : (
                  <Empty title="Chưa có hoạt động" />
                )}
              </div>
            </Section>
          </div>
        </>
      ) : view === "settings" ? (
        <section className="panel" style={{ maxWidth: 650 }}>
          {error && (
            <p role="alert" className="danger-note">
              {error}
            </p>
          )}
          <h2>Thông tin nhà trường</h2>
          <p className="muted">
            Tên được sử dụng thống nhất trong các không gian làm việc.
          </p>
          <form
            style={{ marginTop: 20 }}
            onSubmit={(e) =>
              submit(e, async (f) => {
                await api("/admin/settings", "POST", { name: f.get("name") });
              })
            }
          >
            <label>
              Tên trường
              <input
                name="name"
                defaultValue={ctx.data.school?.name || ""}
                required
                minLength={2}
                maxLength={100}
              />
            </label>
            <button className="button primary" disabled={busy}>
              Lưu thông tin
            </button>
          </form>
        </section>
      ) : view === "sources" ? (
        <section className="panel">
          <div className="section-heading">
            <h2>Theo dõi xử lý nguồn</h2>
            <Badge tone="blue">Quyền theo dõi</Badge>
          </div>
          <p className="muted">
            Tổ trưởng chuyên môn chịu trách nhiệm kiểm tra và xuất bản nội dung.
          </p>
          <div className="data-table-wrap">
            <ResponsiveTable
              className="data-table"
              sortState={tableSort.sortState}
              onSort={tableSort.onSort}
            >
              <thead>
                <tr>
                  <th>Nguồn học liệu</th>
                  <th>Môn học</th>
                  <th>Trạng thái</th>
                  <th>Thông tin xử lý</th>
                </tr>
              </thead>
              <tbody>
                {m.sources?.map((s: Row) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.title}</strong>
                    </td>
                    <td>
                      {subjects.find((c) => c.code === s.subject)?.name ||
                        s.subject}
                    </td>
                    <td>
                      <Badge
                        tone={
                          s.status === "PROCESSING_FAILED"
                            ? "red"
                            : s.status === "PUBLISHED"
                              ? "green"
                              : "blue"
                        }
                      >
                        {sourceStates[s.status] || s.status}
                      </Badge>
                    </td>
                    <td style={{ whiteSpace: "normal", maxWidth: 300 }}>
                      {s.error || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
          </div>
          {!m.sources?.length && <Empty title="Chưa có nguồn được tải lên" />}
        </section>
      ) : view === "budget" ? (
        <section className="panel">
          <BudgetPanel ctx={ctx} />
        </section>
      ) : view === "audit" ? (
        <section className="panel">
          <div className="section-heading">
            <h2>Nhật ký quản trị</h2>
            <Badge tone="blue">100 hoạt động gần nhất</Badge>
          </div>
          <div className="data-table-wrap">
            <ResponsiveTable className="data-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người thực hiện</th>
                  <th>Hoạt động</th>
                  <th>Đối tượng</th>
                </tr>
              </thead>
              <tbody>
                {m.audit?.map((a: Row) => (
                  <tr key={a.id}>
                    <td>{new Date(a.created_at).toLocaleString("vi-VN")}</td>
                    <td>{a.actor || "Hệ thống"}</td>
                    <td>{actionLabels[a.action] || a.action}</td>
                    <td className="identifier">{a.entity_id}</td>
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
          </div>
          {!m.audit?.length && <Empty title="Chưa có nhật ký" />}
        </section>
      ) : (
        <section className="panel directory-panel">
          <div className="directory-toolbar">
            <label className="search-field">
              <Search size={17} />
              <input
                type="search"
                aria-label="Tìm kiếm danh sách"
                placeholder={`Tìm ${names[view]?.toLowerCase()}…`}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            {["users", "assignments", "classes"].includes(view) && (
              <select
                aria-label="Lọc danh sách"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">
                  Tất cả{" "}
                  {view === "users"
                    ? "vai trò"
                    : view === "classes"
                      ? "khối"
                      : "môn học"}
                </option>
                {view === "users"
                  ? Object.entries(roles).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))
                  : view === "classes"
                    ? [6, 7, 8, 9].map((g) => (
                        <option key={g} value={g}>
                          Khối {g}
                        </option>
                      ))
                    : subjects.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name}
                        </option>
                      ))}
              </select>
            )}
            <span className="muted">{rows.length} kết quả</span>
          </div>
          <div className="data-table-wrap">
            <ResponsiveTable className="data-table">
              <thead>
                <tr>
                  {(view === "users"
                    ? ["Tài khoản", "Vai trò", "Trạng thái", ""]
                    : view === "assignments"
                      ? [
                          "Người được phân công",
                          "Vai trò",
                          "Môn học",
                          "Lớp",
                          "",
                        ]
                      : view === "parents"
                        ? ["Phụ huynh", "Học sinh liên kết", ""]
                        : view === "years"
                          ? ["Năm học", "Bắt đầu", "Kết thúc", ""]
                          : view === "classes"
                            ? ["Lớp học", "Khối", "Năm học", "Học sinh", ""]
                            : ["Môn học", "Mã môn", "Học liệu", ""]
                  ).map((h, i) => (
                    <th key={i}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableSort.rows
                  .slice((page - 1) * 12, page * 12)
                  .map((r, i) => (
                    <tr key={r.id || `${r.code || r.user_id}-${i}`}>
                      {view === "parents" ? (
                        <>
                          <td>
                            <strong>{r.parent_name}</strong>
                            <small> · @{r.parent_username}</small>
                          </td>
                          <td>
                            {r.student_name} ·{" "}
                            {r.student_code || r.student_username}
                          </td>
                          <td>
                            <button
                              className="text-button"
                              onClick={() => {
                                setError("");
                                setEditing({ mode: "unlink", ...r });
                              }}
                            >
                              Gỡ liên kết
                            </button>
                          </td>
                        </>
                      ) : view === "users" ? (
                        <>
                          <td>
                            <div className="person-cell">
                              <span className="avatar">
                                {r.name.slice(0, 1)}
                              </span>
                              <span>
                                <strong>{r.name}</strong>
                                <small>@{r.username}</small>
                              </span>
                            </div>
                          </td>
                          <td>
                            {[...new Set<string>(r.roles)].map((k) => (
                              <Badge key={k} tone="blue">
                                {roles[k] || k}
                              </Badge>
                            ))}
                          </td>
                          <td>
                            <Badge tone={r.active ? "green" : "red"}>
                              {r.active ? "Hoạt động" : "Tạm khóa"}
                            </Badge>
                          </td>
                          <td>
                            <button
                              className="text-button"
                              onClick={() => {
                                setError("");
                                setEditing({ mode: "detail", id: r.id });
                              }}
                            >
                              Chi tiết <ChevronRight size={15} />
                            </button>
                          </td>
                        </>
                      ) : view === "assignments" ? (
                        <>
                          <td>
                            <strong>{r.user_name}</strong>
                          </td>
                          <td>{roles[r.role]}</td>
                          <td>
                            {r.subject_name ||
                              r.subject ||
                              (r.role === "STUDENT"
                                ? "Chưa cấu hình chương trình"
                                : "—")}
                          </td>
                          <td>{r.class_name || "Toàn trường"}</td>
                          <td>
                            {["TEACHER", "SUBJECT_HEAD"].includes(r.role) && (
                              <button
                                className="text-button"
                                onClick={() => {
                                  setError("");
                                  setEditing({ mode: "remove", ...r });
                                }}
                              >
                                Gỡ phân công
                              </button>
                            )}
                          </td>
                        </>
                      ) : (
                        <>
                          <td>
                            <strong>{r.name}</strong>
                            {view === "classes" && (
                              <small className="muted">
                                {" "}
                                · Chủ nhiệm:{" "}
                                {r.homeroom_teacher_name || "Chưa phân công"}
                              </small>
                            )}
                          </td>
                          {view === "years" ? (
                            <>
                              <td>{String(r.start_date).slice(0, 10)}</td>
                              <td>{String(r.end_date).slice(0, 10)}</td>
                            </>
                          ) : view === "classes" ? (
                            <>
                              <td>Khối {r.grade}</td>
                              <td>{r.year_name || "Chưa xác nhận"}</td>
                              <td>{r.student_count || 0}</td>
                            </>
                          ) : (
                            <>
                              <td>
                                <Badge tone="blue">{r.code}</Badge>
                              </td>
                              <td>
                                <Badge
                                  tone={
                                    Number(r.published_count) > 0
                                      ? "green"
                                      : "amber"
                                  }
                                >
                                  {Number(r.published_count) > 0
                                    ? "Đã có nguồn xuất bản"
                                    : "Chưa có nguồn xuất bản"}
                                </Badge>
                              </td>
                            </>
                          )}
                          <td>
                            <button
                              className="text-button"
                              onClick={() => {
                                setError("");
                                setEditing({ mode: view, ...r });
                              }}
                            >
                              Chỉnh sửa
                            </button>
                            {view === "classes" && (
                              <button
                                className="text-button"
                                onClick={() => {
                                  setError("");
                                  setEditing({ ...r, mode: "homeroom" });
                                }}
                              >
                                Chủ nhiệm
                              </button>
                            )}
                            {view === "classes" && (
                              <button
                                className="text-button"
                                onClick={() => {
                                  setError("");
                                  setEditing({ mode: "curriculum", ...r });
                                }}
                              >
                                Chương trình môn học
                              </button>
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
              </tbody>
            </ResponsiveTable>
          </div>
          {!rows.length && (
            <Empty
              title={
                search || filter
                  ? "Không tìm thấy kết quả"
                  : "Danh mục đang trống"
              }
            >
              {search || filter
                ? "Thử từ khóa khác hoặc bỏ bộ lọc."
                : "Bắt đầu bằng thao tác thêm ở góc trên."}
            </Empty>
          )}
          <div className="table-footer">
            <span>
              Trang {page}/{Math.max(1, Math.ceil(rows.length / 12))}
            </span>
            <div>
              <button
                className="button secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Trước
              </button>
              <button
                className="button secondary"
                disabled={page * 12 >= rows.length}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </button>
            </div>
          </div>
        </section>
      )}
      {editing && (
        <Modal
          busy={busy}
          title={
            editing.mode === "users"
              ? "Thêm tài khoản nhân sự"
              : editing.mode === "homeroom"
                ? `Chủ nhiệm · ${editing.name}`
                : editing.mode === "curriculum"
                  ? `Chương trình · ${editing.name}`
                  : editing.mode === "detail"
                    ? "Hồ sơ tài khoản"
                    : ["remove", "unlink"].includes(editing.mode)
                      ? "Xác nhận gỡ phân công"
                      : `${editing.id || editing.code ? "Chỉnh sửa" : "Thêm"} ${names[editing.mode]?.toLowerCase() || "phân công"}`
          }
          close={() => setEditing(null)}
        >
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {editing.mode === "homeroom" ? (
            <form
              onSubmit={(e) =>
                submit(e, async (f) => {
                  await api(`/admin/classes/${editing.id}/homeroom`, "PUT", {
                    teacherId: f.get("teacherId"),
                  });
                })
              }
            >
              <label>
                Giáo viên chủ nhiệm
                <select
                  name="teacherId"
                  defaultValue={editing.homeroom_teacher_id || ""}
                >
                  <option value="">Chưa phân công</option>
                  {users
                    .filter(
                      (u) =>
                        u.active &&
                        assignments.some(
                          (a) =>
                            a.user_id === u.id &&
                            a.role === "TEACHER" &&
                            a.class_id === editing.id,
                        ),
                    )
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} · @{u.username}
                      </option>
                    ))}
                </select>
              </label>
              <p className="muted">
                Chọn giáo viên đang dạy lớp. Mỗi giáo viên chủ nhiệm một lớp
                trong cùng năm học.
              </p>
              <button className="button primary" disabled={busy}>
                Lưu phân công
              </button>
            </form>
          ) : selectedUser ? (
            <div className="stack">
              <div className="person-cell">
                <span className="avatar">{selectedUser.name.slice(0, 1)}</span>
                <div>
                  <h3>{selectedUser.name}</h3>
                  <p className="muted">@{selectedUser.username}</p>
                </div>
              </div>
              <Section title="Vai trò & phạm vi">
                {assignments
                  .filter((a) => a.user_id === selectedUser.id)
                  .map((a, i) => (
                    <div className="list-row" key={i}>
                      <Badge tone="blue">{roles[a.role]}</Badge>
                      <span>
                        {a.subject_name || a.subject || "Vai trò trường"}
                        {a.class_name ? ` · ${a.class_name}` : ""}
                      </span>
                    </div>
                  ))}
              </Section>
              <form
                onSubmit={(e) =>
                  submit(e, async (f) => {
                    await api(`/admin/users/${selectedUser.id}/name`, "PUT", {
                      name: f.get("name"),
                    });
                  })
                }
              >
                <label>
                  Tên hiển thị
                  <input
                    name="name"
                    defaultValue={selectedUser.name}
                    required
                    minLength={2}
                    maxLength={100}
                  />
                </label>
                <button className="button secondary" disabled={busy}>
                  Cập nhật tên
                </button>
              </form>
              {selectedUser.roles?.includes("PARENT") && (
                <button
                  className="button secondary"
                  onClick={() => ctx.navigate("parents")}
                >
                  Quản lý liên kết với học sinh <ArrowRight size={16} />
                </button>
              )}
              <p className="muted">
                Thay đổi phân công hoặc trạng thái sẽ thu hồi các phiên đăng
                nhập hiện tại.
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (ctx.preview) {
                    ctx.notify("Preview không cấp mật khẩu.", "info");
                    return;
                  }
                  setBusy(true);
                  try {
                    setCredentials([
                      await api(
                        `/admin/users/${selectedUser.id}/reset-password`,
                        "POST",
                        {},
                      ),
                    ]);
                    setEditing(null);
                    await ctx.reload();
                  } catch (err) {
                    setError((err as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <label className="confirmation-label">
                  <input type="checkbox" required />
                  Tôi đã xác minh đúng người yêu cầu và cần cấp lại mật khẩu tạm
                  riêng.
                </label>
                <button
                  className="button secondary"
                  disabled={
                    busy ||
                    selectedUser.id === ctx.user.id ||
                    !selectedUser.active
                  }
                >
                  Cấp lại mật khẩu tạm
                </button>
              </form>
              <form
                onSubmit={(e) =>
                  submit(e, async () => {
                    await api(`/admin/users/${selectedUser.id}/status`, "PUT", {
                      active: !selectedUser.active,
                    });
                  })
                }
              >
                <label className="confirmation-label">
                  <input type="checkbox" required />
                  Tôi xác nhận {selectedUser.active ? "tạm khóa" : "mở lại"} tài
                  khoản này.
                </label>
                <button
                  className="button secondary"
                  disabled={busy || selectedUser.id === ctx.user.id}
                >
                  {selectedUser.active
                    ? "Tạm khóa tài khoản"
                    : "Mở lại tài khoản"}
                </button>
              </form>
            </div>
          ) : editing.mode === "parents" ? (
            <form
              onSubmit={(e) =>
                submit(e, async (f) => {
                  await api("/admin/parent-links", "POST", {
                    ...Object.fromEntries(f.entries()),
                    remove: false,
                  });
                })
              }
            >
              <SearchSelect
                label="Phụ huynh"
                name="parentId"
                options={active
                  .filter((u) => u.roles?.includes("PARENT"))
                  .map((u) => ({
                    value: u.id,
                    label: `${u.name} · @${u.username}`,
                  }))}
              />
              <SearchSelect
                label="Học sinh"
                name="studentId"
                options={active
                  .filter((u) => u.roles?.includes("STUDENT"))
                  .map((u) => ({
                    value: u.id,
                    label: `${u.name} · ${u.student_code || u.username} · ${u.cohort_name || ""}`,
                  }))}
              />
              <p className="muted">
                Phụ huynh chỉ xem dữ liệu được phép chia sẻ của học sinh được
                liên kết. Phiên đăng nhập cũ của phụ huynh sẽ được thu hồi.
              </p>
              <label className="confirmation-label">
                <input type="checkbox" required />
                Tôi đã xác minh đúng quan hệ phụ huynh–học sinh.
              </label>
              <button className="button primary" disabled={busy}>
                Lưu liên kết
              </button>
            </form>
          ) : editing.mode === "unlink" ? (
            <form
              onSubmit={(e) =>
                submit(e, async () => {
                  await api("/admin/parent-links", "POST", {
                    parentId: editing.parent_id,
                    studentId: editing.student_id,
                    remove: true,
                  });
                })
              }
            >
              <p>
                Gỡ liên kết giữa <strong>{editing.parent_name}</strong> và{" "}
                <strong>{editing.student_name}</strong>?
              </p>
              <p className="muted">
                Phụ huynh sẽ không còn quyền xem dữ liệu của học sinh này qua
                liên kết đã gỡ.
              </p>
              <button className="button primary" disabled={busy}>
                Xác nhận gỡ liên kết
              </button>
            </form>
          ) : editing.mode === "remove" ? (
            <form
              onSubmit={(e) =>
                submit(e, async () => {
                  await api("/admin/assignments/remove", "POST", {
                    userId: editing.user_id,
                    role: editing.role,
                    subject: editing.subject,
                    classId: editing.class_id,
                  });
                })
              }
            >
              <p>
                Gỡ {roles[editing.role]} của{" "}
                <strong>{editing.user_name}</strong> tại {editing.class_name} ·{" "}
                {editing.subject_name || editing.subject}?
              </p>
              <p className="muted">
                Quyền truy cập sẽ thay đổi và phiên đăng nhập hiện tại bị thu
                hồi.
              </p>
              <button className="button primary" disabled={busy}>
                Xác nhận gỡ
              </button>
            </form>
          ) : editing.mode === "curriculum" ? (
            <form
              onSubmit={(e) =>
                submit(e, async (f) => {
                  await api(`/admin/classes/${editing.id}/subjects`, "PUT", {
                    subjects: f.getAll("subjects"),
                  });
                })
              }
            >
              <p>
                Chọn các môn thực sự tổ chức ở lớp này. Học sinh trong lớp tự có
                quyền học theo chương trình này; không chọn môn khi nhập học.
              </p>
              <div className="curriculum-options">
                {subjects.map((s) => (
                  <label className="confirmation-label" key={s.code}>
                    <input
                      type="checkbox"
                      name="subjects"
                      value={s.code}
                      defaultChecked={m.class_subjects?.some(
                        (cs: Row) =>
                          cs.class_id === editing.id && cs.subject === s.code,
                      )}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
              <p className="muted">
                Để bỏ một môn, gỡ phân công giáo viên của môn đó và kết thúc
                phòng kiểm tra đang mở trước.
              </p>
              <button className="button" disabled={busy}>
                Lưu chương trình lớp
              </button>
            </form>
          ) : editing.mode === "assignments" ? (
            <form
              onSubmit={(e) =>
                submit(e, async (f) => {
                  await api(
                    "/admin/assignments/add",
                    "POST",
                    Object.fromEntries(f.entries()),
                  );
                })
              }
            >
              <SearchSelect
                label="Tài khoản"
                name="userId"
                options={active.map((u) => ({
                  value: u.id,
                  label: `${u.name} · @${u.username}`,
                }))}
              />
              <label>
                Vai trò
                <select
                  name="role"
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value)}
                >
                  <option value="TEACHER">Giáo viên</option>
                  <option value="SUBJECT_HEAD">Tổ trưởng chuyên môn</option>
                </select>
              </label>
              <ScopeFields
                classes={classes}
                subjects={subjects}
                subjectOnly={staffRole === "SUBJECT_HEAD"}
                curriculum={m.class_subjects || []}
              />
              <p className="muted">
                Chỉ cấp quyền trong phạm vi đã chọn. Phiên đăng nhập cũ sẽ bị
                thu hồi.
              </p>
              <button className="button primary" disabled={busy}>
                Lưu phân công
              </button>
            </form>
          ) : editing.mode === "users" ? (
            <form
              onSubmit={(e) =>
                submit(e, async (f) => {
                  await api("/users", "POST", Object.fromEntries(f.entries()));
                })
              }
            >
              <div className="form-two">
                <label>
                  Họ tên
                  <input name="name" required minLength={2} maxLength={100} />
                </label>
                <label>
                  Tên đăng nhập
                  <input
                    name="username"
                    required
                    minLength={3}
                    maxLength={80}
                    autoComplete="off"
                  />
                </label>
              </div>
              <label>
                Mật khẩu ban đầu
                <input
                  type="password"
                  name="password"
                  required
                  minLength={12}
                  maxLength={72}
                  autoComplete="new-password"
                />
                <small className="muted">
                  12–72 ký tự; chuyển thông tin đăng nhập qua kênh riêng.
                </small>
              </label>
              <label>
                Vai trò
                <select
                  name="role"
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value)}
                >
                  {Object.entries(roles)
                    .filter(([k]) => k !== "STUDENT" && k !== "PARENT")
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </select>
              </label>
              <p className="muted">
                Học sinh được cấp tại Khóa & nhập học; phụ huynh được cấp tại
                Liên kết phụ huynh. Mỗi tài khoản mới phải đổi mật khẩu lần đầu.
              </p>
              {staffRole !== "ADMIN" && (
                <ScopeFields
                  classes={classes}
                  subjects={subjects}
                  subjectOnly={staffRole === "SUBJECT_HEAD"}
                  curriculum={m.class_subjects || []}
                />
              )}
              <button className="button primary" disabled={busy}>
                Tạo tài khoản
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) =>
                submit(e, async (f) => {
                  const body: Row = Object.fromEntries(f.entries());
                  if (body.grade) body.grade = Number(body.grade);
                  await api(
                    `/admin/${editing.mode}${editing.id || editing.code ? `/${editing.id || editing.code}` : ""}`,
                    editing.id || editing.code ? "PUT" : "POST",
                    body,
                  );
                })
              }
            >
              <label>
                Tên {names[editing.mode]?.toLowerCase()}
                <input
                  name="name"
                  defaultValue={editing.name || ""}
                  required
                  minLength={2}
                  maxLength={100}
                />
              </label>
              {editing.mode === "years" ? (
                <div className="form-two">
                  <label>
                    Ngày bắt đầu
                    <input
                      name="startDate"
                      type="date"
                      required
                      defaultValue={editing.start_date?.slice(0, 10) || ""}
                    />
                  </label>
                  <label>
                    Ngày kết thúc
                    <input
                      name="endDate"
                      type="date"
                      required
                      defaultValue={editing.end_date?.slice(0, 10) || ""}
                    />
                  </label>
                </div>
              ) : editing.mode === "classes" ? (
                <div className="form-two">
                  <label>
                    Khối
                    <select name="grade" defaultValue={editing.grade || 6}>
                      {[6, 7, 8, 9].map((g) => (
                        <option key={g} value={g}>
                          Khối {g}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Năm học
                    <select
                      name="yearId"
                      defaultValue={editing.academic_year_id || ""}
                      required
                    >
                      <option value="">Chọn năm học</option>
                      {years.map((y) => (
                        <option key={y.id} value={y.id}>
                          {y.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ) : (
                <>
                  <label>
                    Mã môn
                    <input
                      name="code"
                      defaultValue={editing.code || ""}
                      readOnly={!!editing.code}
                      pattern="[A-Z][A-Z0-9_]{1,19}"
                      required
                      placeholder="VD: TOAN"
                    />
                    <small className="muted">
                      Mã cố định, dùng để liên kết phân công và học liệu.
                    </small>
                  </label>
                </>
              )}
              <button className="button primary" disabled={busy}>
                {busy ? "Đang lưu…" : "Lưu thay đổi"}
              </button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
function ScopeFields({
  classes,
  subjects,
  subjectOnly = false,
  curriculum,
}: {
  classes: Row[];
  subjects: Row[];
  subjectOnly?: boolean;
  curriculum: Row[];
}) {
  const [subject, setSubject] = useState("");
  const [classId, setClassId] = useState("");
  return (
    <div className="form-two">
      {!subjectOnly && (
        <label>
          Lớp
          <select
            name="classId"
            required
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setSubject("");
            }}
          >
            <option value="">Chọn lớp</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · Khối {c.grade || 6}
                {c.year_name ? ` · ${c.year_name}` : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Môn học
        <select
          name="subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        >
          <option value="">Chọn môn</option>
          {subjects
            .filter(
              (s) =>
                subjectOnly ||
                curriculum.some(
                  (cs) => cs.class_id === classId && cs.subject === s.code,
                ),
            )
            .map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
        </select>
      </label>
      {!subjectOnly && (
        <p className="muted">
          Môn giảng dạy lấy từ chương trình của lớp đã chọn.
        </p>
      )}
    </div>
  );
}

export function SubjectDirectory({
  ctx,
  staff = false,
}: {
  ctx: Context;
  staff?: boolean;
}) {
  const [search, setSearch] = useState(""),
    [selected, setSelected] = useState<Row | null>(null);
  const subjects: Row[] = (ctx.data.subjects || []).filter(
    (s: Row) =>
      s.name.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")) &&
      (!staff ||
        ctx.user.assignments.some(
          (a) => a.role === "TEACHER" && a.subject === s.code,
        )),
  );
  return (
    <>
      <h1 className="sr-only">Môn học của em</h1>
      <div className="subject-toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm môn học"
            placeholder="Tìm môn học…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <Badge tone="blue">
          {ctx.data.classes?.map((c: Row) => c.name).join(", ") ||
            "Chương trình nhà trường"}
        </Badge>
      </div>
      <div className="subject-grid">
        {subjects.map((s, i) => {
          const enabled = ctx.user.assignments.some(
            (a) =>
              a.subject === s.code &&
              ["STUDENT", "TEACHER", "SUBJECT_HEAD"].includes(a.role),
          );
          const lessons = (ctx.data.lessons || []).filter(
            (l: Row) => (l.subject || ctx.data.subject?.code) === s.code,
          );
          return (
            <button
              className={`subject-card subject-tone-${i % 4}`}
              key={s.code}
              onClick={() =>
                enabled ? ctx.selectSubject?.(s.code) : setSelected(s)
              }
            >
              <div className="subject-card-top">
                <span className="subject-symbol">
                  <BookOpen size={26} />
                </span>
                <ChevronRight size={19} />
              </div>
              <small>CHƯƠNG TRÌNH NHÀ TRƯỜNG</small>
              <h2>{s.name}</h2>
              <p>
                {enabled && s.code === ctx.data.subject?.code
                  ? `${lessons.length} bài học · ${lessons.filter((l: Row) => l.completed).length} đã hoàn thành`
                  : enabled
                    ? "Mở để xem chương trình được phân công"
                    : "Chưa có nội dung học tập khả dụng"}
              </p>
              <div className="subject-card-bottom">
                <Badge tone={enabled && s.published_count ? "green" : "blue"}>
                  {enabled ? "Mở chương trình" : "Xem thông tin"}
                </Badge>
                <span>{s.code}</span>
              </div>
            </button>
          );
        })}
      </div>
      {!subjects.length && <Empty title="Chưa tìm thấy môn học" />}
      {selected && (
        <Modal title={selected.name} close={() => setSelected(null)}>
          <Empty title="Chương trình chưa được mở">
            Nhà trường đã cấu hình môn học này. Học liệu và quyền học tập sẽ
            được mở sau khi hoàn thành phân công, xử lý và phê duyệt nguồn.
          </Empty>
        </Modal>
      )}
    </>
  );
}

export function StaffOverview({
  ctx,
  head = false,
}: {
  ctx: Context;
  head?: boolean;
}) {
  const d = ctx.data;
  const [sources, setSources] = useState<Row[] | null>(
    ctx.preview ? d.knowledge || [] : null,
  );
  useEffect(() => {
    if (!head || ctx.preview) return;
    let current = true;
    api<Row[]>("/knowledge")
      .then((rows) => {
        if (current) setSources(rows);
      })
      .catch((e) => {
        if (current) ctx.notify(e.message);
      });
    return () => {
      current = false;
    };
  }, [head, ctx.preview]);
  const pending = (sources || []).filter((s) =>
    ["SUBMITTED", "READY_FOR_REVIEW", "PROCESSING_FAILED"].includes(s.status),
  );
  const sessions = (d.sessions || []).filter((s: Row) =>
    ["WAITING_ROOM", "IN_PROGRESS"].includes(s.state),
  );
  const drafts = (d.assessments || []).filter((a: Row) => a.status === "DRAFT");
  return (
    <>
      <PageTitle
        title={head ? "Công việc học liệu" : "Tổng quan lớp"}
        action={
          <button
            className="button primary"
            onClick={() => ctx.navigate(head ? "knowledge" : "test-plans")}
          >
            {head ? "Mở quản lý nguồn" : "Quản lý kiểm tra"}
            <ArrowRight size={16} />
          </button>
        }
      />
      <Section title="Việc cần xem">
        <div className="panel task-list">
          {head ? (
            <>
              {sources === null ? (
                <p className="muted">Đang tải trạng thái học liệu…</p>
              ) : pending.length ? (
                pending.slice(0, 6).map((s) => (
                  <div className="list-row" key={s.id}>
                    <div>
                      <strong>{s.title}</strong>
                      <small>{sourceStates[s.status]}</small>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => ctx.navigate("knowledge")}
                    >
                      Xem nguồn <ChevronRight size={16} />
                    </button>
                  </div>
                ))
              ) : (
                <p className="muted">
                  Không có nguồn chờ kiểm tra hoặc xử lý thất bại trong phạm vi
                  đang xem.
                </p>
              )}
            </>
          ) : (
            <>
              {sessions.map((s: Row) => (
                <div className="list-row" key={s.id}>
                  <div>
                    <strong>{s.title}</strong>
                    <small>
                      {s.state === "IN_PROGRESS"
                        ? "Đang kiểm tra"
                        : "Phòng chờ"}{" "}
                      · Mã {s.join_code}
                    </small>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => ctx.navigate("test-room", s.id)}
                  >
                    Mở phòng <ChevronRight size={16} />
                  </button>
                </div>
              ))}
              {drafts.length > 0 && (
                <div className="list-row">
                  <div>
                    <strong>{drafts.length} bài kiểm tra đang soạn</strong>
                    <small>Rà soát nội dung trước khi xuất bản.</small>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => ctx.navigate("teacher")}
                  >
                    Xem bản nháp <ChevronRight size={16} />
                  </button>
                </div>
              )}
              {!sessions.length && !drafts.length && (
                <p className="muted">
                  Chưa có phòng đang mở hoặc đề nháp cần tiếp tục.
                </p>
              )}
              <div className="list-row">
                <div>
                  <strong>Học sinh & lộ trình</strong>
                  <small>Xem kết quả và duyệt hỗ trợ theo từng học sinh.</small>
                </div>
                <button
                  className="text-button"
                  onClick={() => ctx.navigate("students")}
                >
                  Xem học sinh <ChevronRight size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      </Section>
      <div className="metrics compact-metrics">
        <div className="metric">
          <span>{head ? "Phiên bản học liệu" : "Lớp được phân công"}</span>
          <strong>
            {head ? (sources?.length ?? "—") : d.classes?.length || 0}
          </strong>
        </div>
        <div className="metric">
          <span>{head ? "Đã xuất bản" : "Học sinh"}</span>
          <strong>
            {head
              ? (sources?.filter((s) => s.status === "PUBLISHED").length ?? "—")
              : d.students?.length || 0}
          </strong>
        </div>
        <div className="metric">
          <span>Bài học</span>
          <strong>{d.lessons?.length || 0}</strong>
        </div>
      </div>
      <Section title={head ? "Chương trình môn học" : "Các lớp được phân công"}>
        <div className="panel">
          {head ? (
            <div className="list-row">
              <div>
                <strong>
                  {d.subject?.name || "Chương trình được phân công"}
                </strong>
                <small>Tổ chức bài học và đơn vị kiến thức.</small>
              </div>
              <button
                className="text-button"
                onClick={() => ctx.navigate("curriculum")}
              >
                Mở chương trình <ChevronRight size={16} />
              </button>
            </div>
          ) : d.classes?.length ? (
            d.classes.map((c: Row) => (
              <div className="list-row" key={c.id}>
                <strong>Lớp {c.name}</strong>
                <button
                  className="text-button"
                  onClick={() => ctx.navigate("students")}
                >
                  Xem học sinh <ChevronRight size={16} />
                </button>
              </div>
            ))
          ) : (
            <Empty title="Chưa có lớp được phân công" />
          )}
        </div>
      </Section>
    </>
  );
}
