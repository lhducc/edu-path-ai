import { yearReadOnly } from "./setupAdmission";
import { useState, useRef, useEffect } from "react";
import {
  UserRound,
  Search,
  ArrowLeft,
  Check,
  Users,
  Plus,
  X,
} from "lucide-react";
import { api, type Row } from "../../../shared/api/api";
import type { Context } from "../../../app/App";
import { Badge, Empty, Modal } from "../../../shared/ui/components";
import { Pagination } from "../../../shared/ui/Pagination";
import { classEligibility, homeroomConflict } from "./setupAdmission";
import { printClassReport } from "./classReport";
import { AccountHandover } from "./AccountHandover";

function Photo({ person }: { person?: Row }) {
  return (
    <span className="setup-profile-photo">
      {person?.avatarUrl ? (
        <img src={person.avatarUrl} alt="" />
      ) : (
        <UserRound size={24} />
      )}
    </span>
  );
}

export function ClassSetup({
  ctx,
  data: original,
  cls,
  close,
  reload,
}: {
  ctx: Context;
  data: Row;
  cls: Row;
  close: () => void;
  reload: () => Promise<void>;
}) {
  const [data, setData] = useState(original);
  const actualMembers = original.enrollments.filter(
    (e: Row) => e.class_id === cls.id && e.year_id === cls.academic_year_id,
  );
  const historical =
    actualMembers.length > 0 && actualMembers.every((e: Row) => !!e.ended_at);
  const actualIds = original.enrollments
    .filter(
      (e: Row) => e.class_id === cls.id && e.year_id === cls.academic_year_id,
    )
    .map((e: Row) => e.student_id);
  const actualStaff = Object.fromEntries(
    original.assignments
      .filter((a: Row) => a.role === "TEACHER" && a.class_id === cls.id)
      .map((a: Row) => [a.subject, a.user_id]),
  );
  const initialSubjects = [
    ...new Set<string>([
      ...(original.classSubjects || [])
        .filter((row: Row) => row.class_id === cls.id)
        .map((row: Row) => row.subject),
      ...Object.keys(actualStaff),
    ]),
  ].sort();
  const saved = {
    subjects: initialSubjects,
    studentIds: actualIds,
    homeroom: original.homeroom[cls.id] || "",
    teachers: actualStaff,
  };
  const [draft, setDraft] = useState<Row>(
    cls.status === "DRAFT"
      ? {
          ...saved,
          ...original.drafts[cls.id],
          subjects: original.drafts[cls.id]?.subjects || initialSubjects,
        }
      : saved,
  );
  const [mode, setMode] = useState("overview");
  const sheetRef = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const selecting = ["students", "homeroom", "teachers", "subjects"].includes(
    mode,
  );
  useEffect(() => {
    if (!selecting) return;
    const sheet = sheetRef.current;
    sheet?.querySelector<HTMLElement>("button,input,select")?.focus();
    return () => returnFocus.current?.focus();
  }, [selecting, mode]);
  const [subject, setSubject] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [cohortFilter, setCohortFilter] = useState("");
  const [studentFilter, setStudentFilter] = useState("");
  const [sourceClassId, setSource] = useState(() => {
    if (original.drafts[cls.id] && "sourceClassId" in original.drafts[cls.id])
      return original.drafts[cls.id].sourceClassId || "";
    const year = original.years.find((y: Row) => y.id === cls.academic_year_id);
    const template = original.templates.find(
      (t: Row) => t.id === cls.templateId,
    );
    const source = original.templates.find(
      (t: Row) => t.id === template?.sourceId,
    );
    return source && year?.previousYearId
      ? original.classes.find(
          (c: Row) =>
            c.academic_year_id === year.previousYearId &&
            (c.templateId === source.id || c.name === source.name),
        )?.id || ""
      : "";
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [credentials, setCredentials] = useState<Row[]>([]);
  const [release, setRelease] = useState<Row | null>(null);
  const [discard, setDiscard] = useState(false);
  const [outcomeBatch, setOutcomeBatch] = useState<string[]>([]);
  const year = data.years.find((y: Row) => y.id === cls.academic_year_id);
  const editable = !historical && !yearReadOnly(year);
  const preparing = cls.status === "DRAFT";
  const subjects: string[] = draft.subjects;
  const subjectsChanged =
    JSON.stringify([...subjects].sort()) !== JSON.stringify(initialSubjects);
  const person = (id: string) => data.users.find((u: Row) => u.id === id);
  const selectedProfiles = data.profiles.filter((p: Row) =>
    draft.studentIds.includes(p.id),
  );
  const previous = (id: string) =>
    data.enrollments.find(
      (e: Row) => e.student_id === id && e.year_id === year?.previousYearId,
    );
  const match = (text: string) =>
    text.toLocaleLowerCase().includes(query.toLocaleLowerCase());
  const candidates = data.profiles
    .filter((p: Row) => {
      if (draft.studentIds.includes(p.id)) return true;
      const outcome = (data.eligibility || []).find(
        (e: Row) => e.studentId === p.id && e.yearId === year.id,
      );
      if (outcome && String(outcome.grade) !== String(cls.grade)) return false;
      if (classEligibility(data, cls, p).eligible) return true;
      const old = previous(p.id);
      return (
        old &&
        [Number(cls.grade), Number(cls.grade) - 1].includes(Number(old.grade))
      );
    })
    .filter(
      (p: Row) =>
        (!sourceClassId || previous(p.id)?.class_id === sourceClassId) &&
        (!cohortFilter || p.cohortId === cohortFilter) &&
        (!studentFilter ||
          (studentFilter === "selected"
            ? draft.studentIds.includes(p.id)
            : studentFilter === "eligible"
              ? classEligibility(data, cls, p).eligible &&
                !data.enrollments.some(
                  (e: Row) =>
                    e.student_id === p.id &&
                    e.year_id === year.id &&
                    e.class_id !== cls.id &&
                    !e.ended_at,
                )
              : !draft.studentIds.includes(p.id))) &&
        match(`${p.name} ${p.student_code}`),
    );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(candidates.length / 8)),
  );
  const pageRows = candidates.slice((currentPage - 1) * 8, currentPage * 8);
  const otherClass = (id: string) =>
    data.enrollments.find(
      (e: Row) =>
        e.student_id === id &&
        e.year_id === year.id &&
        e.class_id !== cls.id &&
        !e.ended_at,
    );
  const canPick = (p: Row) =>
    classEligibility(data, cls, p).eligible && !otherClass(p.id);
  const needsOutcome = (p: Row) =>
    !classEligibility(data, cls, p).eligible &&
    !otherClass(p.id) &&
    !(data.eligibility || []).some(
      (e: Row) => e.studentId === p.id && e.yearId === year.id,
    );
  const staffCandidates = data.users.filter(
    (u: Row) =>
      u.active &&
      u.roles.includes("TEACHER") &&
      match(u.name) &&
      (mode === "homeroom" ||
        data.teaching.some(
          (t: Row) =>
            t.userId === u.id &&
            t.subject === subject &&
            t.grades.includes(String(cls.grade)),
        )),
  );
  const workload = (id: string) => [
    ...new Set(
      data.assignments
        .filter(
          (a: Row) =>
            a.role === "TEACHER" &&
            a.user_id === id &&
            data.classes.some(
              (c: Row) => c.id === a.class_id && c.academic_year_id === year.id,
            ),
        )
        .map((a: Row) => a.class_name),
    ),
  ];
  async function action(path: string, value: Row) {
    setBusy(true);
    setError("");
    try {
      const result = await api(path, "POST", value);
      const fresh = await api<Row>("/setup");
      setData(fresh);
      await reload();
      return result;
    } catch (e) {
      setError((e as Error).message);
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  async function save(confirm: boolean) {
    const result = await action("/setup/class", {
      ...draft,
      classId: cls.id,
      revision: cls.revision || 0,
      confirm,
      staffOnly: !preparing,
    });
    if (result !== undefined) {
      ctx.notify(
        confirm ? "Đã xác nhận lớp và phân công." : "Đã lưu bản nháp.",
        "success",
      );
      close();
    }
  }
  function open(next: string) {
    if (next !== "overview" && document.activeElement instanceof HTMLElement)
      returnFocus.current = document.activeElement;
    setMode(next);
    setQuery("");
    setPage(1);
    setError("");
  }
  const unissued = selectedProfiles.filter((p: Row) => !p.credentialsIssued);
  return (
    <>
      <Modal
        title={`${cls.name} · ${year?.name}`}
        close={() => {
          if (selecting) {
            open("overview");
            return;
          }
          if (
            JSON.stringify(draft) !==
            JSON.stringify(
              preparing
                ? {
                    ...saved,
                    ...original.drafts[cls.id],
                    subjects:
                      original.drafts[cls.id]?.subjects || initialSubjects,
                  }
                : saved,
            )
          )
            setDiscard(true);
          else close();
        }}
        busy={busy}
      >
        <div className="class-workspace setup-class-flow">
          <div className="setup-class-toolbar">
            <Badge tone={preparing ? "amber" : "blue"}>
              {!editable
                ? "Lịch sử lớp · chỉ xem"
                : preparing
                  ? "Bản nháp · chưa xếp lớp"
                  : "Đã xếp lớp"}
            </Badge>
            <span>
              {draft.studentIds.length} học sinh ·{" "}
              {Object.values(draft.teachers).filter(Boolean).length}/
              {subjects.length} môn có giáo viên
            </span>
          </div>
          {discard && (
            <div className="confirm-inline" role="alert">
              <p>
                Thay đổi trong sơ đồ lớp chưa được lưu. Đóng sẽ bỏ các lựa chọn
                đang sửa; xác nhận điều kiện học sinh và gỡ chủ nhiệm đã thực
                hiện vẫn được giữ.
              </p>
              <div className="setup-flow-actions">
                <button className="button secondary" onClick={close}>
                  Đóng và bỏ thay đổi
                </button>
                <button
                  className="button primary"
                  onClick={() => setDiscard(false)}
                >
                  Tiếp tục chỉnh
                </button>
              </div>
            </div>
          )}
          {mode === "review" && (
            <button className="text-button" onClick={() => open("overview")}>
              <ArrowLeft size={16} /> Về sơ đồ lớp
            </button>
          )}
          {(mode === "overview" || selecting) && (
            <div className="setup-class-diagram" inert={selecting}>
              <div className="setup-class-left">
                <h3>Giáo viên chủ nhiệm</h3>
                <section className="panel setup-person-card">
                  {!draft.homeroom && editable ? (
                    <button
                      className="setup-profile-photo setup-slot-add"
                      aria-label="Chọn giáo viên chủ nhiệm"
                      onClick={() => open("homeroom")}
                    >
                      <Plus />
                    </button>
                  ) : (
                    <Photo person={person(draft.homeroom)} />
                  )}
                  <div>
                    <strong>
                      {person(draft.homeroom)?.name || "Chưa phân công"}
                    </strong>
                  </div>
                  {editable && !!draft.homeroom && (
                    <button
                      className="text-button"
                      onClick={() => open("homeroom")}
                    >
                      {draft.homeroom ? "Thay đổi" : "Chọn giáo viên"}
                    </button>
                  )}
                </section>
                <section className="panel setup-roster-panel">
                  <div className="card-heading">
                    <h3>
                      <Users size={18} /> Học sinh · {selectedProfiles.length}
                    </h3>
                    {editable && preparing && (
                      <button
                        className="text-button"
                        onClick={() => open("students")}
                      >
                        Chọn học sinh
                      </button>
                    )}
                  </div>
                  <label className="search-control">
                    <Search size={17} />
                    <input
                      type="search"
                      placeholder="Tìm học sinh trong lớp"
                      aria-label="Tìm học sinh trong lớp"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <div className="setup-roster-scroll">
                    {selectedProfiles
                      .filter(
                        (p: Row) =>
                          selecting || match(`${p.name} ${p.student_code}`),
                      )
                      .map((p: Row) => (
                        <div className="setup-person-card" key={p.id}>
                          <Photo person={p} />
                          <div>
                            <strong>{p.name}</strong>
                            <small>{p.student_code}</small>
                          </div>
                        </div>
                      ))}
                    {!selectedProfiles.length && (
                      <Empty title="Chưa chọn học sinh" />
                    )}
                  </div>
                </section>
              </div>
              <section className="setup-subject-staff">
                <div className="card-heading">
                  <h3>Giáo viên bộ môn</h3>
                  {editable && (
                    <button
                      className="text-button"
                      onClick={() => open("subjects")}
                    >
                      Sửa môn học
                    </button>
                  )}
                </div>
                {subjects.map((s) => (
                  <article className="panel setup-person-card" key={s}>
                    {!draft.teachers[s] && editable ? (
                      <button
                        className="setup-profile-photo setup-slot-add"
                        aria-label={`Chọn giáo viên ${data.subjects.find((a: Row) => a.code === s)?.name}`}
                        onClick={() => {
                          setSubject(s);
                          open("teachers");
                        }}
                      >
                        <Plus />
                      </button>
                    ) : (
                      <Photo person={person(draft.teachers[s])} />
                    )}
                    <div>
                      <small>
                        {data.subjects.find((a: Row) => a.code === s)?.name}
                      </small>
                      <strong>
                        {person(draft.teachers[s])?.name || "Chưa phân công"}
                      </strong>
                      {editable && (
                        <button
                          className="text-button"
                          onClick={() => {
                            setSubject(s);
                            open("teachers");
                          }}
                        >
                          {draft.teachers[s] ? "Thay đổi" : "+ Chọn giáo viên"}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </section>
            </div>
          )}
          {error && !selecting && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {selecting && (
            <div className="class-sheet-layer">
              <button
                className="class-sheet-backdrop"
                aria-label="Trở về sơ đồ lớp"
                onClick={() => open("overview")}
              />
              <aside
                ref={sheetRef}
                className={`class-side-sheet from-left ${mode === "students" ? "student-picker-sheet" : ""}`}
                aria-label={
                  mode === "subjects"
                    ? "Môn học của lớp"
                    : mode === "students"
                      ? "Chọn học sinh"
                      : mode === "homeroom"
                        ? "Chọn giáo viên chủ nhiệm"
                        : `Chọn giáo viên ${data.subjects.find((a: Row) => a.code === subject)?.name}`
                }
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    open("overview");
                  }
                  if (e.key === "Tab") {
                    const nodes = Array.from(
                      sheetRef.current?.querySelectorAll<HTMLElement>(
                        "button:not(:disabled),input:not(:disabled),select:not(:disabled)",
                      ) || [],
                    );
                    const first = nodes[0],
                      last = nodes.at(-1);
                    if (e.shiftKey && document.activeElement === first) {
                      e.preventDefault();
                      last?.focus();
                    } else if (!e.shiftKey && document.activeElement === last) {
                      e.preventDefault();
                      first?.focus();
                    }
                  }
                }}
              >
                <div className="class-sheet-heading">
                  <h3>
                    {mode === "subjects"
                      ? "Môn học của lớp"
                      : mode === "students"
                        ? "Chọn học sinh"
                        : mode === "homeroom"
                          ? "Giáo viên chủ nhiệm"
                          : data.subjects.find((a: Row) => a.code === subject)
                              ?.name}
                  </h3>
                  <button
                    className="icon-button"
                    aria-label="Đóng bảng chọn"
                    onClick={() => open("overview")}
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="class-sheet-content">
                  {!!outcomeBatch.length && (
                    <div className="confirm-inline" role="alert">
                      <p>
                        Nhà trường đã xác nhận {outcomeBatch.length} em được học
                        khối {cls.grade} trong năm {year.name}? Thao tác này ghi
                        nhận kết quả lên lớp/lưu ban; chưa xếp các em vào lớp.
                      </p>
                      <div className="setup-flow-actions">
                        <button
                          className="button secondary"
                          onClick={() => setOutcomeBatch([])}
                        >
                          Hủy
                        </button>
                        <button
                          className="button primary"
                          disabled={busy}
                          onClick={async () => {
                            const source = previous(outcomeBatch[0]);
                            const result = await action(
                              "/setup/eligibility-batch",
                              {
                                studentIds: outcomeBatch,
                                yearId: year.id,
                                grade: String(cls.grade),
                                reason:
                                  Number(source?.grade) === Number(cls.grade)
                                    ? "RETAINED"
                                    : "PROMOTED",
                              },
                            );
                            if (result !== undefined) setOutcomeBatch([]);
                          }}
                        >
                          Xác nhận kết quả {outcomeBatch.length} em
                        </button>
                      </div>
                    </div>
                  )}
                  {error && (
                    <p className="form-error" role="alert">
                      {error}
                    </p>
                  )}
                  {mode === "subjects" && (
                    <>
                      <p>
                        Chọn các môn của lớp. Bỏ môn sẽ gỡ phân công giáo viên
                        môn đó khi lưu xác nhận.
                      </p>
                      <div className="setup-course-picker">
                        {data.subjects.map((course: Row) => (
                          <label
                            className="setup-course-choice"
                            key={course.code}
                          >
                            <input
                              type="checkbox"
                              checked={subjects.includes(course.code)}
                              onChange={(e) => {
                                const teachers = { ...draft.teachers };
                                if (!e.target.checked)
                                  delete teachers[course.code];
                                setDraft({
                                  ...draft,
                                  teachers,
                                  subjects: e.target.checked
                                    ? [...subjects, course.code]
                                    : subjects.filter(
                                        (code) => code !== course.code,
                                      ),
                                });
                              }}
                            />
                            <span>
                              <strong>{course.name}</strong>
                              <small>{course.code}</small>
                            </span>
                          </label>
                        ))}
                      </div>
                      {!data.subjects.length && (
                        <Empty title="Chưa có môn học trong danh mục trường" />
                      )}
                    </>
                  )}
                  {mode === "students" && (
                    <>
                      <div className="filter-grid">
                        <label>
                          Tìm học sinh
                          <input
                            type="search"
                            value={query}
                            onChange={(e) => {
                              setQuery(e.target.value);
                              setPage(1);
                            }}
                            placeholder="Tên hoặc mã học sinh"
                          />
                        </label>
                        <label>
                          Khóa học sinh
                          <select
                            value={cohortFilter}
                            onChange={(e) => {
                              setCohortFilter(e.target.value);
                              setPage(1);
                            }}
                          >
                            <option value="">Tất cả khóa</option>
                            {data.cohorts.map((cohort: Row) => (
                              <option key={cohort.id} value={cohort.id}>
                                {cohort.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Lựa chọn
                          <select
                            value={studentFilter}
                            onChange={(e) => {
                              setStudentFilter(e.target.value);
                              setPage(1);
                            }}
                          >
                            <option value="">Tất cả hồ sơ phù hợp</option>
                            <option value="selected">Đã chọn</option>
                            <option value="unselected">Chưa chọn</option>
                            <option value="eligible">Có thể xếp lớp</option>
                          </select>
                        </label>
                        {year.previousYearId && (
                          <label>
                            Lớp nguồn năm trước
                            <select
                              value={sourceClassId}
                              onChange={(e) => {
                                setSource(e.target.value);
                                setDraft({
                                  ...draft,
                                  sourceClassId: e.target.value,
                                });
                                setPage(1);
                              }}
                            >
                              <option value="">
                                Tất cả nguồn phù hợp khối {cls.grade}
                              </option>
                              {data.classes
                                .filter(
                                  (c: Row) =>
                                    c.academic_year_id ===
                                      year.previousYearId &&
                                    [
                                      Number(cls.grade),
                                      Number(cls.grade) - 1,
                                    ].includes(Number(c.grade)),
                                )
                                .map((c: Row) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                            </select>
                          </label>
                        )}
                      </div>
                      <div className="sheet-selection-count">
                        <strong>{draft.studentIds.length} em đã chọn</strong>
                      </div>
                      <details className="sheet-bulk-actions">
                        <summary>Thao tác hàng loạt</summary>{" "}
                        {mode === "students" &&
                          preparing &&
                          sourceClassId &&
                          pageRows.some((p: Row) => needsOutcome(p)) && (
                            <button
                              className="button secondary"
                              onClick={() =>
                                setOutcomeBatch(
                                  pageRows
                                    .filter((p: Row) => needsOutcome(p))
                                    .map((p: Row) => p.id),
                                )
                              }
                            >
                              Xác nhận kết quả khối cho các em trên trang
                            </button>
                          )}
                        <div className="setup-class-toolbar">
                          <button
                            className="text-button"
                            disabled={!preparing}
                            onClick={() =>
                              setDraft({
                                ...draft,
                                studentIds: [
                                  ...new Set([
                                    ...draft.studentIds,
                                    ...pageRows
                                      .filter(canPick)
                                      .map((p: Row) => p.id),
                                  ]),
                                ],
                              })
                            }
                          >
                            Chọn em hợp lệ trên trang
                          </button>
                          <button
                            className="text-button"
                            disabled={!preparing}
                            onClick={() =>
                              setDraft({ ...draft, studentIds: [] })
                            }
                          >
                            Bỏ chọn tất cả
                          </button>
                        </div>
                        {sourceClassId && (
                          <button
                            className="button secondary"
                            disabled={!preparing}
                            onClick={() =>
                              setDraft({
                                ...draft,
                                studentIds: [
                                  ...new Set([
                                    ...draft.studentIds,
                                    ...candidates
                                      .filter(canPick)
                                      .map((p: Row) => p.id),
                                  ]),
                                ],
                              })
                            }
                          >
                            Chọn học sinh đủ điều kiện từ lớp nguồn
                          </button>
                        )}
                      </details>
                      <div className="student-picker">
                        {pageRows.map((p: Row) => {
                          const eligible = classEligibility(data, cls, p);
                          const other = otherClass(p.id);
                          const old = previous(p.id);
                          return (
                            <div
                              className={`student-pick ${draft.studentIds.includes(p.id) ? "selected" : ""}`}
                              key={p.id}
                            >
                              <label className="setup-pick-label">
                                <input
                                  type="checkbox"
                                  aria-label={`Xếp lớp ${p.name}`}
                                  checked={draft.studentIds.includes(p.id)}
                                  disabled={
                                    !preparing ||
                                    !editable ||
                                    (!draft.studentIds.includes(p.id) &&
                                      !canPick(p))
                                  }
                                  onChange={(e) =>
                                    setDraft({
                                      ...draft,
                                      studentIds: e.target.checked
                                        ? [...draft.studentIds, p.id]
                                        : draft.studentIds.filter(
                                            (id: string) => id !== p.id,
                                          ),
                                    })
                                  }
                                />
                                <Photo person={p} />
                                <span>
                                  <strong>{p.name}</strong>
                                  <small>
                                    {p.student_code} · {p.dob}
                                  </small>
                                  <small>
                                    {other
                                      ? `Đã xếp ${other.class_name}`
                                      : eligible.label}
                                    {old ? ` · Trước: ${old.class_name}` : ""}
                                  </small>
                                </span>
                              </label>
                              {needsOutcome(p) && old && preparing && (
                                <button
                                  className="text-button"
                                  disabled={busy}
                                  onClick={async () => {
                                    await action("/setup/eligibility", {
                                      studentId: p.id,
                                      yearId: year.id,
                                      grade: String(cls.grade),
                                      reason:
                                        Number(old.grade) === Number(cls.grade)
                                          ? "RETAINED"
                                          : "PROMOTED",
                                    });
                                  }}
                                >
                                  Xác nhận{" "}
                                  {Number(old.grade) === Number(cls.grade)
                                    ? "lưu ban"
                                    : "lên lớp"}{" "}
                                  vào khối {cls.grade}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {!candidates.length && (
                        <Empty title="Không có hồ sơ phù hợp" />
                      )}
                      <Pagination
                        page={currentPage}
                        total={candidates.length}
                        size={8}
                        change={setPage}
                      />
                    </>
                  )}
                  {(mode === "homeroom" || mode === "teachers") && (
                    <>
                      <label>
                        Tìm giáo viên
                        <input
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                        />
                      </label>

                      <button
                        className="button secondary"
                        onClick={() => {
                          setDraft(
                            mode === "homeroom"
                              ? { ...draft, homeroom: "" }
                              : {
                                  ...draft,
                                  teachers: {
                                    ...draft.teachers,
                                    [subject]: "",
                                  },
                                },
                          );
                          open("overview");
                        }}
                      >
                        Để chưa phân công
                      </button>
                      <div className="setup-staff-picker">
                        {staffCandidates.map((u: Row) => {
                          const conflict =
                            mode === "homeroom"
                              ? homeroomConflict(data, cls, u.id)
                              : null;
                          const classes = workload(u.id);
                          return (
                            <article
                              className="panel setup-person-card"
                              key={u.id}
                            >
                              <Photo person={u} />
                              <div>
                                <strong>{u.name}</strong>
                                <small>
                                  {classes.length} lớp đang dạy
                                  {classes.length
                                    ? ` · ${classes.join(", ")}`
                                    : ""}
                                </small>
                                {conflict && (
                                  <small>
                                    Đang chủ nhiệm {conflict.name} · Không thể
                                    chọn thêm
                                  </small>
                                )}
                              </div>
                              <button
                                className="button secondary"
                                disabled={!!conflict || busy}
                                onClick={() => {
                                  setDraft(
                                    mode === "homeroom"
                                      ? { ...draft, homeroom: u.id }
                                      : {
                                          ...draft,
                                          teachers: {
                                            ...draft.teachers,
                                            [subject]: u.id,
                                          },
                                        },
                                  );
                                  open("overview");
                                }}
                              >
                                Chọn
                              </button>
                              {conflict && (
                                <button
                                  className="text-button"
                                  disabled={busy}
                                  onClick={() => setRelease(conflict)}
                                >
                                  Gỡ chủ nhiệm {conflict.name}
                                </button>
                              )}
                            </article>
                          );
                        })}
                      </div>
                      {!staffCandidates.length && (
                        <Empty title="Chưa có giáo viên phù hợp" />
                      )}
                      {release && (
                        <div className="confirm-inline" role="alert">
                          <p>
                            Gỡ giáo viên chủ nhiệm khỏi {release.name} (
                            {year.name})? Lớp đó sẽ ở trạng thái chưa phân công.
                          </p>
                          <div className="setup-flow-actions">
                            <button
                              className="button secondary"
                              onClick={() => setRelease(null)}
                            >
                              Hủy gỡ
                            </button>
                            <button
                              className="button primary"
                              disabled={busy}
                              onClick={async () => {
                                const result = await action(
                                  "/setup/release-homeroom",
                                  {
                                    classId: release.id,
                                  },
                                );
                                if (result !== undefined) setRelease(null);
                              }}
                            >
                              Xác nhận gỡ
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className="class-sheet-footer">
                  <button
                    className="button primary"
                    onClick={() => open("overview")}
                  >
                    Hoàn tất lựa chọn
                  </button>
                </div>
              </aside>
            </div>
          )}
          {mode === "review" && (
            <div className="panel setup-review">
              <h3>{preparing ? "Xác nhận xếp lớp" : "Xác nhận phân công"}</h3>
              <p>
                {draft.studentIds.length} học sinh · GVCN:{" "}
                {person(draft.homeroom)?.name || "Chưa phân công"} ·{" "}
                {Object.values(draft.teachers).filter(Boolean).length}/
                {subjects.length} môn có giáo viên.
              </p>
              {subjectsChanged && (
                <p className="scope-note">
                  Môn học sau khi lưu:{" "}
                  {subjects
                    .map(
                      (code) =>
                        data.subjects.find(
                          (course: Row) => course.code === code,
                        )?.name || code,
                    )
                    .join(", ") || "Chưa chọn môn"}
                  . Học sinh cần đăng nhập lại để nhận phạm vi môn mới.
                </p>
              )}
              <p>
                Thêm{" "}
                {
                  draft.studentIds.filter(
                    (id: string) => !actualIds.includes(id),
                  ).length
                }{" "}
                em, bỏ{" "}
                {
                  actualIds.filter(
                    (id: string) => !draft.studentIds.includes(id),
                  ).length
                }{" "}
                em so với danh sách đã xác nhận.
              </p>
              <div className="setup-flow-actions">
                <button
                  className="button secondary"
                  onClick={() => open("overview")}
                >
                  Kiểm tra lại
                </button>
                <button
                  className="button primary"
                  disabled={busy || !draft.studentIds.length}
                  onClick={() => save(true)}
                >
                  Đồng ý xác nhận
                </button>
              </div>
            </div>
          )}
          {(mode === "overview" || selecting) && (
            <div className="setup-flow-actions" inert={selecting}>
              <button
                className="button secondary"
                onClick={() => {
                  try {
                    printClassReport({
                      title: `${preparing ? "Bản nháp · " : ""}${cls.name} · ${year.name}`,
                      school: ctx.data.school?.name || "",
                      students: selectedProfiles,
                      teachers: [
                        {
                          role: "Giáo viên chủ nhiệm",
                          ...person(draft.homeroom),
                          name:
                            person(draft.homeroom)?.name || "Chưa phân công",
                        },
                        ...subjects.map((code) => ({
                          role:
                            data.subjects.find(
                              (course: Row) => course.code === code,
                            )?.name || code,
                          ...person(draft.teachers[code]),
                          name:
                            person(draft.teachers[code])?.name ||
                            "Chưa phân công",
                        })),
                      ],
                    });
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                In / Lưu PDF lớp
              </button>
              {!preparing &&
                selectedProfiles.some(
                  (profile: Row) => profile.credentialsIssued,
                ) && (
                  <button
                    className="button secondary"
                    onClick={() =>
                      setCredentials(
                        selectedProfiles
                          .filter((profile: Row) => profile.credentialsIssued)
                          .map((profile: Row) => ({
                            name: profile.name,
                            code: profile.student_code,
                            username: profile.username,
                            className: cls.name,
                            yearName: year.name,
                            issuedAccount: true,
                          })),
                      )
                    }
                  >
                    Xem / Xuất tài khoản
                  </button>
                )}
              {!preparing && unissued.length > 0 && editable && (
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={async () => {
                    const result = await action("/setup/credentials", {
                      studentIds: unissued.map((p: Row) => p.id),
                    });
                    if (result) setCredentials(result);
                  }}
                >
                  Cấp tài khoản cho {unissued.length} em chưa có
                </button>
              )}
              {preparing && editable && (
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() => save(false)}
                >
                  Lưu nháp
                </button>
              )}
              {editable && (
                <button
                  className="button primary"
                  disabled={busy}
                  onClick={() => open("review")}
                >
                  <Check size={16} />{" "}
                  {preparing ? "Xem thay đổi & xác nhận" : "Lưu phân công"}
                </button>
              )}
            </div>
          )}
        </div>
      </Modal>
      {!!credentials.length && (
        <AccountHandover
          rows={credentials}
          close={() => setCredentials([])}
          notify={ctx.notify}
        />
      )}
    </>
  );
}
