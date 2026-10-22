import type { Row } from "../../../shared/api/api";
export function yearMetrics(data: Row, yearId: string) {
  const classes: Row[] = (
    data.management?.classes ||
    data.classes ||
    []
  ).filter((c: Row) => c.academic_year_id === yearId);
  const ids = new Set(classes.map((c) => c.id));
  const enrollments: Row[] = (data.enrollments || []).filter(
    (e: Row) => e.year_id === yearId,
  );
  const staff: Row[] = (
    data.management?.assignments ||
    data.assignments ||
    []
  ).filter((a: Row) => ids.has(a.class_id) && a.role === "TEACHER");
  const grades: Row[] = (data.grades || []).filter(
    (g: Row) =>
      (g.academic_year_id || g.year_id) === yearId &&
      g.published_at &&
      Number.isFinite(g.score) &&
      g.max_score > 0,
  );
  return {
    classes: classes.length,
    students: new Set(enrollments.map((e) => e.student_id)).size,
    teachers: new Set(staff.map((a) => a.user_id)).size,
    readyClasses: classes.filter(
      (c) => c.status === "READY" || (!c.status && c.student_count > 0),
    ).length,
    publishedResults: grades.length,
    averageScore: grades.length
      ? Math.round(
          (grades.reduce((sum, g) => sum + (g.score / g.max_score) * 10, 0) /
            grades.length) *
            100,
        ) / 100
      : null,
  };
}
export function previousAcademicYear(years: Row[], year: Row) {
  return (
    years.find((y) => y.id === year.previousYearId) ||
    years
      .filter(
        (y) =>
          Number(String(y.name).slice(0, 4)) <
          Number(String(year.name).slice(0, 4)),
      )
      .sort((a, b) => String(b.name).localeCompare(String(a.name)))[0]
  );
}
export function yearReportDraft(
  schoolName: string,
  year: Row,
  current: ReturnType<typeof yearMetrics>,
  previous?: { name: string; metrics: ReturnType<typeof yearMetrics> },
) {
  const comparison = previous
    ? `So với năm học ${previous.name}, số lớp ${current.classes - previous.metrics.classes >= 0 ? "tăng" : "giảm"} ${Math.abs(current.classes - previous.metrics.classes)} lớp, số học sinh ${current.students - previous.metrics.students >= 0 ? "tăng" : "giảm"} ${Math.abs(current.students - previous.metrics.students)} em.`
    : "Chưa có năm học trước để đối chiếu.";
  const results = current.publishedResults
    ? `Có ${current.publishedResults} kết quả được công bố; điểm trung bình của các kết quả này là ${current.averageScore}/10.`
    : "Chưa có kết quả học tập được công bố trong phạm vi năm học để đánh giá thành tích.";
  return `BÁO CÁO TỔNG KẾT NĂM HỌC ${year.name}\n${schoolName}\n\nKính thưa quý thầy cô và quý vị,\n\nTrong năm học ${year.name}, nhà trường ghi nhận ${current.classes} lớp, ${current.students} học sinh đã xếp lớp và ${current.teachers} giáo viên được phân công giảng dạy. Có ${current.readyClasses}/${current.classes} lớp đã xác nhận thiết lập.\n\n${comparison}\n\n${results}\n\nTrong thời gian tới, nhà trường tiếp tục rà soát công tác tổ chức lớp, đội ngũ giảng dạy và chất lượng học tập dựa trên những kết quả đã được xác nhận.\n\nTrân trọng cảm ơn.`;
}
