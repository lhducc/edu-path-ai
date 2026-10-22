import { useState } from "react";
import type { Row } from "../../../shared/api/api";
import { Badge, Empty, ResponsiveTable } from "../../../shared/ui/components";
import { Pagination } from "../../../shared/ui/Pagination";
import { useTableSort } from "../../../shared/table/tableSort";
const roles: Record<string, string> = {
  ADMIN: "Quản trị",
  TEACHER: "Giáo viên",
  SUBJECT_HEAD: "Tổ trưởng chuyên môn",
};
export function staffRows(
  data: Row,
  query: string,
  role: string,
  subject: string,
  status: string,
) {
  const needle = query.toLocaleLowerCase("vi").trim();
  return data.users.filter(
    (u: Row) =>
      u.roles.some((r: string) => roles[r]) &&
      (!role || u.roles.includes(role)) &&
      (!subject ||
        [...data.teaching, ...data.heads].some(
          (s: Row) => s.userId === u.id && s.subject === subject,
        )) &&
      (!status ||
        (status === "inactive"
          ? !u.active
          : status === "pending"
            ? u.active && u.mustChangePassword
            : u.active && !u.mustChangePassword)) &&
      `${u.name} ${u.username} ${u.phone || ""} ${u.email || ""}`
        .toLocaleLowerCase("vi")
        .includes(needle),
  );
}
export function StaffDirectory({
  data,
  userId,
  detail,
  reset,
  assign,
}: {
  data: Row;
  userId: string;
  detail: (u: Row) => void;
  reset: (u: Row) => void;
  assign: () => void;
}) {
  const [query, setQuery] = useState(""),
    [role, setRole] = useState(""),
    [subject, setSubject] = useState(""),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1);
  const scopes = (u: Row) =>
    [...data.teaching, ...data.heads].filter(
      (s: Row, i: number, rows: Row[]) =>
        s.userId === u.id &&
        rows.findIndex(
          (a) => a.userId === s.userId && a.subject === s.subject,
        ) === i,
    );
  const subjectName = (code: string) =>
    data.subjects.find((s: Row) => s.code === code)?.name || code;
  const state = (u: Row) =>
    !u.active
      ? "Tạm khóa"
      : u.mustChangePassword
        ? "Chờ đổi mật khẩu"
        : "Đã kích hoạt";
  const sorter = useTableSort<Row>(
    staffRows(data, query, role, subject, status),
    (u) => [
      u.name,
      `${u.phone || ""} ${u.email || ""}`,
      u.username,
      u.roles.map((r: string) => roles[r]).join(" "),
      scopes(u)
        .map((s: Row) => subjectName(s.subject))
        .join(" "),
      state(u),
    ],
    () => setPage(1),
  );
  const current = Math.min(
    page,
    Math.max(1, Math.ceil(sorter.rows.length / 10)),
  );
  function change(set: (value: string) => void, value: string) {
    set(value);
    setPage(1);
  }
  return (
    <section className="panel management-panel staff-directory">
      <div className="management-heading">
        <span>{sorter.rows.length} nhân sự</span>
        <button className="button secondary" onClick={assign}>
          Phân công theo lớp
        </button>
      </div>
      <div className="management-filters">
        <input
          className="management-search"
          type="search"
          aria-label="Tìm nhân sự"
          placeholder="Tìm tên, tài khoản, SĐT, email…"
          value={query}
          onChange={(e) => change(setQuery, e.target.value)}
        />
        <select
          aria-label="Lọc vai trò nhân sự"
          value={role}
          onChange={(e) => change(setRole, e.target.value)}
        >
          <option value="">Tất cả vai trò</option>
          {Object.entries(roles).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc môn chuyên môn"
          value={subject}
          onChange={(e) => change(setSubject, e.target.value)}
        >
          <option value="">Tất cả môn</option>
          {data.subjects.map((s: Row) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc trạng thái nhân sự"
          value={status}
          onChange={(e) => change(setStatus, e.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đã kích hoạt</option>
          <option value="pending">Chờ đổi mật khẩu</option>
          <option value="inactive">Tạm khóa</option>
        </select>
      </div>
      <div className="table-scroll">
        <ResponsiveTable sortState={sorter.sortState} onSort={sorter.onSort}>
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Liên hệ</th>
              <th>Tài khoản</th>
              <th>Vai trò</th>
              <th>Môn / Phạm vi</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {sorter.rows
              .slice((current - 1) * 10, current * 10)
              .map((u: Row) => (
                <tr key={u.id}>
                  <td>
                    <button className="text-button" onClick={() => detail(u)}>
                      {u.name}
                    </button>
                  </td>
                  <td>
                    {u.phone || "—"}
                    <small>{u.email}</small>
                  </td>
                  <td>{u.username}</td>
                  <td>
                    {u.roles
                      .filter((r: string) => roles[r])
                      .map((r: string) => (
                        <Badge key={r} tone="blue">
                          {roles[r]}
                        </Badge>
                      ))}
                  </td>
                  <td>
                    {scopes(u).map((s: Row) => (
                      <div key={s.subject}>
                        {subjectName(s.subject)}
                        {!u.roles.includes("TEACHER") && (
                          <small>
                            {s.grades
                              .map(
                                (g: string) =>
                                  data.grades.find((a: Row) => a.id === g)
                                    ?.name,
                              )
                              .join(", ")}
                          </small>
                        )}
                      </div>
                    ))}
                  </td>
                  <td>
                    <Badge tone={u.active ? "blue" : "amber"}>{state(u)}</Badge>
                  </td>
                  <td>
                    {u.active && u.id !== userId && (
                      <button className="text-button" onClick={() => reset(u)}>
                        Đặt lại mật khẩu
                      </button>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </ResponsiveTable>
      </div>
      {!sorter.rows.length && <Empty title="Không có nhân sự phù hợp" />}
      {sorter.rows.length > 10 && (
        <Pagination
          page={current}
          total={sorter.rows.length}
          size={10}
          change={setPage}
        />
      )}
    </section>
  );
}
