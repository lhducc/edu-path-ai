import { StaffDirectory } from "./StaffDirectory";
import { SchoolYearWorkspace } from "./SchoolYearWorkspace";
import {
  StudentManagement,
  CohortWorkspace,
  StaffForm,
  CurriculumOverview,
} from "./SchoolManagementViews";
import { cohortReadOnly, yearReadOnly } from "./setupAdmission";
import { useEffect, useState, type FormEvent } from "react";
import { Plus, Users, UserRound, GraduationCap } from "lucide-react";
import { api, type Row } from "../../../shared/api/api";
import type { Context } from "../../../app/App";
import {
  Badge,
  Empty,
  Modal,
  SearchSelect,
} from "../../../shared/ui/components";
import { YearPreparation } from "./YearPreparation";
import { ProfileIntake } from "./ProfileIntake";
import { AccountHandover } from "./AccountHandover";
import { ClassSetup } from "./ClassSetup";

export function SchoolSetup({
  ctx,
  view,
  initialYear = "",
  initialSection = "",
}: {
  ctx: Context;
  view: string;
  initialYear?: string;
  initialSection?: string;
}) {
  const [data, setData] = useState<Row | null>(null);
  const [filter, setFilter] = useState(initialYear);
  const [gradeFilter, setGradeFilter] = useState("");
  const [modal, setModal] = useState("");
  const [cohortId, setCohortId] = useState(initialSection);
  const [activeClass, setActiveClass] = useState<Row | null>(null);
  const [studentDetail, setStudentDetail] = useState<Row | null>(null);
  const [credentials, setCredentials] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [templateEdit, setTemplateEdit] = useState<Row | null>(null);
  const [parentTarget, setParentTarget] = useState<Row | null>(null);
  const [staffDetail, setStaffDetail] = useState<Row | null>(null);
  const [resetTarget, setResetTarget] = useState<Row | null>(null);
  async function load() {
    setData(await api("/setup"));
  }
  useEffect(() => {
    load().catch((e) => ctx.notify(e.message));
  }, [ctx.data]);
  useEffect(() => {
    setFilter(view === "classes" ? initialYear : "");
    setModal("");
    setActiveClass(null);
    setCredentials([]);
    setError("");
  }, [view, initialYear]);
  async function mutate(path: string, value: Row, after?: (r: any) => void) {
    setBusy(true);
    setError("");
    try {
      const r = await api(path, "POST", value);
      await load();
      await ctx.reload();
      setModal("");
      after?.(r);
      ctx.notify("Đã lưu thay đổi.", "success");
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  function submit(
    e: FormEvent<HTMLFormElement>,
    path: string,
    extra: Row = {},
  ) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    mutate(path, {
      ...Object.fromEntries(f),
      ...extra,
      grades: f.getAll("grades"),
    });
  }
  if (!data) return <p role="status">Đang tải thông tin nhà trường…</p>;
  const d = data;
  const openedYears = d.years.filter((y: Row) => y.status !== "PLANNING");
  const year =
    openedYears.find((y: Row) => y.id === filter) ||
    openedYears.find((y: Row) => !yearReadOnly(y)) ||
    openedYears[0];
  const profiles: Row[] = d.profiles;
  const activeCohort =
    d.cohorts.find((c: Row) => c.id === cohortId) || d.cohorts.at(-1);
  const classFor = (p: Row) =>
    d.enrollments
      .filter((e: Row) => e.student_id === p.id && !e.ended_at)
      .at(-1)?.class_name || "Chưa xếp lớp";
  const label =
    (
      {
        years: "Năm học",
        settings: "Cài đặt trường",
        classes: "Lớp học",
        cohorts: "Khóa học sinh",
        intake: "Quản lý học sinh",
        accounts: "Quản lý học sinh",
        users: "Cán bộ nhà trường",
        assignments: "Phạm vi chuyên môn",
        subjects: "Chương trình theo khối",
      } as Record<string, string>
    )[view] || "Thiết lập nhà trường";
  const person = (id: string) =>
    d.users.find((u: Row) => u.id === id)?.name || "Chưa phân công";
  return (
    <div className="school-setup">
      <h1 className="sr-only">{label}</h1>
      {["cohorts", "users"].includes(view) && (
        <div className="management-heading school-feature-actions">
          <button
            className="button primary"
            onClick={() => {
              setError("");
              setModal(view === "cohorts" ? "cohort" : "staff");
            }}
          >
            <Plus size={17} />
            {view === "cohorts" ? "Tạo khóa" : "Thêm nhân sự"}
          </button>
        </div>
      )}
      {error && !modal && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {view === "cohorts" && (
        <CohortWorkspace
          data={d}
          activeId={cohortId}
          select={setCohortId}
          intake={() => {
            setCohortId(activeCohort.id);
            setModal("profile");
          }}
          detail={setStudentDetail}
          close={() => setModal("close-cohort")}
        />
      )}
      {["intake", "accounts"].includes(view) && (
        <StudentManagement
          data={d}
          busy={busy}
          initialTab={
            initialSection === "parents"
              ? "parents"
              : initialSection === "issue" || view === "accounts"
                ? "issue"
                : "students"
          }
          detail={setStudentDetail}
          parent={() => {
            setParentTarget(null);
            ctx.notify("");
            setModal("parent");
          }}
          reset={setResetTarget}
          issue={(ids) =>
            mutate("/setup/credentials", { studentIds: ids }, (r) =>
              setCredentials(r),
            )
          }
          handover={(profiles) =>
            setCredentials(
              profiles.map((profile) => {
                const enrollment = d.enrollments.find(
                  (row: Row) => row.student_id === profile.id && !row.ended_at,
                );
                return {
                  name: profile.name,
                  code: profile.student_code,
                  username: profile.username,
                  className: enrollment?.class_name || "",
                  yearName: enrollment?.year_name || "",
                  issuedAccount: true,
                };
              }),
            )
          }
          openCohorts={() => ctx.navigate("cohorts")}
        />
      )}
      {view === "years" && (
        <SchoolYearWorkspace
          error={error}
          data={d}
          busy={busy}
          run={mutate}
          create={() => setModal("year")}
          classes={(id) => ctx.navigate("classes", id)}
        />
      )}
      {view === "settings" && (
        <>
          <section className="panel school-name-panel">
            <h2>Thông tin nhà trường</h2>
            <form onSubmit={(e) => submit(e, "/admin/settings")}>
              <label>
                Tên trường
                <input
                  name="name"
                  required
                  defaultValue={ctx.data.school.name}
                />
              </label>
              <button className="button primary" disabled={busy}>
                Lưu thông tin
              </button>
            </form>
          </section>
          <section className="panel school-foundation">
            <div className="management-heading">
              <h2>Khối & mẫu lớp</h2>
              <div className="year-actions">
                <button
                  className="button secondary"
                  onClick={() => setModal("grade")}
                >
                  + Thêm khối
                </button>
                <button
                  className="button secondary"
                  onClick={() => setModal("template-range")}
                >
                  Thêm dãy mẫu lớp
                </button>
              </div>
            </div>
            {d.grades.map((g: Row) => (
              <div className="foundation-grade" key={g.id}>
                <h3>{g.name}</h3>
                <div className="foundation-templates">
                  {d.templates
                    .filter((t: Row) => t.grade === g.id)
                    .map((t: Row) => (
                      <button
                        className="foundation-template"
                        key={t.id}
                        aria-label={`Sửa mẫu ${t.name}`}
                        onClick={() => {
                          setTemplateEdit(t);
                          setError("");
                          setModal("template");
                        }}
                      >
                        {t.name}
                      </button>
                    ))}
                  <button
                    className="text-button"
                    onClick={() => {
                      setTemplateEdit(null);
                      setGradeFilter(g.id);
                      setModal("template");
                    }}
                    aria-label={`Thêm mẫu lớp ${g.name}`}
                  >
                    + Thêm mẫu
                  </button>
                </div>
              </div>
            ))}
          </section>
        </>
      )}
      {view === "classes" && (
        <>
          {!openedYears.length ? (
            <Empty title="Chưa có năm học">
              <button
                className="button primary"
                onClick={() => ctx.navigate("years")}
              >
                Chuẩn bị năm học
              </button>
            </Empty>
          ) : (
            <>
              <div className="toolbar class-year-toolbar">
                <label>
                  Năm học
                  <select
                    value={year?.id}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {openedYears.map((y: Row) => (
                      <option
                        key={y.id}
                        value={y.id}
                        disabled={modal === "class" && yearReadOnly(y)}
                      >
                        {y.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="button primary"
                  disabled={yearReadOnly(year)}
                  onClick={() => setModal("class")}
                >
                  + Thêm lớp trong năm
                </button>
              </div>
              {yearReadOnly(year) && (
                <p className="scope-note" role="status">
                  Năm học đã kết thúc · chỉ xem dữ liệu lịch sử.
                </p>
              )}
              <div className="grade-tabs" aria-label="Lọc lớp theo khối">
                {d.grades.map((g: Row) => (
                  <button
                    aria-pressed={(gradeFilter || d.grades[0]?.id) === g.id}
                    key={g.id}
                    onClick={() => setGradeFilter(g.id)}
                  >
                    {g.name}
                    <span>
                      {
                        d.classes.filter(
                          (c: Row) =>
                            c.academic_year_id === year?.id &&
                            String(c.grade) === g.id,
                        ).length
                      }
                    </span>
                  </button>
                ))}
              </div>
              {d.grades
                .filter((g: Row) => g.id === (gradeFilter || d.grades[0]?.id))
                .map((g: Row) => (
                  <section className="section class-group" key={g.id}>
                    <div className="section-heading">
                      <h2>{g.name}</h2>
                    </div>
                    <div className="setup-card-grid">
                      {d.classes
                        .filter(
                          (c: Row) =>
                            c.academic_year_id === year?.id &&
                            String(c.grade) === g.id,
                        )
                        .map((c: Row) => (
                          <button
                            className="panel class-setup-card"
                            key={c.id}
                            onClick={() => {
                              ctx.notify("");
                              setActiveClass(c);
                            }}
                          >
                            <div className="card-heading">
                              <GraduationCap />
                              <Badge
                                tone={c.status === "DRAFT" ? "amber" : "blue"}
                              >
                                {yearReadOnly(year)
                                  ? "Chỉ xem"
                                  : c.status === "DRAFT"
                                    ? "Đang chuẩn bị"
                                    : "Đang hoạt động"}
                              </Badge>
                            </div>
                            <h2>{c.name}</h2>
                            <p className="class-count">
                              <Users size={17} />
                              <strong>{c.student_count}</strong> học sinh
                            </p>
                            <small>Chủ nhiệm: {person(d.homeroom[c.id])}</small>
                            <span className="class-card-link">
                              {yearReadOnly(year)
                                ? "Xem chi tiết →"
                                : "Xem chi tiết & thiết lập →"}
                            </span>
                          </button>
                        ))}
                    </div>
                  </section>
                ))}
            </>
          )}
        </>
      )}
      {["users", "assignments"].includes(view) && (
        <StaffDirectory
          data={d}
          userId={ctx.user.id}
          detail={setStaffDetail}
          reset={setResetTarget}
          assign={() => ctx.navigate("classes")}
        />
      )}
      {view === "subjects" && (
        <>
          <div className="management-heading school-feature-actions">
            <button
              className="button primary"
              onClick={() => setModal("subject")}
            >
              <Plus size={17} />
              Thêm môn học
            </button>
          </div>
          <CurriculumOverview data={d} />
        </>
      )}
      {activeClass && (
        <ClassSetup
          ctx={ctx}
          data={d}
          cls={activeClass}
          close={() => setActiveClass(null)}
          reload={async () => {
            await load();
            await ctx.reload();
          }}
        />
      )}
      {staffDetail && (
        <Modal title="Hồ sơ nhân sự" close={() => setStaffDetail(null)}>
          <div className="identity-heading">
            <span className="avatar">
              <UserRound />
            </span>
            <h2>{staffDetail.name}</h2>
          </div>
          <dl className="student-facts">
            {[
              ["Tên đăng nhập", staffDetail.username],
              ["Ngày sinh", staffDetail.dob?.split("-").reverse().join("/")],
              ["Số điện thoại", staffDetail.phone],
              ["Email", staffDetail.email],
              ["Địa chỉ", staffDetail.address],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || "Chưa cập nhật"}</dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
      {studentDetail && (
        <Modal title="Hồ sơ học sinh" close={() => setStudentDetail(null)}>
          <div className="identity-heading">
            <span className="avatar">
              <UserRound size={24} />
            </span>
            <div>
              <h2>{studentDetail.name}</h2>
              <span className="muted">Thông tin học sinh</span>
            </div>
          </div>
          <dl className="student-facts">
            <div>
              <dt>Mã học sinh</dt>
              <dd>{studentDetail.student_code}</dd>
            </div>
            <div>
              <dt>Ngày sinh</dt>
              <dd>
                {studentDetail.dob?.split("-").reverse().join("/") ||
                  "Chưa cập nhật"}
              </dd>
            </div>
            <div>
              <dt>Khóa</dt>
              <dd>{studentDetail.cohort_name}</dd>
            </div>
            <div>
              <dt>Lớp hiện tại</dt>
              <dd>{classFor(studentDetail)}</dd>
            </div>
            <div>
              <dt>Khối đầu vào</dt>
              <dd>{studentDetail.entryGrade || "Chưa bổ sung"}</dd>
            </div>
          </dl>
          <h3>Gia đình đồng hành</h3>
          {studentDetail.guardianName && (
            <div className="scope-note">
              {studentDetail.guardianName} ·{" "}
              {studentDetail.guardianPhone || "Chưa có SĐT"} · Thông tin hồ sơ,
              chưa tự cấp quyền.
            </div>
          )}
          <div className="family-links">
            {d.parentLinks
              .filter((l: Row) => l.student_id === studentDetail.id)
              .map((l: Row, i: number) => (
                <div className="panel" key={i}>
                  <span className="avatar">{person(l.parent_id)[0]}</span>
                  <strong>{person(l.parent_id)}</strong>
                  <p>{l.relationship || "Phụ huynh"}</p>
                  <small>
                    {d.users.find((u: Row) => u.id === l.parent_id)?.phone}
                  </small>
                </div>
              ))}
          </div>
          {!d.parentLinks.some(
            (l: Row) => l.student_id === studentDetail.id,
          ) && <p>Chưa có liên kết phụ huynh.</p>}
          {studentDetail.credentialsIssued &&
            !(view === "cohorts" && cohortReadOnly(activeCohort, d.years)) && (
              <div className="setup-flow-actions">
                <button
                  className="button secondary"
                  onClick={() => {
                    setParentTarget(studentDetail);
                    setStudentDetail(null);
                    setModal("parent");
                  }}
                >
                  Cấp / liên kết người giám hộ
                </button>
                <button
                  className="button secondary"
                  onClick={() => {
                    setResetTarget(
                      d.users.find((u: Row) => u.id === studentDetail.id),
                    );
                    setStudentDetail(null);
                  }}
                >
                  Đặt lại mật khẩu
                </button>
              </div>
            )}
        </Modal>
      )}
      {resetTarget && (
        <Modal title="Đặt lại mật khẩu tạm?" close={() => setResetTarget(null)}>
          <p className="setup-reset-confirm">
            Đặt mật khẩu tạm mới cho {resetTarget.name} ({resetTarget.username}
            ). Mật khẩu hiện tại không thể xem lại. Người dùng cần đổi mật khẩu
            ở lần đăng nhập tiếp theo.
          </p>
          <div className="setup-flow-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setResetTarget(null)}
            >
              Hủy
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                mutate(
                  "/setup/reset-account",
                  { userId: resetTarget.id },
                  (r) => {
                    setResetTarget(null);
                    setCredentials([r]);
                  },
                )
              }
            >
              Xác nhận đặt lại
            </button>
          </div>
        </Modal>
      )}
      {!!credentials.length && (
        <AccountHandover
          rows={credentials}
          close={() => setCredentials([])}
          notify={ctx.notify}
        />
      )}
      {modal && (
        <Modal
          title={
            (
              {
                profile: "Nhập hồ sơ học sinh",
                "close-cohort": "Đóng tiếp nhận khóa?",
                cohort: "Tạo khóa mới",
                grade: "Thêm khối",
                template: "Thêm mẫu lớp",
                "template-range": "Thêm dãy mẫu lớp",
                year: "Chuẩn bị năm học mới",
                subject: "Thêm môn học",
                staff: "Thêm nhân sự",
                parent: "Phụ huynh & liên kết con",
                class: "Thêm lớp trong năm học",
              } as Record<string, string>
            )[modal]
          }
          close={() => setModal("")}
          busy={busy}
        >
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {modal === "profile" && (
            <ProfileIntake
              data={d}
              initialCohortId={activeCohort?.id}
              lockCohort
              cancel={() => setModal("")}
              done={async () => {
                await load();
                await ctx.reload();
                setModal("");
                ctx.notify(
                  "Đã lưu hồ sơ; chưa xếp lớp hoặc cấp tài khoản.",
                  "success",
                );
              }}
            />
          )}
          {modal === "close-cohort" && (
            <>
              <p>
                Đóng tiếp nhận {activeCohort?.name}? Hồ sơ trong khóa chỉ được
                xem tại màn tiếp nhận; tài khoản và việc học của học sinh được
                giữ nguyên.
              </p>
              <div className="setup-flow-actions">
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() => setModal("")}
                >
                  Quay lại
                </button>
                <button
                  className="button primary"
                  disabled={busy}
                  onClick={() =>
                    mutate("/setup/close-cohort", { cohortId: activeCohort.id })
                  }
                >
                  Đóng tiếp nhận
                </button>
              </div>
            </>
          )}
          {modal === "cohort" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                mutate(
                  "/setup/cohorts",
                  Object.fromEntries(new FormData(e.currentTarget)),
                  (created) => {
                    setCohortId(created.id);
                    setModal("profile");
                  },
                );
              }}
            >
              <label>
                Tên khóa
                <input
                  name="name"
                  defaultValue={`Khóa ${d.cohorts.length + 1}`}
                  required
                />
              </label>
              <label>
                Mã khóa
                <input
                  name="code"
                  defaultValue={`K${d.cohorts.length + 1}`}
                  required
                  pattern="[A-Za-z0-9]{1,12}"
                />
              </label>
              <label>
                Năm nhập học
                <input
                  type="number"
                  name="entryYear"
                  defaultValue={new Date().getFullYear()}
                  min={1900}
                  max={2200}
                  required
                />
              </label>
              {d.cohorts.some((c: Row) => c.intakeStatus !== "CLOSED") && (
                <label className="confirmation-label">
                  <input type="checkbox" required />
                  Đóng tiếp nhận các khóa trước khi tạo khóa mới.
                </label>
              )}
              <button className="button primary" disabled={busy}>
                Tạo khóa và nhập hồ sơ
              </button>
            </form>
          )}
          {modal === "grade" && (
            <form onSubmit={(e) => submit(e, "/setup/grades")}>
              <label>
                Mã khối
                <input name="code" placeholder="Ví dụ: 10" required />
              </label>
              <label>
                Tên hiển thị
                <input name="name" placeholder="Ví dụ: Khối 10" required />
              </label>
              <button className="button primary" disabled={busy}>
                Thêm khối
              </button>
            </form>
          )}
          {modal === "template" && (
            <form
              onSubmit={(e) =>
                submit(
                  e,
                  "/setup/templates",
                  templateEdit ? { id: templateEdit.id } : {},
                )
              }
            >
              <label>
                Tên lớp
                <input
                  name="name"
                  placeholder="Ví dụ: 6A1 hoặc 6A"
                  defaultValue={templateEdit?.name || ""}
                  required
                  maxLength={50}
                />
              </label>
              <label>
                Khối
                <select
                  name="grade"
                  defaultValue={templateEdit?.grade || gradeFilter}
                  disabled={!!templateEdit}
                >
                  {d.grades.map((g: Row) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <button className="button primary" disabled={busy}>
                Lưu mẫu lớp
              </button>
            </form>
          )}
          {modal === "template-range" && (
            <form onSubmit={(e) => submit(e, "/setup/template-range")}>
              <fieldset className="staff-grade-scope">
                <legend>Khối áp dụng</legend>
                <div className="staff-grade-options">
                  {d.grades.map((g: Row) => (
                    <label className="confirmation-label" key={g.id}>
                      <input
                        type="checkbox"
                        name="grades"
                        value={g.id}
                        defaultChecked
                      />
                      {g.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="staff-fields">
                <label>
                  Ký hiệu lớp
                  <input
                    name="prefix"
                    defaultValue="A"
                    pattern="[A-Za-z]{1,5}"
                    required
                  />
                </label>
                <label>
                  Bắt đầu từ
                  <input
                    type="number"
                    name="start"
                    defaultValue={1}
                    min={1}
                    required
                  />
                </label>
                <label>
                  Đến số
                  <input
                    type="number"
                    name="end"
                    defaultValue={9}
                    min={1}
                    required
                  />
                </label>
              </div>
              <button className="button primary" disabled={busy}>
                Tạo dãy mẫu lớp
              </button>
            </form>
          )}
          {modal === "class" && year && (
            <form
              onSubmit={(e) => submit(e, "/setup/classes", { yearId: year.id })}
            >
              <p>
                <strong>{year.name}</strong>
              </p>
              <label>
                Tên lớp
                <input
                  name="name"
                  placeholder="Ví dụ: 6A10"
                  maxLength={50}
                  required
                />
              </label>
              <label>
                Khối
                <select
                  name="grade"
                  defaultValue={gradeFilter || d.grades[0]?.id}
                >
                  {d.grades.map((g: Row) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="button primary"
                disabled={busy || yearReadOnly(year)}
              >
                Thêm lớp
              </button>
            </form>
          )}
          {modal === "subject" && (
            <form onSubmit={(e) => submit(e, "/setup/subjects")}>
              <label>
                Mã môn
                <input
                  name="code"
                  required
                  maxLength={20}
                  pattern="[A-Za-z][A-Za-z0-9_]{1,19}"
                />
              </label>
              <label>
                Tên môn
                <input name="name" required maxLength={100} />
              </label>
              <fieldset>
                <legend>Khối áp dụng</legend>
                {d.grades.map((g: Row) => (
                  <label className="confirmation-label" key={g.id}>
                    <input name="grades" type="checkbox" value={g.id} />
                    {g.name}
                  </label>
                ))}
              </fieldset>
              <button className="button primary" disabled={busy}>
                Lưu môn học
              </button>
            </form>
          )}
          {modal === "year" && (
            <YearPreparation
              data={d}
              busy={busy}
              cancel={() => setModal("")}
              addTemplate={() => {
                setTemplateEdit(null);
                setModal("template");
              }}
              save={async (value) => {
                await mutate("/setup/years", value);
              }}
            />
          )}
          {modal === "staff" && (
            <StaffForm
              data={d}
              busy={busy}
              save={(value) =>
                mutate("/setup/staff", value, (r) => setCredentials([r]))
              }
            />
          )}
          {modal === "parent" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                mutate(
                  "/setup/parent",
                  { ...Object.fromEntries(f), verified: true },
                  (r) => {
                    if (r?.password) setCredentials([r]);
                    setParentTarget(null);
                  },
                );
              }}
            >
              <SearchSelect
                label="Phụ huynh đã có tài khoản"
                name="parentId"
                required={false}
                options={[
                  ...d.users
                    .filter((u: Row) => u.roles.includes("PARENT"))
                    .map((u: Row) => ({
                      value: u.id,
                      label: `${u.name} · ${u.phone || u.username}`,
                    })),
                ]}
              />
              <label>
                Họ tên (nếu cấp mới)
                <input
                  name="name"
                  defaultValue={parentTarget?.guardianName || ""}
                />
              </label>
              <label>
                Tên đăng nhập (nếu cấp mới)
                <input
                  name="username"
                  defaultValue={
                    parentTarget ? `ph.${parentTarget.username}` : ""
                  }
                />
              </label>
              <label>
                Số điện thoại liên hệ
                <input
                  name="phone"
                  type="tel"
                  defaultValue={parentTarget?.guardianPhone || ""}
                />
              </label>
              <label>
                Quan hệ
                <select name="relationship">
                  <option>Cha</option>
                  <option>Mẹ</option>
                  <option>Người giám hộ</option>
                </select>
              </label>
              {!parentTarget && (
                <SearchSelect
                  label="Học sinh liên kết"
                  name="studentId"
                  options={profiles
                    .filter((p) => p.credentialsIssued)
                    .map((p) => ({
                      value: p.id,
                      label: `${p.name} · ${p.student_code}`,
                    }))}
                />
              )}
              {parentTarget && (
                <>
                  <input
                    type="hidden"
                    name="studentId"
                    value={parentTarget.id}
                  />
                  <p className="scope-note">
                    Liên kết cho {parentTarget.name} ·{" "}
                    {parentTarget.student_code}. Tài khoản gắn người giám hộ
                    được xác minh, không tự gộp theo SĐT.
                  </p>
                </>
              )}
              <label className="confirmation-label">
                <input type="checkbox" required />
                Tôi đã đối chiếu và xác minh đúng người, đúng quan hệ.
              </label>
              <button className="button primary" disabled={busy}>
                Lưu liên kết
              </button>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
