import { useEffect, useState } from "react";
import type { Context } from "../../app/App";
import { api, type Row } from "../../shared/api/api";
import {
  Badge,
  Empty,
  Modal,
  ResponsiveTable,
  Section,
} from "../../shared/ui/components";
import { pointsLabel } from "../../shared/quiz/questionPoints";
import { gradeCategories } from "./gradeCategories";
import "./ReportCard.css";

export function gradeValue(g: Row) {
  return Number(g.max_score) === 10
    ? pointsLabel(Number(g.score))
    : `${pointsLabel(Number(g.score))}/${pointsLabel(Number(g.max_score))}`;
}

export function ReportCard({ ctx }: { ctx: Context }) {
  const student = ctx.role === "PARENT" ? ctx.parentStudentId : ctx.user.id;
  const [data, setData] = useState<Row | null>(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const [year, setYear] = useState(""),
    [semester, setSemester] = useState(1),
    [detail, setDetail] = useState<Row | null>(null);
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    setYear("");
    setDetail(null);
    if (!student) return;
    api<Row>(`/report-card?studentId=${encodeURIComponent(student)}`)
      .then((next) => {
        if (!active) return;
        setData(next);
        setYear(
          next.courses[0]?.academic_year_id ||
            next.entries[0]?.academic_year_id ||
            "",
        );
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [student, retry]);
  const years = [
    ...new Map(
      [...(data?.courses || []), ...(data?.entries || [])].map((r: Row) => [
        r.academic_year_id,
        r.year_name,
      ]),
    ).entries(),
  ];
  const courses = (data?.courses || []).filter(
    (c: Row) => c.academic_year_id === year,
  );
  const entries = (data?.entries || []).filter(
    (g: Row) => g.academic_year_id === year && Number(g.semester) === semester,
  );
  const subjects = [
    ...new Map(
      [...courses, ...entries].map((r: Row) => [
        r.subject,
        { code: r.subject, name: r.subject_name || r.subject },
      ]),
    ).values(),
  ];
  const cell = (code: string, category: string) =>
    entries.filter((g: Row) => g.subject === code && g.category === category);
  const scores = (grades: Row[]) =>
    grades.length ? (
      <span className="report-scores">
        {grades.map((g) => (
          <span className="score-chip" key={g.id} title={g.title}>
            {gradeValue(g)}
          </span>
        ))}
      </span>
    ) : (
      <span className="muted" aria-label="Chưa có điểm">
        —
      </span>
    );
  const detailRows = detail
    ? entries.filter((g: Row) => g.subject === detail.code)
    : [];
  return (
    <>
      <h1 className="sr-only">Sổ liên lạc</h1>
      {!student ? (
        <Empty title="Chưa có học sinh được liên kết" />
      ) : error ? (
        <div role="alert" className="panel">
          <p>{error}</p>
          <button
            className="button secondary"
            onClick={() => setRetry(retry + 1)}
          >
            Thử lại
          </button>
        </div>
      ) : !data ? (
        <p role="status">Đang tải bảng điểm…</p>
      ) : (
        <>
          <div className="report-filters">
            <label>
              Năm học
              <select
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  setDetail(null);
                }}
              >
                {years.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Học kỳ
              <select
                value={semester}
                onChange={(e) => {
                  setSemester(Number(e.target.value));
                  setDetail(null);
                }}
              >
                <option value={1}>Học kỳ I</option>
                <option value={2}>Học kỳ II</option>
              </select>
            </label>
            <Badge tone="blue">Chỉ xem kết quả đã công bố</Badge>
          </div>
          <section className="panel">
            <div className="section-heading">
              <h2>Bảng điểm các môn</h2>
            </div>
            {!subjects.length ? (
              <Empty title="Chưa có môn học trong năm học này" />
            ) : (
              <div className="table-scroll">
                <ResponsiveTable
                  className="report-table gradebook-table"
                  sortable={false}
                >
                  <thead>
                    <tr>
                      <th>Môn học</th>
                      <th title="Đánh giá thường xuyên">ĐGTX</th>
                      <th title="Giữa kỳ">GK</th>
                      <th title="Cuối kỳ">CK</th>
                      <th title="Trung bình môn">TBM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjects.map((s) => (
                      <tr key={s.code}>
                        <td>
                          <button
                            className="text-button"
                            onClick={() => setDetail(s)}
                            aria-label={`Xem điểm môn ${s.name}`}
                          >
                            {s.name}
                          </button>
                        </td>
                        <td>{scores(cell(s.code, "REGULAR"))}</td>
                        <td>{scores(cell(s.code, "MIDTERM"))}</td>
                        <td>{scores(cell(s.code, "FINAL"))}</td>
                        <td>
                          <span className="muted" aria-label="Chưa có điểm">
                            —
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </ResponsiveTable>
              </div>
            )}
            {entries.some((g: Row) => !g.category) && (
              <p className="muted">
                Có điểm đã công bố chưa phân loại. Thầy cô sẽ rà soát; mở tên
                môn để xem chi tiết.
              </p>
            )}
          </section>
          <Section title="Hành trình lớp học">
            {[
              ...new Map<string, Row>(
                (data.courses || []).map((c: Row) => [c.class_id, c]),
              ).values(),
            ].map((c: Row) => (
              <p key={c.class_id}>
                {c.class_name} · Khối {c.grade} · {c.year_name}
              </p>
            ))}
            <button
              className="button secondary"
              onClick={() => ctx.navigate("profile", student)}
            >
              Xem tiến bộ & nhận xét được chia sẻ
            </button>
          </Section>
        </>
      )}
      {detail && (
        <Modal title={`Điểm môn ${detail.name}`} close={() => setDetail(null)}>
          {!detailRows.length ? (
            <Empty title="Chưa có điểm được công bố" />
          ) : (
            <div className="table-scroll">
              <ResponsiveTable sortable={false}>
                <thead>
                  <tr>
                    <th>Nội dung</th>
                    <th>Loại điểm</th>
                    <th>Điểm</th>
                    <th>Lớp</th>
                  </tr>
                </thead>
                <tbody>
                  {detailRows.map((g: Row) => (
                    <tr key={g.id}>
                      <td>{g.title}</td>
                      <td>{gradeCategories[g.category] || "Chưa phân loại"}</td>
                      <td>{gradeValue(g)}</td>
                      <td>{g.class_name}</td>
                    </tr>
                  ))}
                </tbody>
              </ResponsiveTable>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
