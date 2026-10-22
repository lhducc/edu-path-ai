import { useState } from "react";
import type { Row } from "../../../shared/api/api";
import { Badge, Empty, Modal } from "../../../shared/ui/components";
import { previousAcademicYear } from "./schoolYearModel";
import { yearReadOnly } from "./setupAdmission";
export function SchoolYearWorkspace({
  data,
  busy,
  error,
  run,
  create,
  classes,
}: {
  data: Row;
  busy: boolean;
  error: string;
  run: (path: string, value: Row, after?: (r: any) => void) => Promise<boolean>;
  create: () => void;
  classes: (id: string) => void;
}) {
  const [active, setActive] = useState("");
  const [report, setReport] = useState(false);
  const [text, setText] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [confirm, setConfirm] = useState("");
  const year = data.years.find((y: Row) => y.id === active);
  const metrics = (id: string) =>
    data.yearSummaries?.find((m: Row) => m.yearId === id)?.metrics || {
      classes: 0,
      students: 0,
      teachers: 0,
      readyClasses: 0,
      publishedResults: 0,
      averageScore: null,
    };
  const state = (y: Row) =>
    yearReadOnly(y)
      ? "Đã kết thúc"
      : y.status === "PLANNING"
        ? "Đang chuẩn bị"
        : "Đang hoạt động";
  if (!year)
    return (
      <section className="year-directory">
        <div className="management-heading">
          <span>{data.years.length} năm học</span>
          <button className="button primary" onClick={create}>
            + Chuẩn bị năm học
          </button>
        </div>
        <div className="year-card-grid">
          {data.years.map((y: Row) => (
            <button
              className="panel year-card"
              key={y.id}
              onClick={() => setActive(y.id)}
            >
              <Badge
                tone={
                  yearReadOnly(y)
                    ? "gray"
                    : y.status === "PLANNING"
                      ? "amber"
                      : "blue"
                }
              >
                {state(y)}
              </Badge>
              <h2>{y.name}</h2>
              <span>
                {metrics(y.id).classes} lớp · {metrics(y.id).students} học sinh
              </span>
              <strong>Mở năm học →</strong>
            </button>
          ))}
        </div>
        {!data.years.length && <Empty title="Chưa có năm học" />}
      </section>
    );
  const current = metrics(year.id),
    previous = previousAcademicYear(data.years, year),
    before = previous ? metrics(previous.id) : null,
    readonly = yearReadOnly(year),
    planning = year.status === "PLANNING";
  return (
    <section className="year-workspace">
      <div className="management-heading">
        <div>
          <button
            className="text-button"
            onClick={() => {
              setActive("");
              setReport(false);
            }}
          >
            ← Các năm học
          </button>
          <h2>
            {year.name}{" "}
            <Badge tone={readonly ? "gray" : planning ? "amber" : "blue"}>
              {state(year)}
            </Badge>
          </h2>
        </div>
        <div className="year-actions">
          {!planning && (
            <button
              className="button secondary"
              onClick={() => classes(year.id)}
            >
              Lớp học
            </button>
          )}
          {planning ? (
            <button
              className="button primary"
              disabled={busy}
              onClick={() => setConfirm("open")}
            >
              Mở năm học
            </button>
          ) : (
            !readonly && (
              <button
                className="button primary"
                disabled={busy}
                onClick={async () => {
                  if (year.report) {
                    setText(year.report.text);
                    setReviewed(!!year.report.reviewed);
                    setReport(true);
                  } else
                    await run(
                      "/setup/year-report",
                      { yearId: year.id },
                      (r) => {
                        setText(r.text);
                        setReviewed(false);
                        setReport(true);
                      },
                    );
                }}
              >
                Soạn báo cáo tổng kết
              </button>
            )
          )}
          {readonly && year.report && (
            <button
              className="button secondary"
              onClick={() => {
                setText(year.report.text);
                setReviewed(true);
                setReport(true);
              }}
            >
              Xem báo cáo
            </button>
          )}
        </div>
      </div>
      <div className="year-metrics">
        {[
          ["Lớp học", current.classes],
          ["Học sinh đã xếp lớp", current.students],
          ["Giáo viên giảng dạy", current.teachers],
          ["Lớp đã xác nhận", `${current.readyClasses}/${current.classes}`],
        ].map(([label, value]) => (
          <article className="panel" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      {planning ? (
        <section className="panel">
          <h3>Các lớp đã chuẩn bị</h3>
          <div className="year-planned-classes">
            {data.classes
              .filter((c: Row) => c.academic_year_id === year.id)
              .map((c: Row) => (
                <span className="badge blue" key={c.id}>
                  {c.name}
                </span>
              ))}
          </div>
        </section>
      ) : (
        <section className="panel">
          <h3>{previous ? `So với ${previous.name}` : "Kết quả năm học"}</h3>
          {before && (
            <div className="year-comparison">
              {[
                ["Lớp học", "classes"],
                ["Học sinh", "students"],
                ["Giáo viên", "teachers"],
              ].map(([label, key]) => (
                <div key={key}>
                  <span>{label}</span>
                  <strong>
                    {before[key]} → {current[key]}
                  </strong>
                  <span>
                    {current[key] === before[key]
                      ? "Không đổi"
                      : `${current[key] > before[key] ? "Tăng" : "Giảm"} ${Math.abs(current[key] - before[key])}`}
                  </span>
                </div>
              ))}
            </div>
          )}
          <p>
            {current.publishedResults
              ? `${current.publishedResults} kết quả đã công bố · Điểm trung bình ${current.averageScore}/10`
              : "Chưa có kết quả học tập được công bố."}
          </p>
        </section>
      )}
      {report && (
        <section className="panel year-report">
          <div className="management-heading">
            <h3>Báo cáo tổng kết</h3>
            {!readonly && (
              <button
                className="text-button"
                disabled={busy}
                onClick={() => setConfirm("regenerate")}
              >
                Soạn lại báo cáo
              </button>
            )}
            <button className="text-button" onClick={() => setReport(false)}>
              Thu gọn
            </button>
          </div>
          <textarea
            aria-label="Nội dung báo cáo tổng kết"
            value={text}
            readOnly={readonly}
            onChange={(e) => {
              setText(e.target.value);
              setReviewed(false);
            }}
            rows={15}
          />
          {!readonly && (
            <>
              <label className="confirmation-label">
                <input
                  type="checkbox"
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                />
                Đã rà soát nội dung và số liệu báo cáo
              </label>
              <div className="year-actions">
                <button
                  className="button secondary"
                  disabled={busy || text.trim().length < 20}
                  onClick={() =>
                    run("/setup/year-report", {
                      yearId: year.id,
                      text,
                      reviewed,
                    })
                  }
                >
                  Lưu báo cáo
                </button>
                <button
                  className="button primary"
                  disabled={
                    busy ||
                    !year.report?.reviewed ||
                    text !== year.report?.text ||
                    !reviewed
                  }
                  onClick={() => setConfirm("close")}
                >
                  Tổng kết và đóng năm học
                </button>
              </div>
            </>
          )}
        </section>
      )}
      {confirm && (
        <Modal
          title={
            confirm === "open"
              ? "Mở năm học"
              : confirm === "regenerate"
                ? "Soạn lại báo cáo"
                : "Tổng kết năm học"
          }
          busy={busy}
          close={() => setConfirm("")}
        >
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <p>
            {confirm === "open"
              ? `Mở năm học ${year.name} với ${current.classes} lớp đã chuẩn bị?`
              : confirm === "regenerate"
                ? "Thay nội dung đang sửa bằng bản nháp theo số liệu mới nhất? Bạn cần rà soát lại trước khi tổng kết."
                : `Đóng năm học ${year.name}? Dữ liệu của năm học sẽ chỉ được xem, không thể chỉnh sửa.`}
          </p>
          <div className="year-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setConfirm("")}
            >
              Quay lại
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                run(
                  confirm === "open"
                    ? "/setup/open-year"
                    : confirm === "regenerate"
                      ? "/setup/year-report"
                      : "/setup/close-year",
                  { yearId: year.id },
                  (r) => {
                    setConfirm("");
                    if (confirm === "regenerate") {
                      setText(r.text);
                      setReviewed(false);
                      setReport(true);
                    } else setReport(false);
                  },
                )
              }
            >
              {confirm === "open"
                ? "Xác nhận mở năm học"
                : confirm === "regenerate"
                  ? "Soạn bản nháp mới"
                  : "Xác nhận đóng năm học"}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
