import { useTableSort } from "../../../shared/table/tableSort";
import { useState, type FormEvent } from "react";
import { UserRound, BookOpen, Plus } from "lucide-react";
import type { Row } from "../../../shared/api/api";
import { Badge, Empty, ResponsiveTable } from "../../../shared/ui/components";
import { Pagination } from "../../../shared/ui/Pagination";
import { cohortReadOnly, yearReadOnly } from "./setupAdmission";

const enrollmentFor = (data: Row, id: string) =>
  data.enrollments
    .filter((e: Row) => e.student_id === id && !e.ended_at)
    .at(-1);
export function canIssueAccount(data: Row, profile: Row) {
  const enrollment = enrollmentFor(data, profile.id);
  return (
    !profile.credentialsIssued &&
    !!enrollment &&
    !yearReadOnly(data.years.find((y: Row) => y.id === enrollment.year_id))
  );
}
export function hasPublishedSource(data: Row, subject: string, grade: string) {
  return (data.sources || []).some(
    (source: Row) =>
      source.subject === subject &&
      String(source.grade) === grade &&
      source.status === "PUBLISHED",
  );
}
function accountLabel(user: Row | undefined, issued = true) {
  return !issued
    ? "Chưa cấp"
    : user?.active === false
      ? "Đã khóa"
      : user?.mustChangePassword
        ? "Chờ đổi mật khẩu"
        : "Đã kích hoạt";
}

export function StudentManagement({
  data,
  busy,
  initialTab = "students",
  detail,
  parent,
  reset,
  issue,
  openCohorts,
  handover,
}: {
  data: Row;
  busy: boolean;
  initialTab?: string;
  detail: (p: Row) => void;
  parent: () => void;
  reset: (p: Row) => void;
  issue: (ids: string[]) => Promise<boolean>;
  openCohorts: () => void;
  handover?: (profiles: Row[]) => void;
}) {
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState("");
  const [cohort, setCohort] = useState("");
  const [classId, setClass] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const classFor = (p: Row) => enrollmentFor(data, p.id)?.class_id || "";
  const inScope = (p: Row) =>
    (!cohort || p.cohortId === cohort) && (!classId || classFor(p) === classId);
  const profiles: Row[] = data.profiles.filter(
    (p: Row) =>
      inScope(p) &&
      (tab !== "issue" || !p.credentialsIssued) &&
      `${p.name} ${p.student_code} ${p.username}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const parents: Row[] = data.users
    .filter((u: Row) => u.roles.includes("PARENT"))
    .map((u: Row) => ({
      ...u,
      children: data.profiles.filter((p: Row) =>
        data.parentLinks.some(
          (l: Row) => l.parent_id === u.id && l.student_id === p.id,
        ),
      ),
    }))
    .filter(
      (u: Row) =>
        ((!cohort && !classId) || u.children.some(inScope)) &&
        `${u.name} ${u.username} ${u.phone || ""} ${u.children.map((p: Row) => p.name).join(" ")}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    );
  const tableSort = useTableSort<Row>(
    tab === "parents" ? parents : profiles,
    (p) =>
      tab === "parents"
        ? [
            p.name,
            p.phone,
            p.children.map((c: Row) => c.name).join(" "),
            p.username,
          ]
        : [
            ...(tab === "issue" ? [""] : []),
            p.name,
            p.dob,
            `${p.cohort_name} ${enrollmentFor(data, p.id)?.class_name || ""}`,
            accountLabel(
              data.users.find((u: Row) => u.id === p.id),
              p.credentialsIssued,
            ),
          ],
    () => setPage(1),
  );
  const rows = tableSort.rows;
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / 10)));
  const visible = rows.slice((currentPage - 1) * 10, currentPage * 10);
  const eligible = visible.filter((p: Row) => canIssueAccount(data, p));
  function changeTab(next: string) {
    tableSort.reset();
    setTab(next);
    setPage(1);
    setSearch("");
    setSelected([]);
  }
  function toggle(ids: string[], checked: boolean) {
    setSelected((old) =>
      checked
        ? [...new Set([...old, ...ids])]
        : old.filter((id) => !ids.includes(id)),
    );
  }
  return (
    <div className="student-management">
      <div className="management-heading">
        <div className="workspace-tabs" aria-label="Quản lý học sinh">
          {[
            ["students", "Học sinh"],
            ["parents", "Phụ huynh"],
            ["issue", "Cấp tài khoản"],
          ].map(([id, label]) => (
            <button
              key={id}
              aria-pressed={tab === id}
              onClick={() => changeTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          className="button secondary"
          onClick={tab === "parents" ? parent : openCohorts}
        >
          {tab === "parents" ? "Thêm phụ huynh" : "Nhập hồ sơ theo khóa"}
        </button>
      </div>
      <section className="panel management-panel">
        <div className="management-filters">
          <label className="management-search">
            <span className="sr-only">
              {tab === "parents" ? "Tìm phụ huynh" : "Tìm học sinh"}
            </span>
            <input
              type="search"
              aria-label={tab === "parents" ? "Tìm phụ huynh" : "Tìm học sinh"}
              placeholder={
                tab === "parents"
                  ? "Tên, số điện thoại, tên con…"
                  : "Tìm tên, mã hoặc tên đăng nhập…"
              }
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <select
            aria-label="Lọc theo khóa"
            value={cohort}
            onChange={(e) => {
              setCohort(e.target.value);
              setPage(1);
              setSelected([]);
            }}
          >
            <option value="">Tất cả khóa</option>
            {data.cohorts.map((c: Row) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc theo lớp"
            value={classId}
            onChange={(e) => {
              setClass(e.target.value);
              setPage(1);
              setSelected([]);
            }}
          >
            <option value="">Tất cả lớp</option>
            {data.classes
              .filter((c: Row) =>
                data.enrollments.some(
                  (e: Row) => e.class_id === c.id && !e.ended_at,
                ),
              )
              .map((c: Row) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>
        {tab === "issue" && handover && (
          <div className="management-heading">
            <button
              className="button secondary"
              disabled={
                !data.profiles.some(
                  (profile: Row) =>
                    profile.credentialsIssued &&
                    inScope(profile) &&
                    `${profile.name} ${profile.student_code} ${profile.username}`
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                )
              }
              onClick={() =>
                handover(
                  data.profiles.filter(
                    (profile: Row) =>
                      profile.credentialsIssued &&
                      inScope(profile) &&
                      `${profile.name} ${profile.student_code} ${profile.username}`
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  ),
                )
              }
            >
              Xem / Xuất tài khoản đã cấp
            </button>
          </div>
        )}
        {tab === "issue" && (
          <div className="management-selection">
            <span>
              {selected.length
                ? `${selected.length} học sinh đã chọn`
                : `${profiles.length} học sinh chưa cấp tài khoản`}
            </span>
            <button
              className="text-button"
              disabled={!selected.length}
              onClick={() => setSelected([])}
            >
              Bỏ chọn
            </button>
            <button
              className="button primary"
              disabled={busy || !selected.length}
              onClick={async () => {
                if (await issue(selected)) setSelected([]);
              }}
            >
              Cấp tài khoản ({selected.length})
            </button>
          </div>
        )}
        <div className="table-scroll">
          <ResponsiveTable
            sortState={tableSort.sortState}
            onSort={tableSort.onSort}
          >
            <thead>
              <tr>
                {tab === "issue" && (
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Chọn học sinh đủ điều kiện trang hiện tại"
                      checked={
                        eligible.length > 0 &&
                        eligible.every((p) => selected.includes(p.id))
                      }
                      disabled={!eligible.length || busy}
                      onChange={(e) =>
                        toggle(
                          eligible.map((p) => p.id),
                          e.target.checked,
                        )
                      }
                    />
                  </th>
                )}
                {tab === "parents" ? (
                  <>
                    <th>Phụ huynh</th>
                    <th>Liên hệ</th>
                    <th>Học sinh liên kết</th>
                    <th>Tài khoản</th>
                  </>
                ) : (
                  <>
                    <th>Học sinh</th>
                    <th>Ngày sinh</th>
                    <th>Khóa / Lớp</th>
                    <th>{tab === "issue" ? "Điều kiện cấp" : "Tài khoản"}</th>
                  </>
                )}
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row: Row) => {
                const user = data.users.find((u: Row) => u.id === row.id);
                return (
                  <tr key={row.id}>
                    {tab === "issue" && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${row.name}`}
                          disabled={busy || !canIssueAccount(data, row)}
                          checked={selected.includes(row.id)}
                          onChange={(e) => toggle([row.id], e.target.checked)}
                        />
                      </td>
                    )}
                    <td>
                      <div className="management-person">
                        <span className="avatar">
                          <UserRound size={20} />
                        </span>
                        <div>
                          <strong>{row.name}</strong>
                          <small>
                            {tab === "parents"
                              ? row.username
                              : row.student_code}
                          </small>
                        </div>
                      </div>
                    </td>
                    {tab === "parents" ? (
                      <>
                        <td>{row.phone || "—"}</td>
                        <td>
                          {row.children.map((p: Row) => (
                            <div key={p.id}>
                              <strong>{p.name}</strong>
                              <small>
                                {p.student_code} · {p.cohort_name}
                              </small>
                            </div>
                          ))}
                          {!row.children.length && "Chưa liên kết"}
                        </td>
                        <td>
                          <Badge tone="blue">{accountLabel(row)}</Badge>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>
                          {row.dob?.split("-").reverse().join("/") || "—"}
                        </td>
                        <td>
                          {row.cohort_name}
                          <small>
                            {enrollmentFor(data, row.id)?.class_name ||
                              "Chưa xếp lớp"}
                          </small>
                        </td>
                        <td>
                          {tab === "issue" ? (
                            <Badge
                              tone={
                                canIssueAccount(data, row) ? "blue" : "amber"
                              }
                            >
                              {canIssueAccount(data, row)
                                ? "Sẵn sàng cấp"
                                : enrollmentFor(data, row.id)
                                  ? "Năm học chỉ xem"
                                  : "Chưa xếp lớp"}
                            </Badge>
                          ) : (
                            <>
                              <Badge
                                tone={row.credentialsIssued ? "blue" : "amber"}
                              >
                                {accountLabel(user, row.credentialsIssued)}
                              </Badge>
                              {row.credentialsIssued && (
                                <small>{row.username}</small>
                              )}
                            </>
                          )}
                        </td>
                      </>
                    )}
                    <td>
                      <button
                        className="text-button"
                        onClick={() =>
                          tab === "parents" ? reset(row) : detail(row)
                        }
                      >
                        {tab === "parents" ? "Đặt lại mật khẩu" : "Chi tiết"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </ResponsiveTable>
        </div>
        {!rows.length && (
          <Empty
            title={
              tab === "issue"
                ? "Không có học sinh chờ cấp tài khoản"
                : tab === "parents"
                  ? "Chưa có phụ huynh phù hợp"
                  : "Chưa có học sinh phù hợp"
            }
          />
        )}
        <Pagination
          page={currentPage}
          total={rows.length}
          size={10}
          change={setPage}
        />
      </section>
    </div>
  );
}

export function CohortWorkspace({
  data,
  activeId,
  select,
  intake,
  detail,
  close,
}: {
  data: Row;
  activeId: string;
  select: (id: string) => void;
  intake: () => void;
  detail: (p: Row) => void;
  close: () => void;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const cohort =
    data.cohorts.find((c: Row) => c.id === activeId) || data.cohorts.at(-1);
  const readonly = cohortReadOnly(cohort, data.years);
  const cohortRows: Row[] = data.profiles.filter(
    (p: Row) =>
      p.cohortId === cohort?.id &&
      `${p.name} ${p.student_code}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const tableSort = useTableSort<Row>(
    cohortRows,
    (p) => [
      p.name,
      p.student_code,
      p.dob,
      `${p.guardianName || ""} ${p.guardianPhone || ""}`,
    ],
    () => setPage(1),
  );
  const rows = tableSort.rows;
  if (!cohort) return <Empty title="Chưa có khóa học sinh" />;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 10)));
  return (
    <section className="panel management-panel">
      <div className="cohort-toolbar">
        <label>
          Khóa học sinh
          <select
            value={cohort.id}
            onChange={(e) => {
              select(e.target.value);
              setPage(1);
              setSearch("");
            }}
          >
            {data.cohorts.map((c: Row) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.entry_year}
              </option>
            ))}
          </select>
        </label>
        <Badge tone={readonly ? "blue" : "green"}>
          {readonly ? "Đã đóng tiếp nhận · chỉ xem" : "Đang tiếp nhận"}
        </Badge>
        <span>
          {data.profiles.filter((p: Row) => p.cohortId === cohort.id).length}{" "}
          học sinh
        </span>
        <button className="button primary" disabled={readonly} onClick={intake}>
          <Plus size={17} /> Nhập hồ sơ
        </button>
        {!readonly && (
          <button className="text-button" onClick={close}>
            Đóng tiếp nhận
          </button>
        )}
      </div>
      <div className="management-filters">
        <input
          type="search"
          aria-label="Tìm trong khóa"
          placeholder="Tìm tên hoặc mã học sinh…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <div className="table-scroll">
        <ResponsiveTable
          sortState={tableSort.sortState}
          onSort={tableSort.onSort}
        >
          <thead>
            <tr>
              <th>Học sinh</th>
              <th>Mã học sinh</th>
              <th>Ngày sinh</th>
              <th>Người giám hộ</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * 10, current * 10).map((p: Row) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.name}</strong>
                </td>
                <td>{p.student_code}</td>
                <td>{p.dob?.split("-").reverse().join("/")}</td>
                <td>
                  {p.guardianName || "—"}
                  <small>{p.guardianPhone}</small>
                </td>
                <td>
                  <button className="text-button" onClick={() => detail(p)}>
                    Xem hồ sơ
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
      </div>
      {!rows.length && <Empty title="Chưa có hồ sơ phù hợp" />}
      <Pagination
        page={current}
        total={rows.length}
        size={10}
        change={setPage}
      />
    </section>
  );
}

export function StaffForm({
  data,
  busy,
  save,
}: {
  data: Row;
  busy: boolean;
  save: (value: Row) => void;
}) {
  const [role, setRole] = useState("TEACHER");
  const [primary, setPrimary] = useState(data.subjects[0]?.code || "");
  const [second, setSecond] = useState(false);
  const [grades, setGrades] = useState<string[]>(
    data.grades.map((g: Row) => g.id),
  );
  const all = grades.length === data.grades.length;
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    save({
      ...Object.fromEntries(f),
      role,
      subject: primary,
      subjects:
        role === "TEACHER"
          ? [primary, ...(second ? [String(f.get("secondSubject"))] : [])]
          : [primary],
      grades,
    });
  }
  return (
    <form className="staff-form" onSubmit={submit}>
      <div className="staff-fields">
        <label>
          Họ tên
          <input name="name" required autoComplete="off" />
        </label>
        <label>
          Tên đăng nhập
          <input name="username" required autoComplete="off" />
        </label>
      </div>
      <div className="staff-fields">
        <label>
          Ngày sinh
          <input
            type="date"
            name="dob"
            max={new Date().toISOString().slice(0, 10)}
          />
        </label>
        <label>
          Số điện thoại
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            maxLength={20}
            pattern="[+0-9() .-]{8,20}"
          />
        </label>
        <label>
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            maxLength={254}
          />
        </label>
        <label>
          Địa chỉ
          <input name="address" autoComplete="street-address" maxLength={300} />
        </label>
      </div>
      <label>
        Vai trò
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setSecond(false);
          }}
        >
          <option value="TEACHER">Giáo viên</option>
          <option value="SUBJECT_HEAD">Tổ trưởng chuyên môn</option>
          <option value="ADMIN">Quản trị trường</option>
        </select>
      </label>
      {role !== "ADMIN" && (
        <label>
          {role === "TEACHER" ? "Môn giảng dạy chính" : "Môn phụ trách"}
          <select
            value={primary}
            required
            onChange={(e) => setPrimary(e.target.value)}
          >
            {data.subjects.map((s: Row) => (
              <option value={s.code} key={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {role === "TEACHER" && (
        <>
          <label className="confirmation-label">
            <input
              type="checkbox"
              checked={second}
              onChange={(e) => setSecond(e.target.checked)}
            />
            Dạy thêm môn thứ hai
          </label>
          {second && (
            <label>
              Môn giảng dạy thứ hai
              <select
                name="secondSubject"
                required
                defaultValue=""
                key={primary}
              >
                <option value="">Chọn môn thứ hai</option>
                {data.subjects
                  .filter((s: Row) => s.code !== primary)
                  .map((s: Row) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </>
      )}
      {role === "SUBJECT_HEAD" && (
        <fieldset className="staff-grade-scope">
          <legend>Phạm vi khối</legend>
          <label className="confirmation-label">
            <input
              type="checkbox"
              checked={all}
              onChange={(e) =>
                setGrades(
                  e.target.checked ? data.grades.map((g: Row) => g.id) : [],
                )
              }
            />
            Tất cả khối
          </label>
          <div className="staff-grade-options">
            {data.grades.map((g: Row) => (
              <label className="confirmation-label" key={g.id}>
                <input
                  type="checkbox"
                  value={g.id}
                  checked={grades.includes(g.id)}
                  onChange={(e) =>
                    setGrades((old) =>
                      e.target.checked
                        ? [...old, g.id]
                        : old.filter((id) => id !== g.id),
                    )
                  }
                />
                {g.name}
              </label>
            ))}
          </div>
          {!grades.length && (
            <p className="field-feedback" role="alert">
              Chọn ít nhất một khối.
            </p>
          )}
        </fieldset>
      )}
      <div className="staff-form-actions">
        <button
          className="button primary"
          disabled={busy || (role === "SUBJECT_HEAD" && !grades.length)}
        >
          Tạo nhân sự
        </button>
      </div>
    </form>
  );
}

export function CurriculumOverview({ data }: { data: Row }) {
  const [grade, setGrade] = useState(data.grades[0]?.id || "");
  const subjects: Row[] = (data.curriculum[grade] || [])
    .map((code: string) => data.subjects.find((s: Row) => s.code === code))
    .filter(Boolean);
  return (
    <div className="curriculum-overview">
      <div className="grade-tabs" aria-label="Chọn khối chương trình">
        {data.grades.map((g: Row) => (
          <button
            key={g.id}
            aria-pressed={grade === g.id}
            onClick={() => setGrade(g.id)}
          >
            {g.name}
          </button>
        ))}
      </div>
      <section className="panel curriculum-panel">
        <div className="management-heading">
          <strong>{data.grades.find((g: Row) => g.id === grade)?.name}</strong>
          <span className="muted">{subjects.length} môn học</span>
        </div>
        <div className="curriculum-subjects">
          {subjects.map((s: Row) => (
            <div className="curriculum-subject" key={s.code}>
              <span className="curriculum-icon">
                <BookOpen size={21} />
              </span>
              <strong>{s.name}</strong>
              <Badge
                tone={hasPublishedSource(data, s.code, grade) ? "blue" : "gray"}
              >
                {hasPublishedSource(data, s.code, grade)
                  ? "Có học liệu"
                  : "Chưa có học liệu"}
              </Badge>
            </div>
          ))}
        </div>
        {!subjects.length && <Empty title="Chưa có môn học" />}
      </section>
    </div>
  );
}
