import { practiceCountLabel } from "./practiceCounts";
import { useEffect, useState } from "react";
import { api, type Row } from "../../shared/api/api";
import { Modal, ResponsiveTable } from "../../shared/ui/components";

export function PracticeReport({
  delivery,
  close,
  deliveries = [],
  select,
}: {
  delivery: Row;
  close: () => void;
  deliveries?: Row[];
  select?: (delivery: Row) => void;
}) {
  const [data, setData] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [mode, setMode] = useState("STUDY");
  useEffect(() => {
    let alive = true;
    setData(null);
    setError("");
    api<Row>(`/deliveries/${delivery.id}/report?mode=${mode}`)
      .then((result) => {
        if (alive) setData(result);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [delivery.id, retry, mode]);
  return (
    <Modal title={`Báo cáo · ${delivery.title}`} close={close}>
      <label>
        Chế độ
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="STUDY">Ôn có hướng dẫn</option>
          <option value="SELF_TEST">Tự kiểm tra</option>
        </select>
      </label>
      {deliveries.length > 1 && (
        <label>
          Lớp / đợt giao
          <select
            value={delivery.id}
            onChange={(e) => {
              const next = deliveries.find((d) => d.id === e.target.value);
              if (next) select?.(next);
            }}
          >
            {deliveries.map((d, i) => (
              <option key={d.id} value={d.id}>
                {d.className || d.class_name || `Lớp ${d.classIds?.join(", ")}`}{" "}
                · Đợt {i + 1}
              </option>
            ))}
          </select>
        </label>
      )}
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <button
            className="button secondary"
            onClick={() => setRetry((n) => n + 1)}
          >
            Thử lại
          </button>
        </div>
      ) : !data ? (
        <p role="status">Đang tải báo cáo…</p>
      ) : (
        <>
          <p>
            {data.completed}/{data.assigned} học sinh đã hoàn thành ·{" "}
            {data.notStarted} chưa có lượt hoàn thành
          </p>
          <p>Kết quả lượt hoàn thành gần nhất của mỗi học sinh.</p>
          <div className="table-scroll">
            <ResponsiveTable>
              <thead>
                <tr>
                  <th>Học sinh</th>
                  <th>Kết quả</th>
                  <th>Hoàn thành lúc</th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((student: Row) => (
                  <tr key={student.studentId}>
                    <td>{student.studentName}</td>
                    <td>
                      {student.attemptId
                        ? practiceCountLabel(student)
                        : "Chưa hoàn thành"}
                    </td>
                    <td>
                      {student.submittedAt
                        ? new Date(student.submittedAt).toLocaleString(
                            "vi-VN",
                            { timeZone: "Asia/Saigon" },
                          )
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
          </div>
          {!data.students.length && <p>Chưa có học sinh trong lớp này.</p>}
        </>
      )}
    </Modal>
  );
}
