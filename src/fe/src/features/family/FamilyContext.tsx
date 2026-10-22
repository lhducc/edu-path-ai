import { useEffect, useState } from "react";
import { api, type Row } from "../../shared/api/api";
import type { Context } from "../../app/App";

export function FamilyContext({
  ctx,
  progress = true,
}: {
  ctx: Context;
  progress?: boolean;
}) {
  const [history, setHistory] = useState<Row[]>([]);
  const [grades, setGrades] = useState<Row[]>([]);
  const student = ctx.parentStudentId || "";
  useEffect(() => {
    let active = true;
    setHistory([]);
    setGrades([]);
    if (!student || ctx.preview) return;
    Promise.all([
      api<Row[]>(`/students/${student}/enrollments`),
      progress
        ? api<Row[]>(`/gradebook?studentId=${encodeURIComponent(student)}`)
        : Promise.resolve([]),
    ])
      .then(([enrollments, scores]) => {
        if (!active) return;
        setHistory(enrollments);
        setGrades(scores);
        const current = enrollments.find((e) => !e.ended_at);
        const match = scores.some(
          (g) =>
            g.subject === ctx.data.subject?.code &&
            g.grade === ctx.data.subject?.grade,
        );
        const first = scores[0];
        if (progress && first && !match)
          ctx.selectSubject?.(first.subject, first.grade);
        else if (
          progress &&
          current &&
          current.grade !== ctx.data.subject?.grade
        )
          ctx.selectSubject?.(ctx.data.subject?.code || "", current.grade);
      })
      .catch((e) => {
        if (active) ctx.notify(e.message);
      });
    return () => {
      active = false;
    };
  }, [student, progress, ctx.preview]);
  const current = history.find((e) => !e.ended_at);
  const child = ctx.data.children?.find((c: Row) => c.id === student);
  const choices = [
    ...new Map(
      grades.map((g) => [
        `${g.subject}:${g.grade}`,
        { code: g.subject, grade: g.grade, name: g.subject_name },
      ]),
    ).values(),
  ];
  const selected = `${ctx.data.subject?.code}:${ctx.data.subject?.grade}`;
  return (
    <div className="family-context">
      <label>
        Học sinh
        <select
          aria-label="Học sinh đang xem"
          value={student}
          onChange={(e) => ctx.selectChild?.(e.target.value)}
        >
          {(ctx.data.children || []).map((c: Row) => (
            <option key={c.id} value={c.id}>
              {c.name} · {c.student_code || c.username || "Chưa có mã"}
            </option>
          ))}
        </select>
      </label>
      <div className="family-enrollment">
        <strong>
          {child?.student_code || child?.cohort_name || "Hồ sơ liên kết"}
        </strong>
        <small>
          {current
            ? `Lớp hiện tại: ${current.name} · ${current.year_name || "Chưa xác nhận năm học"}`
            : "Chưa có thông tin lớp hiện tại"}
        </small>
      </div>
      {progress && (
        <label>
          Tiến bộ theo môn
          {choices.length > 0 ? (
            <select
              aria-label="Môn có kết quả được chia sẻ"
              value={selected}
              onChange={(e) => {
                const choice = choices.find(
                  (c) => `${c.code}:${c.grade}` === e.target.value,
                );
                if (choice) ctx.selectSubject?.(choice.code, choice.grade);
              }}
            >
              {!choices.some((c) => `${c.code}:${c.grade}` === selected) && (
                <option value={selected}>
                  {ctx.data.subject?.name} · Khối {ctx.data.subject?.grade}
                </option>
              )}
              {choices.map((c) => (
                <option
                  key={`${c.code}:${c.grade}`}
                  value={`${c.code}:${c.grade}`}
                >
                  {c.name} · Khối {c.grade}
                </option>
              ))}
            </select>
          ) : (
            <strong>
              {ctx.data.subject?.name || "Chưa có kết quả môn học"}
              {ctx.data.subject?.code && ` · Khối ${ctx.data.subject?.grade}`}
            </strong>
          )}
        </label>
      )}
    </div>
  );
}
