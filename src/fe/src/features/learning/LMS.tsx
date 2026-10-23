import { FileInput } from "../../shared/ui/Feedback";
import { useEffect, useState, useRef } from "react";
import { api, type Row } from "../../shared/api/api";
import type { Context } from "../../app/App";
import {
  Empty,
  Section,
  ResponsiveTable,
  Modal,
  SearchSelect,
} from "../../shared/ui/components";
import { PageTitle } from "../school/School";

export function CredentialSlip({
  rows,
  onClose,
}: {
  rows: Row[];
  onClose: () => void;
}) {
  return (
    <section className="panel">
      <h2>Thông tin đăng nhập tạm · chỉ hiển thị lần này</h2>
      <p>
        Gửi riêng từng phiếu cho đúng người. Hết hạn sau 7 ngày. Hệ thống không
        lưu bản rõ để xem lại.
      </p>
      {rows.map((r, i) => (
        <article className="question-editor" key={i}>
          <strong>{r.name || "Tài khoản"}</strong>
          <p>Mã: {r.code || "—"}</p>
          <p>
            Tên đăng nhập: <code>{r.username}</code>
          </p>
          <p>
            Mật khẩu tạm: <code>{r.temporaryPassword}</code>
          </p>
        </article>
      ))}
      <button
        className="button secondary"
        onClick={() => {
          const blob = new Blob([JSON.stringify(rows, null, 2)], {
            type: "application/json",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "phieu-dang-nhap-rieng.json";
          a.click();
          URL.revokeObjectURL(url);
        }}
      >
        Tải phiếu để phát riêng
      </button>{" "}
      <button className="button" onClick={onClose}>
        Đã bàn giao · đóng thông tin
      </button>
    </section>
  );
}
export function ParentProvision({
  ctx,
  onCredentials,
  onBusyChange,
}: {
  ctx: Context;
  onCredentials: (rows: Row[]) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  return (
    <div>
      <p>
        Nếu phụ huynh đã có tài khoản, dùng chức năng thêm liên kết để theo dõi
        con thứ hai. Không tạo trùng theo họ tên.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (ctx.preview) {
            ctx.notify("Preview không tạo tài khoản.", "info");
            return;
          }
          const f = new FormData(e.currentTarget);
          setBusy(true);
          try {
            const r = await api("/admin/parents", "POST", {
              name: f.get("name"),
              studentId: f.get("student"),
              verified: true,
            });
            onCredentials([r]);
            await ctx.reload();
          } catch (err) {
            ctx.notify((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          <label>
            Họ tên phụ huynh
            <input name="name" required minLength={2} maxLength={100} />
          </label>
          <SearchSelect
            label="Học sinh đối chiếu"
            name="student"
            options={(ctx.data.users || [])
              .filter((u: Row) => u.active && u.roles?.includes("STUDENT"))
              .map((u: Row) => ({
                value: u.id,
                label: `${u.name} · ${u.student_code || u.username} · ${u.cohort_name || "Chưa bổ sung khóa"}`,
              }))}
          />
        </div>
        <label className="confirmation-label">
          <input type="checkbox" required />
          Tôi đã xác minh danh tính và quan hệ với đúng học sinh được chọn.
        </label>
        <button className="button secondary" disabled={busy}>
          Cấp tài khoản & liên kết
        </button>
      </form>
    </div>
  );
}
export function Intake({
  ctx,
  embedded = false,
  view = "all",
}: {
  ctx: Context;
  embedded?: boolean;
  view?: "all" | "cohorts" | "students";
}) {
  const [catalog, setCatalog] = useState<Row>({ cohorts: [], students: [] }),
    [cohort, setCohort] = useState(""),
    [classId, setClass] = useState(""),
    [text, setText] = useState(""),
    [check, setCheck] = useState<Row | null>(null),
    [credentials, setCredentials] = useState<Row[]>([]),
    [busy, setBusy] = useState(false),
    [student, setStudent] = useState<Row | null>(null),
    [history, setHistory] = useState<Row[]>([]),
    [search, setSearch] = useState(""),
    [form, setForm] = useState<"cohort" | "intake" | null>(null);
  async function load() {
    if (ctx.preview) return;
    setCatalog(await api("/admin/intake"));
  }
  useEffect(() => {
    load().catch((e) => ctx.notify(e.message));
  }, []);
  async function run(fn: () => Promise<void>) {
    if (ctx.preview) {
      ctx.notify("Preview không cấp tài khoản hoặc ghi dữ liệu.", "info");
      return;
    }
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      ctx.notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const rows = text
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [code, ...name] = line.split("\t");
      return { code: code.trim(), name: name.join(" ").trim() };
    });
  const input = { cohortId: cohort, classId, rows };
  return (
    <>
      {!embedded && (
        <>
          <PageTitle
            title={view === "cohorts" ? "Khóa học sinh" : "Khóa & nhập học"}
            showTitle={false}
          />
        </>
      )}
      <div className="page-actions">
        {view !== "students" && (
          <button
            className="button secondary"
            onClick={() => setForm("cohort")}
          >
            Tạo khóa
          </button>
        )}
        {view === "students" && !catalog.cohorts.length && (
          <button
            className="button secondary"
            onClick={() => ctx.navigate("cohorts")}
          >
            Tạo khóa học sinh
          </button>
        )}
        {view !== "cohorts" && (
          <button className="button primary" onClick={() => setForm("intake")}>
            Nhập danh sách học sinh
          </button>
        )}
      </div>
      {view !== "students" && (
        <Section title="Danh mục khóa">
          <div className="table-scroll">
            <ResponsiveTable className="data-table">
              <thead>
                <tr>
                  <th>Khóa</th>
                  <th>Mã khóa</th>
                  <th>Năm nhập học</th>
                </tr>
              </thead>
              <tbody>
                {catalog.cohorts.map((c: Row) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.code}</td>
                    <td>{c.entry_year}</td>
                  </tr>
                ))}
                {!catalog.cohorts.length && (
                  <tr>
                    <td colSpan={3}>
                      Chưa có khóa. Tạo khóa trước khi nhập học.
                    </td>
                  </tr>
                )}
              </tbody>
            </ResponsiveTable>
          </div>
        </Section>
      )}
      {credentials.length > 0 ? (
        <CredentialSlip rows={credentials} onClose={() => setCredentials([])} />
      ) : (
        <>
          {form === "cohort" && (
            <Modal title="Tạo khóa" busy={busy} close={() => setForm(null)}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  run(async () => {
                    await api("/admin/cohorts", "POST", {
                      code: f.get("code"),
                      name: f.get("name"),
                      entryYear: Number(f.get("year")),
                    });
                    await load();
                    setForm(null);
                  });
                }}
              >
                <div className="form-grid">
                  <label>
                    Mã khóa
                    <input
                      name="code"
                      placeholder="k1"
                      pattern="[a-z][a-z0-9]{1,11}"
                      maxLength={12}
                      required
                    />
                  </label>
                  <label>
                    Tên khóa
                    <input
                      name="name"
                      placeholder="Khóa 1"
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </label>
                  <label>
                    Năm nhập học
                    <input
                      name="year"
                      type="number"
                      min={2000}
                      max={2200}
                      defaultValue={2026}
                      required
                    />
                  </label>
                </div>
                <button className="button secondary" disabled={busy}>
                  Tạo khóa
                </button>
              </form>
            </Modal>
          )}
          {form === "intake" && (
            <Modal
              title="Nhập danh sách học sinh"
              busy={busy}
              close={() => setForm(null)}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () =>
                    setCheck(
                      await api("/admin/intake", "POST", {
                        ...input,
                        confirm: false,
                      }),
                    ),
                  );
                }}
              >
                <div className="form-grid">
                  <label>
                    Khóa
                    <select
                      required
                      value={cohort}
                      onChange={(e) => {
                        setCohort(e.target.value);
                        setCheck(null);
                      }}
                    >
                      <option value="">Chọn khóa</option>
                      {catalog.cohorts.map((c: Row) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Lớp / năm học
                    <select
                      required
                      value={classId}
                      onChange={(e) => {
                        setClass(e.target.value);
                        setCheck(null);
                      }}
                    >
                      <option value="">Chọn lớp đã xác nhận năm học</option>
                      {ctx.data.management?.classes
                        ?.filter((c: Row) => c.academic_year_id)
                        .map((c: Row) => (
                          <option key={c.id} value={c.id}>
                            {c.name} · {c.year_name}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                <p>
                  Sao chép hai cột từ bảng tính:{" "}
                  <strong>Mã học sinh → Họ tên</strong>, ngăn bằng tab; không
                  kèm dòng tiêu đề. Tối đa 100 dòng.
                </p>
                <label>
                  Danh sách
                  <textarea
                    rows={6}
                    required
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      setCheck(null);
                    }}
                    placeholder={"000123\tNguyễn Minh An"}
                  />
                </label>
                <button className="button secondary" disabled={busy}>
                  Kiểm tra & xem trước
                </button>
              </form>
              {check && (
                <>
                  <div className="table-scroll">
                    <ResponsiveTable sortable={false}>
                      <thead>
                        <tr>
                          <th>Dòng</th>
                          <th>Mã</th>
                          <th>Họ tên</th>
                          <th>Username</th>
                          <th>Kiểm tra</th>
                        </tr>
                      </thead>
                      <tbody>
                        {check.rows.map((r: Row) => (
                          <tr key={r.row}>
                            <td>{r.row}</td>
                            <td>{r.code}</td>
                            <td>{r.name}</td>
                            <td>{r.username}</td>
                            <td>{r.error || "Hợp lệ"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </ResponsiveTable>
                  </div>
                  <button
                    className="button"
                    disabled={busy || !check.valid}
                    onClick={() =>
                      run(async () => {
                        const result = await api("/admin/intake", "POST", {
                          ...input,
                          confirm: true,
                        });
                        setCredentials(result.credentials);
                        setForm(null);
                        setCheck(null);
                        setText("");
                        await load();
                        await ctx.reload();
                      })
                    }
                  >
                    Xác nhận cấp {check.rows.length} tài khoản riêng
                  </button>
                </>
              )}
            </Modal>
          )}
        </>
      )}
      {view !== "cohorts" && (
        <Section title="Học sinh đã có mã">
          <input
            type="search"
            aria-label="Tìm hồ sơ học sinh"
            placeholder="Mã, họ tên hoặc khóa…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="table-scroll">
            <ResponsiveTable>
              <thead>
                <tr>
                  <th>Học sinh</th>
                  <th>Khóa</th>
                  <th>Lớp hiện tại</th>
                  <th>Kích hoạt</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {catalog.students
                  .filter((s: Row) =>
                    `${s.name} ${s.student_code} ${s.cohort_name}`
                      .toLocaleLowerCase("vi")
                      .includes(search.toLocaleLowerCase("vi")),
                  )
                  .map((s: Row) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.name}</strong>
                        <br />
                        {s.student_code} · @{s.username}
                      </td>
                      <td>{s.cohort_name}</td>
                      <td>
                        {s.class_name || "Chưa xếp lớp"} · {s.year_name}
                      </td>
                      <td>
                        {s.must_change_password
                          ? "Chưa đổi mật khẩu"
                          : "Đã kích hoạt"}
                      </td>
                      <td>
                        <button
                          className="text-button"
                          onClick={() =>
                            run(async () => {
                              setHistory(
                                await api(`/students/${s.id}/enrollments`),
                              );
                              setStudent(s);
                            })
                          }
                        >
                          Lịch sử & chuyển lớp
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </ResponsiveTable>
          </div>
        </Section>
      )}
      {student && (
        <Modal
          title={`Lịch sử · ${student.name} (${student.student_code})`}
          busy={busy}
          close={() => setStudent(null)}
        >
          <button className="text-button" onClick={() => setStudent(null)}>
            Đóng hồ sơ
          </button>
          {history.map((h) => (
            <p key={h.id}>
              {h.name} · {h.year_name || "Chưa xác nhận năm"} ·{" "}
              {h.ended_at ? "Đã kết thúc" : "Đang học"}
            </p>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(async () => {
                await api(`/admin/students/${student.id}/transfer`, "POST", {
                  classId: f.get("classId"),
                  reason: f.get("reason"),
                });
                setStudent(null);
                await load();
                await ctx.reload();
              });
            }}
          >
            <label>
              Lớp mới
              <select name="classId" required>
                {ctx.data.management?.classes
                  ?.filter((c: Row) => c.academic_year_id)
                  .map((c: Row) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.year_name}
                    </option>
                  ))}
              </select>
            </label>
            <p className="muted">
              Học sinh học các môn được cấu hình cho lớp mới. Điểm và lịch sử
              lớp cũ được giữ nguyên.
            </p>
            <label>
              Lý do
              <textarea name="reason" required minLength={5} maxLength={500} />
            </label>
            <label className="confirmation-label">
              <input type="checkbox" required />
              Tôi xác nhận chuyển lớp và kết thúc phân công học sinh ở lớp cũ.
            </label>
            <button className="button" disabled={busy}>
              Xác nhận chuyển lớp
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function QuestionBank({ ctx }: { ctx: Context }) {
  const [items, setItems] = useState<Row[]>([]),
    [editing, setEditing] = useState<Row | null>(null),
    [busy, setBusy] = useState(false),
    [purpose, setPurpose] = useState(""),
    [search, setSearch] = useState(""),
    [importing, setImporting] = useState(false);
  async function load() {
    if (!ctx.preview) setItems(await api("/bank"));
  }
  useEffect(() => {
    load().catch((e) => ctx.notify(e.message));
  }, []);
  async function run(fn: () => Promise<void>) {
    if (ctx.preview) {
      ctx.notify(
        "Đăng nhập tài khoản giáo viên thật để quản lý ngân hàng.",
        "info",
      );
      return;
    }
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (e) {
      ctx.notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const blank = () => ({
    class_id: ctx.data.classes?.[0]?.id || "",
    purpose: "PRACTICE",
    body: {
      unitId: ctx.data.units?.[0]?.id || "",
      stem: "",
      choices: ["", "", "", ""],
      correct: 0,
      weight: 1,
      difficulty: "EASY",
      explanation: "",
    },
  });
  return (
    <>
      <PageTitle
        title="Ngân hàng câu hỏi"
        description="Soạn → kiểm tra → duyệt sử dụng. Câu ôn luyện và câu kiểm tra có phạm vi riêng."
      />
      <button className="button" onClick={() => setEditing(blank())}>
        Thêm câu hỏi
      </button>
      <button className="button secondary" onClick={() => setImporting(true)}>
        Nhập câu hỏi từ tệp JSON
      </button>
      {importing && (
        <Modal
          title="Nhập câu hỏi từ tệp JSON"
          close={() => setImporting(false)}
        >
          <label>
            Tải câu hỏi JSON
            <FileInput
              accept=".json,application/json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  if (f.size > 64000) throw Error("Tệp tối đa 64 KB.");
                  const q = JSON.parse(await f.text());
                  if (
                    !q.stem ||
                    !Array.isArray(q.choices) ||
                    q.choices.length !== 4 ||
                    !Number.isInteger(q.correct)
                  )
                    throw Error(
                      "Tệp cần stem, choices (4 đáp án), correct (0–3).",
                    );
                  setEditing({
                    ...blank(),
                    body: {
                      ...blank().body,
                      ...q,
                      bankVersionId: undefined,
                      id: undefined,
                      origin: "MANUAL",
                    },
                  });
                  setImporting(false);
                } catch (err) {
                  ctx.notify((err as Error).message);
                }
                e.target.value = "";
              }}
            />
          </label>
          <p className="muted">
            Mỗi tệp là một câu hỏi; tải lên chỉ mở bản xem trước để sửa, chưa
            lưu hoặc công bố. Đơn vị kiến thức phải thuộc chương trình đang
            chọn.
          </p>
        </Modal>
      )}
      {editing && (
        <Modal
          close={() => setEditing(null)}
          busy={busy}
          title={
            editing.id ? "Tạo phiên bản câu hỏi mới" : "Kiểm tra câu hỏi mới"
          }
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await api(
                  editing.id ? `/bank/${editing.id}` : "/bank",
                  editing.id ? "PUT" : "POST",
                  {
                    classId: editing.class_id,
                    purpose: editing.purpose,
                    question: editing.body,
                    revision: editing.revision || 0,
                  },
                );
                setEditing(null);
              });
            }}
          >
            <div className="form-grid">
              <label>
                Lớp
                <select
                  value={editing.class_id}
                  onChange={(e) =>
                    setEditing({ ...editing, class_id: e.target.value })
                  }
                  required
                >
                  {ctx.data.classes?.map((c: Row) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Phạm vi
                <select
                  value={editing.purpose}
                  onChange={(e) =>
                    setEditing({ ...editing, purpose: e.target.value })
                  }
                >
                  <option value="PRACTICE">Ôn luyện công khai</option>
                  <option value="TEST">Dành cho kiểm tra</option>
                </select>
              </label>
              <label>
                Đơn vị kiến thức
                <select
                  required
                  value={editing.body.unitId}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      body: { ...editing.body, unitId: e.target.value },
                    })
                  }
                >
                  <option value="">Chọn đơn vị</option>
                  {ctx.data.units?.map((u: Row) => (
                    <option key={u.id} value={u.id}>
                      {u.lesson_title} · {u.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Nội dung
              <textarea
                required
                minLength={3}
                maxLength={4000}
                value={editing.body.stem}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    body: { ...editing.body, stem: e.target.value },
                  })
                }
              />
            </label>
            {editing.body.choices.map((c: string, i: number) => (
              <label key={i}>
                Đáp án {String.fromCharCode(65 + i)}
                <input
                  required
                  maxLength={2000}
                  value={c}
                  onChange={(e) => {
                    const choices = [...editing.body.choices];
                    choices[i] = e.target.value;
                    setEditing({
                      ...editing,
                      body: { ...editing.body, choices },
                    });
                  }}
                />
              </label>
            ))}
            <div className="form-grid">
              <label>
                Đáp án đúng
                <select
                  value={editing.body.correct}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      body: {
                        ...editing.body,
                        correct: Number(e.target.value),
                      },
                    })
                  }
                >
                  {[0, 1, 2, 3].map((i) => (
                    <option key={i} value={i}>
                      {String.fromCharCode(65 + i)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Độ khó
                <select
                  value={editing.body.difficulty}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      body: { ...editing.body, difficulty: e.target.value },
                    })
                  }
                >
                  <option value="EASY">Dễ</option>
                  <option value="MEDIUM">Vừa</option>
                  <option value="HARD">Khó</option>
                </select>
              </label>
              <label>
                Trọng số
                <input
                  type="number"
                  required
                  min={1}
                  max={100}
                  value={editing.body.weight}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      body: { ...editing.body, weight: Number(e.target.value) },
                    })
                  }
                />
              </label>
            </div>
            <label>
              Giải thích
              <textarea
                value={editing.body.explanation}
                maxLength={4000}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    body: { ...editing.body, explanation: e.target.value },
                  })
                }
              />
            </label>
            <button className="button" disabled={busy}>
              Lưu bản nháp
            </button>{" "}
            <button
              type="button"
              className="button secondary"
              onClick={() => setEditing(null)}
            >
              Hủy
            </button>
          </form>
        </Modal>
      )}
      <Section title="Các câu hỏi của bạn">
        <div className="directory-toolbar">
          <input
            type="search"
            aria-label="Tìm câu hỏi"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Lọc phạm vi câu hỏi"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
          >
            <option value="">Tất cả</option>
            <option value="PRACTICE">Ôn luyện</option>
            <option value="TEST">Kiểm tra</option>
          </select>
        </div>
        {items.length === 0 && (
          <Empty
            title="Chưa có câu hỏi"
            children="Thêm câu và duyệt trước khi dùng để ôn luyện hoặc tạo đề."
          />
        )}
        <div className="table-scroll">
          <ResponsiveTable className="data-table">
            <thead>
              <tr>
                <th>Câu hỏi</th>
                <th>Phiên bản / phạm vi</th>
                <th>Đáp án & giải thích</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items
                .filter(
                  (q) =>
                    (!purpose || q.purpose === purpose) &&
                    q.body.stem
                      .toLocaleLowerCase("vi")
                      .includes(search.toLocaleLowerCase("vi")),
                )
                .map((q) => (
                  <tr key={q.id}>
                    <td className="question-cell">
                      <strong>{q.body.stem}</strong>
                    </td>
                    <td>
                      <p>
                        Phiên bản {q.revision} ·{" "}
                        {q.purpose === "PRACTICE" ? "Ôn luyện" : "Kiểm tra"} ·{" "}
                        {q.status === "READY"
                          ? "Đã duyệt"
                          : q.status === "DRAFT"
                            ? "Bản nháp"
                            : "Đã lưu trữ"}
                      </p>
                    </td>
                    <td>
                      Đáp án: {String.fromCharCode(65 + q.body.correct)} ·{" "}
                      {q.body.explanation}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="text-button"
                          disabled={busy}
                          onClick={() => setEditing(q)}
                        >
                          Sửa thành phiên bản mới
                        </button>
                        {q.status === "DRAFT" && (
                          <button
                            className="button secondary"
                            disabled={busy}
                            onClick={() =>
                              run(async () => {
                                await api(
                                  `/bank-versions/${q.version_id}/approve`,
                                  "POST",
                                  {},
                                );
                              })
                            }
                          >
                            Duyệt sử dụng
                          </button>
                        )}
                        {q.status !== "ARCHIVED" && (
                          <button
                            className="text-button"
                            disabled={busy}
                            onClick={() =>
                              run(async () => {
                                await api(
                                  `/bank-versions/${q.version_id}/archive`,
                                  "POST",
                                  {},
                                );
                              })
                            }
                          >
                            Lưu trữ
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </ResponsiveTable>
        </div>
      </Section>
    </>
  );
}

export function GradeImportForm({
  ctx,
  onImported,
  onBusyChange,
}: {
  ctx: Context;
  onImported: () => Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [text, setText] = useState(""),
    [check, setCheck] = useState<Row | null>(null),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  return (
    <Section title="Tải bảng điểm ngoài hệ thống">
      <form
        onChange={() => setCheck(null)}
        onSubmit={async (e) => {
          e.preventDefault();
          if (ctx.preview) {
            ctx.notify("Preview không nhập điểm.", "info");
            return;
          }
          const f = new FormData(e.currentTarget);
          const rows = text
            .trim()
            .split(/\r?\n/)
            .filter(Boolean)
            .map((line) => {
              const [code, score, maxScore] = line.split("\t");
              return {
                code,
                score: score?.trim() ? Number(score) : null,
                maxScore: maxScore?.trim() ? Number(maxScore) : null,
              };
            });
          const input = {
            classId: f.get("class"),
            semester: Number(f.get("semester")),
            title: f.get("title"),
            rows,
          };
          setBusy(true);
          try {
            setCheck({
              ...(await api("/grade-imports", "POST", {
                ...input,
                confirm: false,
              })),
              input,
            });
          } catch (err) {
            ctx.notify((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          <label>
            Lớp
            <select name="class" required>
              <option value="">Chọn lớp</option>
              {ctx.data.classes?.map((c: Row) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Học kỳ
            <select name="semester">
              <option value="1">Học kỳ 1</option>
              <option value="2">Học kỳ 2</option>
            </select>
          </label>
          <label>
            Tên cột điểm
            <input name="title" minLength={3} maxLength={200} required />
          </label>
        </div>
        <p>
          Ba cột tab từ bảng tính:{" "}
          <strong>Mã học sinh → Điểm đạt → Điểm tối đa</strong>. Không kèm tiêu
          đề. Điểm thập phân dùng dấu chấm; giữ mã học sinh ở dạng văn bản.
        </p>
        <label>
          Tệp bảng điểm TSV/TXT
          <FileInput
            accept=".tsv,.txt,text/plain"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                if (f.size > 64000) throw Error("Tệp tối đa 64 KB.");
                setText(await f.text());
                setCheck(null);
              } catch (err) {
                ctx.notify((err as Error).message);
              }
              e.target.value = "";
            }}
          />
        </label>
        <label>
          Dữ liệu điểm
          <textarea
            rows={5}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"000123\t8\t10"}
          />
        </label>
        <button className="button secondary" disabled={busy}>
          Kiểm tra & xem trước
        </button>
      </form>
      {check && (
        <>
          <div className="table-scroll">
            <ResponsiveTable sortable={false}>
              <thead>
                <tr>
                  <th>Dòng</th>
                  <th>Mã / tên</th>
                  <th>Điểm</th>
                  <th>Kiểm tra</th>
                </tr>
              </thead>
              <tbody>
                {check.rows.map((r: Row) => (
                  <tr key={r.row}>
                    <td>{r.row}</td>
                    <td>
                      {r.code} · {r.name}
                    </td>
                    <td>
                      {r.score ?? "Thiếu"}/{r.maxScore ?? "Thiếu"}
                    </td>
                    <td>{r.error || "Hợp lệ"}</td>
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
          </div>
          <button
            className="button"
            disabled={busy || !check.valid}
            onClick={async () => {
              setBusy(true);
              try {
                await api("/grade-imports", "POST", {
                  ...check.input,
                  confirm: true,
                  batchId: check.batchId,
                });
                setCheck(null);
                setText("");
                await onImported();
                ctx.notify(
                  "Đã nhập toàn bộ dưới dạng nháp. Rà soát trước khi công bố.",
                  "success",
                );
              } catch (err) {
                ctx.notify((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Xác nhận nhập toàn bộ điểm nháp
          </button>
        </>
      )}
    </Section>
  );
}
export function Gradebook({
  ctx,
  teacher = false,
  parent = false,
}: {
  ctx: Context;
  teacher?: boolean;
  parent?: boolean;
}) {
  const [rows, setRows] = useState<Row[]>([]),
    [student, setStudent] = useState(
      parent
        ? ctx.parentStudentId || ctx.data.children?.[0]?.id || ""
        : ctx.user.id,
    ),
    [year, setYear] = useState(""),
    [subject, setSubject] = useState(""),
    [semester, setSemester] = useState(""),
    [editing, setEditing] = useState<Row | null>(null),
    [busy, setBusy] = useState(false),
    [history, setHistory] = useState<Row[]>([]);
  const request = useRef(0);
  const [tab, setTab] = useState("entries");
  const [importBusy, setImportBusy] = useState(false);
  const [publishTarget, setPublishTarget] = useState<Row | null>(null);
  async function load() {
    const version = ++request.current;
    if (ctx.preview || (!teacher && !student)) return;
    const result = await api(
      `/gradebook${teacher ? "" : `?studentId=${encodeURIComponent(student)}`}`,
    );
    const nextHistory =
      !teacher && student
        ? await api<Row[]>(`/students/${student}/enrollments`)
        : [];
    if (version === request.current) {
      setRows(result);
      setHistory(nextHistory);
    }
  }
  useEffect(() => {
    setRows([]);
    setHistory([]);
    load().catch((e) => ctx.notify(e.message));
    return () => {
      request.current++;
    };
  }, [student]);
  async function run(fn: () => Promise<void>) {
    if (ctx.preview) {
      ctx.notify(
        "Sổ điểm dùng dữ liệu thật đã được giáo viên công bố.",
        "info",
      );
      return;
    }
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (e) {
      ctx.notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const visible = rows.filter(
    (r) =>
      (!year || r.academic_year_id === year) &&
      (!subject || r.subject === subject) &&
      (!semester || String(r.semester) === semester),
  );
  return (
    <>
      <PageTitle
        title={teacher ? "Sổ điểm" : "Sổ liên lạc"}
        description="Điểm kiểm tra và điểm chính thức được phân biệt. Chỉ điểm đã công bố mới hiển thị cho gia đình."
      />
      {!teacher && parent && !ctx.selectChild && (
        <label>
          Con đang xem
          <select value={student} onChange={(e) => setStudent(e.target.value)}>
            {ctx.data.children?.map((c: Row) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.student_code || c.username || "Chưa bổ sung mã"}
              </option>
            ))}
          </select>
        </label>
      )}
      {teacher && (
        <div className="workspace-tabs">
          <button
            className="button secondary"
            aria-pressed={tab === "entries"}
            onClick={() => setTab("entries")}
          >
            Sổ điểm
          </button>
          <button
            className="button secondary"
            aria-pressed={tab === "record"}
            onClick={() => setTab("record")}
          >
            Ghi kết quả / nhập điểm
          </button>
          <button
            className="button secondary"
            aria-pressed={tab === "import"}
            onClick={() => setTab("import")}
          >
            Tải bảng điểm
          </button>
        </div>
      )}
      {publishTarget && (
        <Modal
          title="Công bố điểm?"
          busy={busy}
          close={() => setPublishTarget(null)}
        >
          <p>
            Công bố điểm {publishTarget.score}/{publishTarget.max_score} cho{" "}
            {publishTarget.student_name || "học sinh"} · {publishTarget.title}?
            Học sinh và phụ huynh được liên kết sẽ xem được kết quả này.
          </p>
          <div className="toolbar practice-confirm-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setPublishTarget(null)}
            >
              Quay lại
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await api(`/gradebook/${publishTarget.id}/publish`, "POST", {
                    revision: publishTarget.revision,
                  });
                  setPublishTarget(null);
                  ctx.notify("Đã công bố điểm.", "success");
                })
              }
            >
              Xác nhận công bố
            </button>
          </div>
        </Modal>
      )}
      {teacher && tab === "import" && (
        <Modal
          title="Tải bảng điểm"
          busy={importBusy}
          close={() => setTab("entries")}
        >
          <GradeImportForm
            onBusyChange={setImportBusy}
            ctx={ctx}
            onImported={async () => {
              await load();
              setTab("entries");
            }}
          />
        </Modal>
      )}
      {teacher && tab === "record" && (
        <Modal title="Ghi điểm" busy={busy} close={() => setTab("entries")}>
          <button
            className="button secondary"
            onClick={() => {
              setTab("entries");
              setEditing({
                student_id: ctx.data.students?.[0]?.id || "",
                class_id: ctx.data.classes?.[0]?.id || "",
                title: "",
                score: 0,
                max_score: 10,
                semester: 1,
              });
            }}
          >
            Nhập điểm ngoài hệ thống
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(async () => {
                await api(
                  `/sessions/${f.get("session")}/record-grades`,
                  "POST",
                  { semester: Number(f.get("semester")) },
                );
                ctx.notify(
                  "Đã ghi bản nháp vào sổ điểm. Rà soát trước khi công bố.",
                  "success",
                );
              });
            }}
          >
            <div className="form-grid">
              <label>
                Bài kiểm tra đã chấm
                <select name="session" required>
                  <option value="">Chọn bài</option>
                  {ctx.data.sessions
                    ?.filter((s: Row) => s.state === "COMPLETED")
                    .map((s: Row) => (
                      <option key={s.id} value={s.id}>
                        {s.title} · {s.join_code}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Học kỳ
                <select name="semester">
                  <option value="1">Học kỳ 1</option>
                  <option value="2">Học kỳ 2</option>
                </select>
              </label>
            </div>
            <button className="button secondary" disabled={busy}>
              Xác nhận ghi kết quả vào sổ điểm
            </button>
          </form>
        </Modal>
      )}
      {editing && (
        <Modal
          title={editing.id ? "Điều chỉnh điểm" : "Nhập điểm"}
          busy={busy}
          close={() => setEditing(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(async () => {
                await api(
                  editing.id ? `/gradebook/${editing.id}` : "/gradebook",
                  editing.id ? "PUT" : "POST",
                  {
                    studentId: f.get("student"),
                    classId: f.get("class"),
                    semester: Number(f.get("semester")),
                    title: f.get("title"),
                    score: Number(f.get("score")),
                    maxScore: Number(f.get("max")),
                    reason: f.get("reason") || "",
                    revision: editing.revision || 0,
                  },
                );
                setEditing(null);
              });
            }}
          >
            <div className="form-grid">
              <label>
                Học sinh
                <select
                  name="student"
                  defaultValue={editing.student_id}
                  required
                >
                  {(editing.id
                    ? [
                        {
                          id: editing.student_id,
                          name: editing.student_name,
                          student_code: editing.student_code,
                        },
                      ]
                    : ctx.data.students || []
                  ).map((s: Row) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {s.student_code || s.id.slice(-6)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Lớp
                <select name="class" defaultValue={editing.class_id} required>
                  {ctx.data.classes
                    ?.filter(
                      (c: Row) => !editing.id || c.id === editing.class_id,
                    )
                    .map((c: Row) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Học kỳ
                <select name="semester" defaultValue={editing.semester}>
                  {(editing.id ? [editing.semester] : [1, 2]).map((s) => (
                    <option key={s} value={s}>
                      Học kỳ {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Tên cột điểm
              <input
                name="title"
                required
                minLength={3}
                maxLength={200}
                defaultValue={editing.title}
              />
            </label>
            <div className="form-grid">
              <label>
                Điểm đạt
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  name="score"
                  required
                  defaultValue={editing.score}
                  readOnly={!!editing.session_id}
                />
              </label>
              <label>
                Điểm tối đa
                <input
                  type="number"
                  step="0.01"
                  min={0.01}
                  max={10000}
                  name="max"
                  required
                  defaultValue={editing.max_score}
                  readOnly={!!editing.session_id}
                />
              </label>
            </div>
            <label>
              Lý do điều chỉnh
              <textarea
                name="reason"
                required={!!editing.published_at}
                minLength={editing.published_at ? 5 : 0}
                maxLength={500}
              />
            </label>
            <button className="button" disabled={busy}>
              Lưu điểm
            </button>{" "}
            <button
              type="button"
              className="text-button"
              onClick={() => setEditing(null)}
            >
              Hủy
            </button>
          </form>
        </Modal>
      )}
      <Section title={teacher ? "Rà soát & công bố" : "Điểm đã công bố"}>
        <div className="directory-toolbar">
          <select
            aria-label="Lọc năm học"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            <option value="">Tất cả năm học</option>
            {[
              ...new Map(
                rows.map((r) => [r.academic_year_id, r.year_name]),
              ).entries(),
            ].map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc môn học trong sổ điểm"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option value="">Tất cả môn</option>
            {[
              ...new Map(
                rows.map((r) => [r.subject, r.subject_name || r.subject]),
              ).entries(),
            ].map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc học kỳ"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
          >
            <option value="">Cả năm</option>
            <option value="1">Học kỳ 1</option>
            <option value="2">Học kỳ 2</option>
          </select>
        </div>
        {visible.length === 0 ? (
          <Empty
            title="Chưa có điểm trong phạm vi này"
            children="Kết quả sẽ xuất hiện sau khi giáo viên công bố."
          />
        ) : (
          <div className="table-scroll">
            <ResponsiveTable className="gradebook-table">
              <thead>
                <tr>
                  {teacher && <th>Học sinh</th>}
                  <th>Năm học / lớp</th>
                  <th>Môn / học kỳ</th>
                  <th>Nội dung</th>
                  <th>Điểm</th>
                  <th>Trạng thái</th>
                  {teacher && <th />}
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    {teacher && (
                      <td>
                        {r.student_name}
                        <br />
                        {r.student_code || "Hồ sơ cũ chưa có mã"}
                      </td>
                    )}
                    <td>
                      {r.year_name}
                      <br />
                      {r.class_name}
                    </td>
                    <td>
                      {r.subject_name || r.subject} · HK{r.semester}
                    </td>
                    <td>
                      {r.title}
                      <br />
                      <small>
                        {r.session_id
                          ? "Từ bài kiểm tra"
                          : "Nhập ngoài hệ thống"}
                      </small>
                    </td>
                    <td>
                      <strong>
                        {r.max_score === 10
                          ? r.score
                          : `${r.score}/${r.max_score}`}
                      </strong>
                    </td>
                    <td>{r.published_at ? "Đã công bố" : "Bản nháp"}</td>
                    {teacher && (
                      <td>
                        <button
                          className="text-button"
                          onClick={() => setEditing(r)}
                        >
                          Điều chỉnh
                        </button>
                        {!r.published_at && (
                          <button
                            className="button secondary"
                            disabled={busy}
                            onClick={() => setPublishTarget(r)}
                          >
                            Công bố điểm này
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
          </div>
        )}
      </Section>
      {!teacher && (
        <Section title="Hành trình lớp học">
          {history.length ? (
            history.map((h) => (
              <p key={h.id}>
                {h.name} · Khối {h.grade} ·{" "}
                {h.year_name || "Chưa xác nhận năm học"} ·{" "}
                {h.ended_at ? "Đã kết thúc" : "Đang học"}
              </p>
            ))
          ) : (
            <p className="muted">Chưa có lịch sử được xác nhận.</p>
          )}
          <button
            className="button secondary"
            onClick={() => ctx.navigate("profile", student)}
          >
            Xem tiến bộ & nhận xét được chia sẻ
          </button>
        </Section>
      )}
    </>
  );
}
