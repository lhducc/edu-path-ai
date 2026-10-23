import {
  yearMetrics,
  previousAcademicYear,
  yearReportDraft,
} from "./schoolYearModel";
import type { Row } from "../../../shared/api/api";
import {
  admissionRows,
  yearReadOnly,
  cohortReadOnly,
  profileError,
  classEligibility,
  homeroomConflict,
} from "./setupAdmission";

export function loginName(name: string, code: string) {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[Đđ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return `${words.at(-1) || "hs"}${words
    .slice(0, -1)
    .map((w) => w[0])
    .join("")}${code.toLowerCase()}`;
}
export function studentCode(cohort: string, sequence: number) {
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > 999)
    throw Error(
      "Mỗi khóa dùng mã từ 001 đến 999; cần mở rộng quy tắc trước khi cấp thêm.",
    );
  return `${cohort}${String(sequence).padStart(3, "0")}`;
}
export function setupState(data: Row) {
  if (!data.setup) {
    const grades = [
      ...new Set(data.management.classes.map((c: Row) => c.grade)),
    ].map((n) => ({ id: String(n), name: `Khối ${n}` }));
    data.setup = {
      grades,
      templates: data.management.classes.map((c: Row) => ({
        id: c.id,
        name: c.name,
        grade: String(c.grade),
        sourceId:
          (
            {
              "preview-7a": "preview-6a",
              "preview-8a": "preview-7a",
              "preview-9a": "preview-8a",
            } as Record<string, string>
          )[c.id] || "",
      })),
      curriculum: Object.fromEntries(
        grades.map((g) => [g.id, data.subjects.map((s: Row) => s.code)]),
      ),
      cohorts: data.cohorts.map((c: Row, i: number) => ({
        ...c,
        name: `Khóa ${i + 1}`,
        code: `K${i + 1}`,
        next: 1,
      })),
      profiles: data.students.map((s: Row, i: number) => ({
        ...s,
        cohort_name: "Khóa 1",
        cohortId: data.cohorts[0].id,
        dob: `2015-0${(i % 8) + 1}-12`,
        previousClass: "",
        credentialsIssued: true,
      })),
      teaching: data.management.assignments
        .filter((a: Row) => a.role === "TEACHER")
        .map((a: Row) => ({
          userId: a.user_id,
          subject: a.subject,
          grades: [String(a.grade)],
        })),
      heads: data.management.assignments
        .filter((a: Row) => a.role === "SUBJECT_HEAD")
        .map((a: Row) => ({
          userId: a.user_id,
          subject: a.subject,
          grades: grades.map((g) => g.id),
        })),
      homeroom: {},
      drafts: {},
      eligibility: [],
    };
  }
  return data.setup as Row;
}
// Only called by the isolated, tab-local adapter. No real credential or persistence API.
export function setupRequest(
  data: Row,
  path: string,
  method: string,
  v: Row,
  id: () => string,
) {
  const s = setupState(data);
  const find = (rows: Row[], key: string) => {
    const r = rows.find((r) => r.id === key);
    if (!r) throw Error("Không tìm thấy dữ liệu.");
    return r;
  };
  const nonempty = (text: unknown) => {
    if (typeof text !== "string" || !text.trim())
      throw Error("Vui lòng điền đủ thông tin.");
    return text.trim();
  };
  if (path === "/setup" && method === "GET")
    return structuredClone({
      ...s,
      cohorts: s.cohorts,
      users: data.users,
      classes: data.management.classes,
      years: data.management.years,
      subjects: data.subjects,
      enrollments: data.enrollments,
      assignments: data.management.assignments,
      parentLinks: data.management.parent_links,
      classSubjects: data.management.class_subjects,
      yearSummaries: data.management.years.map((y: Row) => ({
        yearId: y.id,
        metrics: yearMetrics(data, y.id),
      })),
      sources: data.knowledge.map((k: Row) => ({
        id: k.id,
        subject: k.subject,
        grade: k.grade,
        status: k.status,
      })),
    });
  if (path === "/setup/subjects") {
    const code = nonempty(v.code).toUpperCase(),
      name = nonempty(v.name),
      grades: string[] = v.grades || [];
    if (!/^[A-Z][A-Z0-9_]{1,19}$/.test(code) || !grades.length)
      throw Error("Kiểm tra mã môn và chọn khối.");
    if (data.subjects.some((subject: Row) => subject.code === code))
      throw Error("Mã môn đã tồn tại.");
    grades.forEach((g) => find(s.grades, g));
    data.subjects.push({ code, name });
    grades.forEach((g) => {
      s.curriculum[g] = [...(s.curriculum[g] || []), code];
    });
    return {};
  }
  if (path === "/setup/template-range") {
    const grades: string[] = [...new Set<string>(v.grades || [])];
    const start = Number(v.start),
      end = Number(v.end),
      prefix = nonempty(v.prefix);
    if (
      !grades.length ||
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 1 ||
      end < start ||
      end - start > 25 ||
      !/^[A-Za-z]{1,5}$/.test(prefix)
    )
      throw Error("Chọn khối và dãy tên lớp hợp lệ (tối đa 26 lớp mỗi khối).");
    for (const grade of grades) find(s.grades, grade);
    for (const grade of grades)
      for (let n = start; n <= end; n++) {
        const name = `${grade}${prefix.toUpperCase()}${n}`;
        if (
          !s.templates.some(
            (t: Row) => t.name.toLowerCase() === name.toLowerCase(),
          )
        )
          s.templates.push({ id: id(), name, grade, sourceId: "" });
      }
    return {};
  }
  if (path === "/setup/open-year") {
    const year = find(data.management.years, v.yearId);
    if (year.status !== "PLANNING" || yearReadOnly(year))
      throw Error("Chỉ mở năm học đang chuẩn bị.");
    if (
      data.management.years.some(
        (y: Row) =>
          y.id !== year.id && y.status !== "PLANNING" && !yearReadOnly(y),
      )
    )
      throw Error("Tổng kết năm học đang hoạt động trước khi mở năm mới.");
    year.status = "ACTIVE";
    year.active = true;
    return {};
  }
  if (path === "/setup/year-report") {
    const year = find(data.management.years, v.yearId);
    if (yearReadOnly(year) || year.status === "PLANNING")
      throw Error("Chỉ soạn báo cáo cho năm học đang hoạt động.");
    const metrics = yearMetrics(data, year.id);
    const previous = previousAcademicYear(data.management.years, year);
    const text =
      v.text === undefined
        ? yearReportDraft(
            data.school.name,
            year,
            metrics,
            previous
              ? { name: previous.name, metrics: yearMetrics(data, previous.id) }
              : undefined,
          )
        : nonempty(v.text);
    if (text.length < 20 || text.length > 30000)
      throw Error("Báo cáo cần từ 20 đến 30.000 ký tự.");
    year.report = {
      text,
      metrics,
      updatedAt: new Date().toISOString(),
      reviewed: v.reviewed === true,
    };
    return structuredClone(year.report);
  }
  if (path === "/setup/close-year") {
    const year = find(data.management.years, v.yearId);
    if (yearReadOnly(year) || year.status === "PLANNING")
      throw Error("Năm học không ở trạng thái vận hành.");
    if (!year.report?.reviewed)
      throw Error(
        "Lưu và xác nhận đã rà soát báo cáo tổng kết trước khi đóng năm.",
      );
    if (
      JSON.stringify(year.report.metrics) !==
      JSON.stringify(yearMetrics(data, year.id))
    )
      throw Error(
        "Số liệu đã thay đổi. Soạn lại và rà soát báo cáo trước khi tổng kết.",
      );
    const classes = new Set(
      data.management.classes
        .filter((c: Row) => c.academic_year_id === year.id)
        .map((c: Row) => c.id),
    );
    if (
      [...data.sessions, ...Object.values(data.sessionDetails || {})].some(
        (session: any) =>
          classes.has(session.class_id) &&
          ["WAITING_ROOM", "IN_PROGRESS"].includes(session.state),
      )
    )
      throw Error(
        "Kết thúc các phiên kiểm tra đang mở trước khi tổng kết năm.",
      );
    year.status = "CLOSED";
    year.active = false;
    year.closedAt = new Date().toISOString();
    return {};
  }
  if (path === "/setup/grades") {
    const name = nonempty(v.name),
      gradeId = nonempty(v.code);
    if (s.grades.some((g: Row) => g.id === gradeId || g.name === name))
      throw Error("Khối đã tồn tại.");
    s.grades.push({ id: gradeId, name });
    s.curriculum[gradeId] = data.subjects.map((a: Row) => a.code);
    return {};
  }
  if (path === "/setup/templates") {
    if (v.id) {
      const target = find(s.templates, v.id);
      if (v.sourceId) {
        find(s.templates, v.sourceId);
        if (v.sourceId === v.id) throw Error("Lớp nguồn phải khác lớp đích.");
      }
      if (v.name !== undefined) {
        const name = nonempty(v.name);
        if (
          s.templates.some(
            (t: Row) =>
              t.id !== target.id &&
              t.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
          )
        )
          throw Error("Mẫu lớp đã tồn tại.");
        target.name = name;
      }
      if (v.sourceId !== undefined) target.sourceId = v.sourceId || "";
      return {};
    }
    const name = nonempty(v.name);
    find(s.grades, v.grade);
    if (
      s.templates.some(
        (t: Row) => t.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    )
      throw Error("Mẫu lớp đã tồn tại.");
    if (v.sourceId) find(s.templates, v.sourceId);
    s.templates.push({
      id: id(),
      name,
      grade: v.grade,
      sourceId: v.sourceId || "",
    });
    return {};
  }
  if (path === "/setup/cohorts") {
    const code = nonempty(v.code).toUpperCase();
    if (
      !/^[A-Z0-9]{1,12}$/.test(code) ||
      s.cohorts.some((c: Row) => c.code === code)
    )
      throw Error("Mã khóa cần duy nhất, chỉ gồm chữ không dấu và số.");
    if (
      !Number.isInteger(Number(v.entryYear)) ||
      Number(v.entryYear) < 1900 ||
      Number(v.entryYear) > 2200
    )
      throw Error("Năm nhập học không hợp lệ.");
    const cohort = {
      id: id(),
      code,
      name: nonempty(v.name),
      entry_year: Number(v.entryYear),
      next: 1,
      intakeStatus: s.cohorts.some(
        (c: Row) => c.entry_year > Number(v.entryYear),
      )
        ? "CLOSED"
        : "OPEN",
    };
    for (const previous of s.cohorts)
      if (previous.entry_year <= cohort.entry_year)
        previous.intakeStatus = "CLOSED";
    s.cohorts.push(cohort);
    return structuredClone(cohort);
  }
  if (path === "/setup/close-cohort") {
    const cohort = find(s.cohorts, v.cohortId);
    if (cohortReadOnly(cohort, data.management.years))
      throw Error("Khóa đã đóng tiếp nhận, chỉ được xem dữ liệu.");
    cohort.intakeStatus = "CLOSED";
    return {};
  }
  if (path === "/setup/profile-import") {
    const cohort = find(s.cohorts, v.cohortId);
    if (cohortReadOnly(cohort, data.management.years))
      throw Error("Khóa đã đóng tiếp nhận, chỉ được xem dữ liệu.");
    find(s.grades, v.entryGrade);
    if (
      v.entryYearId &&
      yearReadOnly(find(data.management.years, v.entryYearId))
    )
      throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
    const rows = admissionRows(String(v.text || ""));
    if (!rows.length || rows.length > 200)
      throw Error("Nhập từ 1–200 hồ sơ mỗi đợt.");
    const seen = [...s.profiles];
    const preview = rows.map((row, index) => {
      const candidate = { ...row, cohortId: cohort.id };
      const error = profileError(candidate, seen);
      seen.push(candidate);
      const code = studentCode(cohort.code, cohort.next + index);
      return { ...candidate, error, code, username: loginName(row.name, code) };
    });
    if (!v.confirm) return { rows: preview };
    if (preview.some((r) => r.error))
      throw Error(
        "Sửa các dòng lỗi trước khi xác nhận; chưa có hồ sơ nào được ghi.",
      );
    for (const row of preview)
      setupRequest(
        data,
        "/setup/profiles",
        "POST",
        { ...row, entryGrade: v.entryGrade, entryYearId: v.entryYearId },
        id,
      );
    return { count: preview.length };
  }
  if (path === "/setup/eligibility-batch") {
    const keys = [...new Set<string>(v.studentIds || [])];
    if (!keys.length || keys.length > 200)
      throw Error("Chọn từ 1–200 học sinh.");
    const staged = structuredClone(data);
    for (const studentId of keys)
      setupRequest(
        staged,
        "/setup/eligibility",
        "POST",
        { ...v, studentId },
        id,
      );
    s.eligibility = staged.setup.eligibility;
    return {};
  }
  if (path === "/setup/eligibility") {
    const year = find(data.management.years, v.yearId);
    find(s.profiles, v.studentId);
    find(s.grades, v.grade);
    if (yearReadOnly(year))
      throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
    if (!["PROMOTED", "RETAINED", "TRANSFER", "INITIAL"].includes(v.reason))
      throw Error("Cần chọn căn cứ xác nhận.");
    if (
      data.enrollments.some(
        (e: Row) =>
          e.student_id === v.studentId && e.year_id === year.id && !e.ended_at,
      )
    )
      throw Error("Học sinh đã được xếp lớp trong năm.");
    const previous = data.enrollments.find(
      (e: Row) =>
        e.student_id === v.studentId && e.year_id === year.previousYearId,
    );
    if (
      v.reason === "PROMOTED" &&
      (!previous || Number(v.grade) !== Number(previous.grade) + 1)
    )
      throw Error("Khối đích chưa phù hợp kết quả lên lớp.");
    if (
      v.reason === "RETAINED" &&
      (!previous || String(v.grade) !== String(previous.grade))
    )
      throw Error("Lưu ban cần đúng khối của năm nguồn.");
    s.eligibility ||= [];
    s.eligibility = s.eligibility.filter(
      (e: Row) => e.studentId !== v.studentId || e.yearId !== year.id,
    );
    s.eligibility.push({
      studentId: v.studentId,
      yearId: year.id,
      grade: v.grade,
      reason: v.reason,
    });
    return {};
  }
  if (path === "/setup/profiles") {
    const cohort = find(s.cohorts, v.cohortId),
      name = nonempty(v.name),
      dob = nonempty(v.dob);
    if (cohortReadOnly(cohort, data.management.years))
      throw Error("Khóa đã đóng tiếp nhận, chỉ được xem dữ liệu.");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dob) ||
      !Number.isFinite(Date.parse(dob)) ||
      new Date(dob).toISOString().slice(0, 10) !== dob ||
      dob > new Date().toISOString().slice(0, 10)
    )
      throw Error("Ngày sinh không hợp lệ.");
    if (
      s.profiles.some(
        (p: Row) =>
          p.name.toLowerCase() === name.toLowerCase() &&
          p.dob === dob &&
          p.cohortId === cohort.id,
      )
    )
      throw Error(
        "Đã có hồ sơ cùng tên/ngày sinh/khóa; hãy đối chiếu trước khi cấp mã mới.",
      );
    const error = profileError({ ...v, name, dob }, s.profiles);
    if (error) throw Error(error);
    const entryGrade = v.entryGrade || s.grades[0]?.id;
    find(s.grades, entryGrade);
    if (
      v.entryYearId &&
      yearReadOnly(find(data.management.years, v.entryYearId))
    )
      throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
    const code = studentCode(cohort.code, cohort.next);
    cohort.next++;
    const profile = {
      id: id(),
      name,
      dob,
      cohortId: cohort.id,
      cohort_name: cohort.name,
      student_code: code,
      username: loginName(name, code),
      credentialsIssued: false,
      previousClass: "",
      entryGrade,
      entryYearId: v.entryYearId || "",
      guardianName: String(v.guardianName || "").trim(),
      guardianPhone: String(v.guardianPhone || "").trim(),
      guardianRelationship: v.guardianRelationship || "Người giám hộ",
    };
    s.profiles.push(profile);
    return structuredClone(profile);
  }
  if (path === "/setup/years") {
    const name = nonempty(v.name);
    const yearKey = (text: string) =>
      text.toLowerCase().replace(/[–—]/g, "-").replace(/\s/g, "");
    if (
      data.management.years.some((y: Row) => yearKey(y.name) === yearKey(name))
    )
      throw Error("Năm học đã tồn tại.");
    const choices: Row[] =
      v.classes === undefined
        ? s.templates.map((t: Row) => ({ templateId: t.id, name: t.name }))
        : v.classes;
    if (!Array.isArray(choices) || !choices.length)
      throw Error("Chọn ít nhất một lớp để tạo năm học.");
    const selected: Row[] = choices.map((choice) => ({
      ...find(s.templates, choice.templateId),
      name: nonempty(choice.name),
      sourceClassId: choice.sourceClassId,
    }));
    if (
      new Set(selected.map((t) => t.id)).size !== selected.length ||
      new Set(selected.map((t) => t.name.toLocaleLowerCase())).size !==
        selected.length
    )
      throw Error("Danh sách lớp bị trùng. Hãy kiểm tra bản xem trước.");
    if (v.previousYearId) find(data.management.years, v.previousYearId);
    for (const template of selected) {
      find(s.grades, template.grade);
      if (template.sourceClassId) {
        const source = find(data.management.classes, template.sourceClassId);
        if (
          source.academic_year_id !== v.previousYearId ||
          ![Number(template.grade), Number(template.grade) - 1].includes(
            Number(source.grade),
          )
        )
          throw Error("Lớp nguồn không thuộc năm/khối phù hợp.");
      }
      if (
        template.sourceId &&
        v.previousYearId &&
        template.sourceClassId === undefined
      )
        find(s.templates, template.sourceId);
    }
    const year = {
      id: id(),
      name,
      status: "PLANNING",
      start_date: v.startDate,
      end_date: v.endDate,
      active: false,
      previousYearId: v.previousYearId || "",
    };
    if (v.previousYearId) find(data.management.years, v.previousYearId);
    data.management.years.push(year);
    for (const template of selected) {
      const cls = {
        id: id(),
        name: template.name,
        grade: /^\d+$/.test(template.grade)
          ? Number(template.grade)
          : template.grade,
        templateId: template.id,
        academic_year_id: year.id,
        year_name: name,
        student_count: 0,
        status: "DRAFT",
      };
      data.management.classes.push(cls);
      data.management.class_subjects.push(
        ...(s.curriculum[template.grade] || []).map((subject: string) => ({
          class_id: cls.id,
          subject,
        })),
      );
      s.drafts[cls.id] = {
        sourceClassId: "",
        proposedStudentIds: [],
        studentIds: [],
        homeroom: "",
        teachers: {},
      };
      if (
        template.sourceClassId ||
        (template.sourceId &&
          v.previousYearId &&
          template.sourceClassId === undefined)
      ) {
        const source = template.sourceClassId
          ? null
          : find(s.templates, template.sourceId);
        const old = template.sourceClassId
          ? find(data.management.classes, template.sourceClassId)
          : data.management.classes.find(
              (c: Row) =>
                c.academic_year_id === v.previousYearId &&
                (c.templateId === source?.id || c.name === source?.name),
            );
        s.drafts[cls.id] = {
          sourceClassId: old?.id || "",
          proposedStudentIds: data.enrollments
            .filter(
              (e: Row) =>
                e.year_id === v.previousYearId && e.class_id === old?.id,
            )
            .map((e: Row) => e.student_id),
          studentIds: [],
          homeroom: "",
          teachers: {},
        };
      }
    }
    return structuredClone(year);
  }
  if (path === "/setup/classes") {
    const year = find(data.management.years, v.yearId);
    const template = v.templateId
      ? find(s.templates, v.templateId)
      : {
          name: nonempty(v.name),
          grade: find(s.grades, String(v.grade)).id,
          id: "",
        };
    if (yearReadOnly(year))
      throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
    if (
      data.management.classes.some(
        (c: Row) =>
          c.academic_year_id === year.id &&
          c.name.toLowerCase() === template.name.toLowerCase(),
      )
    )
      throw Error("Lớp đã tồn tại trong năm học.");
    const cls = {
      id: id(),
      name: template.name,
      grade: /^\d+$/.test(template.grade)
        ? Number(template.grade)
        : template.grade,
      templateId: template.id,
      academic_year_id: year.id,
      year_name: year.name,
      student_count: 0,
      status: "DRAFT",
    };
    data.management.classes.push(cls);
    data.management.class_subjects.push(
      ...(s.curriculum[template.grade] || []).map((subject: string) => ({
        class_id: cls.id,
        subject,
      })),
    );
    return cls;
  }
  if (path === "/setup/class") {
    const cls = find(data.management.classes, v.classId);
    const year = find(data.management.years, cls.academic_year_id);
    if (yearReadOnly(year))
      throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
    if (
      v.revision !== undefined &&
      Number(v.revision) !== Number(cls.revision || 0)
    )
      throw Error(
        "Danh sách lớp đã thay đổi. Đóng và mở lại lớp để đối chiếu.",
      );
    if (
      v.staffOnly &&
      data.sessions.some(
        (session: Row) =>
          session.class_id === cls.id &&
          ["WAITING_ROOM", "IN_PROGRESS"].includes(session.state),
      )
    )
      throw Error("Kết thúc phòng kiểm tra trước khi đổi phân công.");
    const students = Array.from(new Set<string>(v.studentIds || []));
    students.forEach((key) => {
      const profile = find(s.profiles, key);
      const alreadyHere = data.enrollments.some(
        (e: Row) =>
          e.student_id === key &&
          e.class_id === cls.id &&
          e.year_id === year.id &&
          !e.ended_at,
      );
      if (
        !alreadyHere &&
        !classEligibility(
          { ...s, years: data.management.years, enrollments: data.enrollments },
          cls,
          profile,
        ).eligible
      )
        throw Error("Học sinh chưa được xác nhận đủ điều kiện vào khối này.");
      if (
        data.enrollments.some(
          (e: Row) =>
            e.student_id === key &&
            e.year_id === year.id &&
            !e.ended_at &&
            e.class_id !== cls.id,
        )
      )
        throw Error(
          "Học sinh đã thuộc lớp khác trong năm. Vui lòng đối chiếu trước.",
        );
    });
    if (v.homeroom) {
      const teacher = find(data.users, v.homeroom);
      if (!teacher.roles.includes("TEACHER"))
        throw Error("Chủ nhiệm phải là giáo viên.");
      if (
        !teacher.active ||
        homeroomConflict(
          { classes: data.management.classes, homeroom: s.homeroom },
          cls,
          teacher.id,
        )
      )
        throw Error(
          "Giáo viên đã chủ nhiệm lớp khác trong năm hoặc đã ngừng hoạt động.",
        );
    }
    const classSubjects: string[] =
      v.subjects ||
      data.management.class_subjects
        .filter((a: Row) => a.class_id === cls.id)
        .map((a: Row) => a.subject);
    if (
      !Array.isArray(classSubjects) ||
      classSubjects.length > 40 ||
      new Set(classSubjects).size !== classSubjects.length ||
      classSubjects.some(
        (code) => !data.subjects.some((subject: Row) => subject.code === code),
      )
    )
      throw Error("Kiểm tra danh sách môn học của lớp.");
    Object.entries(v.teachers || {}).forEach(([subject, teacher]) => {
      if (
        teacher &&
        (!classSubjects.includes(subject) ||
          !data.users.some((u: Row) => u.id === teacher && u.active) ||
          !s.teaching.some(
            (t: Row) =>
              t.userId === teacher &&
              t.subject === subject &&
              t.grades.includes(String(cls.grade)),
          ))
      )
        throw Error("Giáo viên không được phân công môn/khối này.");
    });
    const draft = {
      studentIds: students,
      homeroom: v.homeroom || "",
      teachers: v.teachers || {},
      sourceClassId: v.sourceClassId || "",
      subjects: classSubjects,
    };
    if (!v.confirm) {
      s.drafts[cls.id] = draft;
      cls.revision = Number(cls.revision || 0) + 1;
      return {};
    }
    if (cls.status !== "DRAFT" && !v.staffOnly)
      throw Error("Lớp đã hoạt động; thay đổi học vụ cần luồng riêng.");
    if (cls.status === "DRAFT" && !students.length)
      throw Error("Cần ít nhất một học sinh trước khi xác nhận.");
    data.management.class_subjects = [
      ...data.management.class_subjects.filter(
        (row: Row) => row.class_id !== cls.id,
      ),
      ...classSubjects.map((subject) => ({ class_id: cls.id, subject })),
    ];
    if (v.staffOnly && cls.status !== "DRAFT") {
      data.management.assignments = data.management.assignments.filter(
        (a: Row) => a.role !== "TEACHER" || a.class_id !== cls.id,
      );
      for (const [subject, teacher] of Object.entries(v.teachers || {}))
        if (teacher)
          data.management.assignments.push({
            user_id: teacher,
            user_name: find(data.users, String(teacher)).name,
            role: "TEACHER",
            subject,
            grade: cls.grade,
            class_id: cls.id,
            class_name: cls.name,
          });
      s.homeroom[cls.id] = draft.homeroom;
      cls.revision = Number(cls.revision || 0) + 1;
      return {};
    }
    // Avoid replacing live academic assignments: Stage 1 confirms only newly prepared classes.
    if (cls.status !== "DRAFT")
      throw Error("Lớp đã hoạt động; thay đổi học vụ cần luồng riêng.");
    if (!students.length)
      throw Error("Cần ít nhất một học sinh trước khi xác nhận.");
    data.enrollments = data.enrollments.filter(
      (e: Row) => !(e.class_id === cls.id && e.year_id === year.id),
    );
    students.forEach((studentId) =>
      data.enrollments.push({
        student_id: studentId,
        class_id: cls.id,
        class_name: cls.name,
        grade: cls.grade,
        year_id: year.id,
        year_name: year.name,
        ended_at: null,
      }),
    );
    data.enrollments.forEach((e: Row) => {
      if (
        students.includes(e.student_id) &&
        e.year_id === year.previousYearId &&
        !e.ended_at
      )
        e.ended_at = new Date().toISOString();
    });
    Object.entries(v.teachers || {})
      .filter(([, teacher]) => teacher)
      .forEach(([subject, teacher]) =>
        data.management.assignments.push({
          user_id: teacher,
          user_name: find(data.users, String(teacher)).name,
          role: "TEACHER",
          subject,
          grade: cls.grade,
          class_id: cls.id,
          class_name: cls.name,
        }),
      );
    s.homeroom[cls.id] = v.homeroom;
    cls.student_count = students.length;
    cls.status = "READY";
    cls.revision = Number(cls.revision || 0) + 1;
    s.drafts[cls.id] = draft;
    return {};
  }
  if (path === "/setup/credentials") {
    const profiles = Array.from(new Set<string>(v.studentIds || [])).map(
      (key) => find(s.profiles, key),
    );
    const eligible = profiles.filter((p) => !p.credentialsIssued);
    if (!eligible.length)
      throw Error("Các tài khoản này đã được cấp; không cấp lại khi đổi lớp.");
    if (
      eligible.some(
        (p) =>
          !data.enrollments.some(
            (e: Row) => e.student_id === p.id && !e.ended_at,
          ),
      )
    )
      throw Error(
        "Chỉ cấp tài khoản lần đầu sau khi học sinh đã được xếp lớp.",
      );
    if (
      eligible.some((p) => {
        const enrollment = data.enrollments.find(
          (e: Row) => e.student_id === p.id && !e.ended_at,
        );
        return yearReadOnly(
          data.management.years.find((y: Row) => y.id === enrollment?.year_id),
        );
      })
    )
      throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
    const credentials = eligible.map((p) => {
      p.credentialsIssued = true;
      const record = {
        id: p.id,
        name: p.name,
        username: p.username,
        roles: ["STUDENT"],
        active: true,
        mustChangePassword: true,
      };
      data.users.push(record);
      if (!data.students.some((a: Row) => a.id === p.id))
        data.students.push({ ...p });
      return {
        name: p.name,
        code: p.student_code,
        username: p.username,
        password: `Demo-${id()}!`,
        className: data.enrollments.find(
          (e: Row) => e.student_id === p.id && !e.ended_at,
        )?.class_name,
        yearName: data.enrollments.find(
          (e: Row) => e.student_id === p.id && !e.ended_at,
        )?.year_name,
        mustChangePassword: true,
      };
    });
    return credentials;
  }
  if (path === "/setup/release-homeroom") {
    const cls = find(data.management.classes, v.classId);
    const year = find(data.management.years, cls.academic_year_id);
    if (yearReadOnly(year))
      throw Error("Năm học đã kết thúc, chỉ được xem dữ liệu.");
    if (
      data.sessions.some(
        (session: Row) =>
          session.class_id === cls.id &&
          ["WAITING_ROOM", "IN_PROGRESS"].includes(session.state),
      )
    )
      throw Error("Kết thúc phòng kiểm tra trước khi đổi phân công.");
    delete s.homeroom[cls.id];
    if (s.drafts[cls.id]) s.drafts[cls.id].homeroom = "";
    return {};
  }
  if (path === "/setup/account-state" || path === "/setup/reset-account") {
    const user = find(data.users, v.userId);
    if (!user.active) throw Error("Tài khoản đã ngừng hoạt động.");
    if (path === "/setup/account-state") {
      user.mustChangePassword = false;
      return {};
    }
    user.mustChangePassword = true;
    return {
      name: user.name,
      username: user.username,
      password: `Demo-${id()}!`,
      mustChangePassword: true,
    };
  }
  if (path === "/setup/parent") {
    const profile = find(s.profiles, v.studentId);
    if (!profile.credentialsIssued)
      throw Error(
        "Cấp tài khoản học sinh trước khi bàn giao tài khoản gia đình.",
      );
    if (v.verified !== true)
      throw Error("Cần đối chiếu và xác minh đúng người, đúng quan hệ.");
    let parent = v.parentId ? find(data.users, v.parentId) : null;
    if (parent && (!parent.roles.includes("PARENT") || !parent.active))
      throw Error("Chọn tài khoản phụ huynh đang hoạt động.");
    const username = String(v.username || `ph.${profile.username}`)
      .trim()
      .toLowerCase();
    const name = parent ? parent.name : nonempty(v.name);
    if (
      !parent &&
      data.users.some((u: Row) => u.username.toLowerCase() === username)
    )
      throw Error("Username đã có; chọn đúng phụ huynh hiện hữu để liên kết.");
    const issued = !parent;
    if (!parent) {
      parent = {
        id: id(),
        name,
        username,
        phone: String(v.phone || "").trim(),
        roles: ["PARENT"],
        active: true,
        mustChangePassword: true,
      };
      data.users.push(parent);
    }
    if (
      !data.management.parent_links.some(
        (l: Row) => l.student_id === profile.id && l.parent_id === parent.id,
      )
    )
      data.management.parent_links.push({
        parent_id: parent.id,
        student_id: profile.id,
        parent_name: parent.name,
        student_name: profile.name,
        relationship: v.relationship || "Người giám hộ",
      });
    return issued ? { ...parent, password: `Demo-${id()}!` } : null;
  }
  if (path === "/setup/staff") {
    const name = nonempty(v.name),
      username = nonempty(v.username),
      role = v.role;
    if (!["TEACHER", "SUBJECT_HEAD", "ADMIN"].includes(role))
      throw Error("Vai trò không hợp lệ.");
    if (
      data.users.some(
        (u: Row) => u.username.toLowerCase() === username.toLowerCase(),
      )
    )
      throw Error("Tên đăng nhập đã tồn tại.");
    const subjects: string[] = [
      ...new Set<string>(
        v.subjects?.length ? v.subjects : v.subject ? [v.subject] : [],
      ),
    ];
    if (role === "TEACHER" && subjects.length > 2)
      throw Error("Giáo viên được chọn tối đa hai môn chuyên môn.");
    const grades: string[] =
      role === "TEACHER" ? s.grades.map((g: Row) => g.id) : v.grades || [];
    if (
      role !== "ADMIN" &&
      (!subjects.length ||
        subjects.some(
          (subject) => !data.subjects.some((a: Row) => a.code === subject),
        ) ||
        !grades.length ||
        grades.some((g) => !s.grades.some((a: Row) => a.id === g)))
    )
      throw Error("Chọn môn chuyên môn; tổ trưởng cần chọn phạm vi khối.");
    const dob = String(v.dob || "").trim(),
      phone = String(v.phone || "").trim(),
      email = String(v.email || "").trim(),
      address = String(v.address || "").trim();
    if (
      dob &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(dob) ||
        !Number.isFinite(Date.parse(dob)) ||
        new Date(dob).toISOString().slice(0, 10) !== dob ||
        dob > new Date().toISOString().slice(0, 10))
    )
      throw Error("Ngày sinh không hợp lệ.");
    if (
      phone &&
      (!/^[+0-9() .-]{8,20}$/.test(phone) ||
        phone.replace(/\D/g, "").length < 8 ||
        phone.replace(/\D/g, "").length > 15)
    )
      throw Error("Số điện thoại không hợp lệ.");
    if (
      email &&
      (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
    )
      throw Error("Email không hợp lệ.");
    if (address.length > 300) throw Error("Địa chỉ tối đa 300 ký tự.");
    const user = {
      id: id(),
      name,
      username,
      dob,
      phone,
      email,
      address,
      active: true,
      roles: [role],
      mustChangePassword: true,
    };
    data.users.push(user);
    if (role === "TEACHER")
      s.teaching.push(
        ...subjects.map((subject) => ({
          userId: user.id,
          subject,
          grades,
        })),
      );
    if (role === "SUBJECT_HEAD") {
      s.heads.push({ userId: user.id, subject: v.subject, grades: v.grades });
      data.management.assignments.push(
        ...v.grades.map((grade: string) => ({
          user_id: user.id,
          user_name: name,
          role,
          subject: v.subject,
          grade,
          class_id: "",
        })),
      );
    }
    return { ...user, password: `Demo-${id()}!` };
  }
  throw Error("Thao tác setup chưa được hỗ trợ.");
}
