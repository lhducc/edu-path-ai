import type { Row } from "../../../shared/api/api";

export function yearReadOnly(
  year?: Row,
  today = new Date().toLocaleDateString("sv-SE"),
): boolean {
  if (!year) return true;
  const end = year.end_date || year.endDate;
  return (
    ["CLOSED", "ARCHIVED"].includes(year.status) ||
    (!!end && String(end).slice(0, 10) < today)
  );
}

export function cohortReadOnly(
  cohort: Row | undefined,
  years: Row[] = [],
): boolean {
  if (!cohort) return true;
  if (["CLOSED", "ARCHIVED"].includes(cohort.intakeStatus)) return true;
  const intakeYear = years.find(
    (y: Row) =>
      Number(String(y.start_date || y.name || "").slice(0, 4)) ===
      Number(cohort.entry_year),
  );
  return !!intakeYear && yearReadOnly(intakeYear);
}

export function admissionRows(text: string): Row[] {
  return text
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line, index) => {
      const [
        name = "",
        dob = "",
        guardianName = "",
        guardianPhone = "",
        ...extra
      ] = line.split("\t").map((v) => v.trim());
      return {
        line: index + 1,
        name,
        dob,
        guardianName,
        guardianPhone,
        extra: extra.length,
      };
    });
}

export function profileError(row: Row, existing: Row[]): string {
  if (!row.name?.trim() || row.name.trim().length > 150)
    return "Họ tên cần từ 1–150 ký tự.";
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(row.dob || "") ||
    !Number.isFinite(Date.parse(row.dob)) ||
    new Date(row.dob).toISOString().slice(0, 10) !== row.dob ||
    row.dob > new Date().toISOString().slice(0, 10)
  )
    return "Ngày sinh cần đúng YYYY-MM-DD và không ở tương lai.";
  if (row.extra) return "Tối đa 4 cột: Họ tên, Ngày sinh, Người giám hộ, SĐT.";
  if (
    row.guardianPhone &&
    (!row.guardianName || !/^[+\d][\d\s().-]{7,19}$/.test(row.guardianPhone))
  )
    return "Kiểm tra tên và số điện thoại người giám hộ.";
  if (
    existing.some(
      (p) =>
        p.cohortId === row.cohortId &&
        p.name.trim().toLocaleLowerCase() ===
          row.name.trim().toLocaleLowerCase() &&
        p.dob === row.dob,
    )
  )
    return "Trùng tên/ngày sinh/khóa; cần đối chiếu hồ sơ.";
  return "";
}

export function classEligibility(
  data: Row,
  cls: Row,
  profile: Row,
): { eligible: boolean; label: string } {
  const year = data.years.find((y: Row) => y.id === cls.academic_year_id);
  const record = (data.eligibility || []).find(
    (e: Row) => e.studentId === profile.id && e.yearId === year?.id,
  );
  if (record)
    return {
      eligible: String(record.grade) === String(cls.grade),
      label: `${record.reason === "RETAINED" ? "Đã xác nhận lưu ban" : "Đã xác nhận"} · Khối ${record.grade}`,
    };
  const enrolled = data.enrollments.some(
    (e: Row) => e.student_id === profile.id,
  );
  return {
    eligible:
      !enrolled &&
      String(profile.entryGrade || "6") === String(cls.grade) &&
      (!profile.entryYearId || profile.entryYearId === year?.id),
    label: enrolled ? "Cần xác nhận kết quả năm trước" : "Hồ sơ đầu vào",
  };
}

export function homeroomConflict(
  data: Row,
  cls: Row,
  userId: string,
): Row | undefined {
  return data.classes.find(
    (c: Row) =>
      c.id !== cls.id &&
      c.academic_year_id === cls.academic_year_id &&
      data.homeroom[c.id] === userId,
  );
}
