import { cohortReadOnly, yearReadOnly } from "./setupAdmission";
import { useState, type FormEvent } from "react";
import { api, type Row } from "../../../shared/api/api";
import { ResponsiveTable } from "../../../shared/ui/components";

export function ProfileIntake({
  data,
  initialCohortId = "",
  lockCohort = false,
  done,
  cancel,
}: {
  data: Row;
  initialCohortId?: string;
  lockCohort?: boolean;
  done: () => Promise<void>;
  cancel: () => void;
}) {
  const [bulk, setBulk] = useState(false);
  const [cohortId, setCohort] = useState(
    initialCohortId ||
      data.cohorts.filter((c: Row) => !cohortReadOnly(c, data.years)).at(-1)
        ?.id ||
      "",
  );
  const [entryGrade, setGrade] = useState(data.grades[0]?.id || "");
  const [entryYearId, setYear] = useState(
    data.years.filter((y: Row) => !yearReadOnly(y)).at(-1)?.id || "",
  );
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [guardianName, setGuardian] = useState("");
  const [guardianPhone, setPhone] = useState("");
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<Row[] | null>(null);
  const [previewToken,setPreviewToken]=useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const payload = {
    cohortId,
    entryGrade,
    entryYearId,
    text: bulk ? text : [name, dob, guardianName, guardianPhone].join("\t"),
  };
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api("/setup/profile-import", "POST", {
        ...payload,
        confirm: !!preview, previewToken,
      });
      if (!preview) {setPreview(result.rows);setPreviewToken(result.previewToken||"");}
      else await done();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!data.cohorts.length)
    return (
      <div className="scope-note">
        Tạo khóa học sinh trước khi nhập hồ sơ.
        <button className="button secondary" onClick={cancel}>
          Đóng
        </button>
      </div>
    );
  if (
    cohortReadOnly(
      data.cohorts.find((c: Row) => c.id === cohortId),
      data.years,
    )
  )
    return <div className="scope-note">Khóa đã đóng tiếp nhận · chỉ xem.</div>;
  return (
    <form className="setup-flow-form" onSubmit={submit}>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {!preview ? (
        <>
          <div className="workspace-tabs">
            <button
              type="button"
              aria-pressed={!bulk}
              onClick={() => setBulk(false)}
            >
              Từng học sinh
            </button>
            <button
              type="button"
              aria-pressed={bulk}
              onClick={() => setBulk(true)}
            >
              Nhập hàng loạt
            </button>
          </div>
          <div className="form-grid">
            <label>
              Khóa
              <select
                disabled={lockCohort}
                value={cohortId}
                onChange={(e) => setCohort(e.target.value)}
              >
                {data.cohorts.map((c: Row) => (
                  <option
                    key={c.id}
                    value={c.id}
                    disabled={cohortReadOnly(c, data.years)}
                  >
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Khối đầu vào
              <select
                value={entryGrade}
                onChange={(e) => setGrade(e.target.value)}
              >
                {data.grades.map((g: Row) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Năm tiếp nhận
              <select
                value={entryYearId}
                onChange={(e) => setYear(e.target.value)}
              >
                <option value="">Chưa xác định</option>
                {data.years.map((y: Row) => (
                  <option key={y.id} value={y.id} disabled={yearReadOnly(y)}>
                    {y.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {bulk ? (
            <>
              <label>
                Dán bảng hồ sơ
                <textarea
                  rows={7}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                  placeholder={
                    "Nguyễn Minh Anh\t2015-03-12\tNguyễn Văn Nam\t0901234567"
                  }
                />
              </label>
              <p className="muted">
                Mỗi dòng một em, các cột cách nhau bằng Tab: Họ tên · Ngày sinh
                YYYY-MM-DD · Người giám hộ · SĐT. Hai cột cuối có thể để trống.
                Tối đa 200 dòng, không có tiêu đề.
              </p>
            </>
          ) : (
            <div className="form-grid">
              <label>
                Họ và tên
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={150}
                />
              </label>
              <label>
                Ngày sinh
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  required
                />
              </label>
              <label>
                Người giám hộ đại diện
                <input
                  value={guardianName}
                  onChange={(e) => setGuardian(e.target.value)}
                  maxLength={150}
                />
              </label>
              <label>
                Số điện thoại người giám hộ
                <input
                  type="tel"
                  value={guardianPhone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="scope-note">
            {preview.length} hồ sơ · Chưa ghi dữ liệu · Chưa xếp lớp · Chưa cấp
            tài khoản
          </p>
          <div className="setup-preview-scroll">
            <ResponsiveTable sortable={false}>
              <thead>
                <tr>
                  <th>Dòng</th>
                  <th>Học sinh / Ngày sinh</th>
                  <th>Mã / Tên đăng nhập dự kiến</th>
                  <th>Gia đình</th>
                  <th>Kiểm tra</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((r) => (
                  <tr key={r.line}>
                    <td>{r.line}</td>
                    <td>
                      {r.name}
                      <small>{r.dob}</small>
                    </td>
                    <td>
                      {r.code}
                      <small>{r.username}</small>
                    </td>
                    <td>
                      {r.guardianName || "Chưa bổ sung"}
                      <small>{r.guardianPhone}</small>
                    </td>
                    <td>{r.error || "Hợp lệ"}</td>
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
          </div>
        </>
      )}
      <div className="setup-flow-actions">
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={cancel}
        >
          Hủy
        </button>
        {preview && (
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() => setPreview(null)}
          >
            Sửa dữ liệu
          </button>
        )}
        <button
          className="button primary"
          disabled={busy || (!!preview && preview.some((r) => r.error))}
        >
          {busy
            ? "Đang xử lý…"
            : preview
              ? "Xác nhận lưu hồ sơ"
              : "Xem trước hồ sơ"}
        </button>
      </div>
    </form>
  );
}
