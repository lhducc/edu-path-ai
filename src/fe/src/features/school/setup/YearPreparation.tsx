import { useState, type FormEvent } from "react";
import type { Row } from "../../../shared/api/api";

export function YearPreparation({
  data,
  busy,
  cancel,
  addTemplate,
  save,
}: {
  data: Row;
  busy: boolean;
  cancel: () => void;
  addTemplate: () => void;
  save: (value: Row) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [startDate,setStartDate]=useState("");
  const [endDate,setEndDate]=useState("");
  const [previousYearId, setPreviousYearId] = useState("");
  const [review, setReview] = useState(false);
  const [classes, setClasses] = useState<Row[]>(
    data.templates.map((t: Row) => ({
      templateId: t.id,
      name: t.name,
      selected: true,
      sourceClassId: "",
    })),
  );
  const selected = classes.filter((c) => c.selected);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!review) {
      setReview(true);
      return;
    }
    void save({
      name: name.trim(),
      previousYearId, startDate, endDate,
      classes: selected.map(({ templateId, name, sourceClassId }) => ({
        templateId,
        name: name.trim(),
        sourceClassId,
      })),
    });
  }
  return (
    <form className="year-preparation" onSubmit={submit}>
      {review ? (
        <>
          <div className="scope-note">
            <strong>{name}</strong> · Đang chuẩn bị · {selected.length} lớp
            <p>{startDate} → {endDate}</p>
          </div>

          <div className="year-class-preview">
            {data.grades
              .filter((g: Row) =>
                data.templates.some((t: Row) => t.grade === g.id),
              )
              .map((g: Row) => (
                <fieldset key={g.id}>
                  <legend>{g.name}</legend>
                  {classes
                    .filter(
                      (c) =>
                        data.templates.find((t: Row) => t.id === c.templateId)
                          ?.grade === g.id,
                    )
                    .map((c) => (
                      <div className="year-class-choice" key={c.templateId}>
                        <label>
                          <input
                            type="checkbox"
                            checked={c.selected}
                            onChange={(e) =>
                              setClasses(
                                classes.map((item) =>
                                  item.templateId === c.templateId
                                    ? { ...item, selected: e.target.checked }
                                    : item,
                                ),
                              )
                            }
                            aria-label={`Tạo lớp từ mẫu ${data.templates.find((t: Row) => t.id === c.templateId)?.name}`}
                          />{" "}
                          Tạo lớp
                        </label>
                        <input
                          aria-label={`Tên lớp từ mẫu ${data.templates.find((t: Row) => t.id === c.templateId)?.name}`}
                          value={c.name}
                          disabled={!c.selected}
                          required={c.selected}
                          maxLength={50}
                          onChange={(e) =>
                            setClasses(
                              classes.map((item) =>
                                item.templateId === c.templateId
                                  ? { ...item, name: e.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                        <label>
                          Lớp nguồn
                          <select
                            aria-label={`Lớp nguồn cho ${c.name}`}
                            value={c.sourceClassId}
                            disabled={!c.selected || !previousYearId}
                            onChange={(e) =>
                              setClasses(
                                classes.map((item) =>
                                  item.templateId === c.templateId
                                    ? { ...item, sourceClassId: e.target.value }
                                    : item,
                                ),
                              )
                            }
                          >
                            <option value="">Nhóm học sinh mới</option>
                            {data.classes
                              .filter(
                                (old: Row) =>
                                  old.academic_year_id === previousYearId &&
                                  [Number(g.id), Number(g.id) - 1].includes(
                                    Number(old.grade),
                                  ),
                              )
                              .map((old: Row) => (
                                <option key={old.id} value={old.id}>
                                  {old.name}
                                </option>
                              ))}
                          </select>
                        </label>
                      </div>
                    ))}
                  {!classes.some(
                    (c) =>
                      data.templates.find((t: Row) => t.id === c.templateId)
                        ?.grade === g.id,
                  ) && <p className="muted">Chưa có mẫu lớp trong khối này.</p>}
                </fieldset>
              ))}
          </div>
          <p role="status">Sẽ tạo {selected.length} lớp · Chưa xếp học sinh.</p>
        </>
      ) : (
        <>
          <label>
            Tên năm học
            <input
              value={name}
              onChange={(e) => {setName(e.target.value);const years=e.target.value.match(/(20\d{2})\s*[-–—]\s*(20\d{2})/);if(years){setStartDate(`${years[1]}-09-01`);setEndDate(`${years[2]}-05-31`);}}}
              placeholder="2026 – 2027"
              required
              maxLength={80}
            />
          </label>
          <div className="form-grid"><label>Ngày bắt đầu<input type="date" required value={startDate} onChange={e=>setStartDate(e.target.value)}/></label><label>Ngày kết thúc<input type="date" required min={startDate} value={endDate} onChange={e=>setEndDate(e.target.value)}/></label></div>
          <label>
            Năm nguồn để gợi ý học sinh
            <select
              value={previousYearId}
              onChange={(e) => {
                setPreviousYearId(e.target.value);
                setClasses(classes.map((c) => ({ ...c, sourceClassId: "" })));
              }}
            >
              <option value="">Không lấy từ năm trước</option>
              {data.years.map((y: Row) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </select>
          </label>
          {!classes.length ? (
            <div className="scope-note">
              Chưa có mẫu lớp.{" "}
              <button
                type="button"
                className="text-button"
                onClick={addTemplate}
              >
                Thêm mẫu lớp trước
              </button>
            </div>
          ) : (
            <p>
              {classes.length} mẫu lớp · Bạn sẽ chọn và chỉnh tên lớp trước khi
              tạo.
            </p>
          )}
        </>
      )}
      <div className="year-preparation-actions">
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={cancel}
        >
          Hủy
        </button>
        {review && (
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() => setReview(false)}
          >
            Quay lại
          </button>
        )}
        <button
          className="button primary"
          disabled={busy || !classes.length || (review && !selected.length)}
        >
          {busy
            ? "Đang tạo…"
            : review
              ? "Xác nhận tạo năm & lớp"
              : "Xem trước các lớp"}
        </button>
      </div>
    </form>
  );
}
