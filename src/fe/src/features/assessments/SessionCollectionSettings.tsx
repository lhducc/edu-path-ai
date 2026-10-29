import { useEffect, useState } from "react";
import { NumberInput } from "../../shared/ui/NumberInput";
import { validCollectionLimit, type TestRoom } from "./testModel";

export function SessionCollectionSettings({
  room,
  busy,
  save,
  onPendingChange,
}: {
  room: TestRoom;
  busy: boolean;
  save: (limit: number) => Promise<boolean>;
  onPendingChange: (pending: boolean) => void;
}) {
  const current = room.autoCollectAfter || 0;
  const [enabled, setEnabled] = useState(current > 0);
  const [value, setValue] = useState(current > 0 ? String(current) : "");
  const editable = ["CREATED", "WAITING_ROOM"].includes(room.state);
  const limit = enabled ? Number(value) : 0;
  const valid =
    !enabled || (!!value.trim() && limit > 0 && validCollectionLimit(limit));
  const pending = editable && (!valid || limit !== current);
  useEffect(() => {
    setEnabled(current > 0);
    setValue(current > 0 ? String(current) : "");
  }, [current]);
  useEffect(() => {
    onPendingChange(pending);
  }, [pending, onPendingChange]);
  return (
    <section
      className="panel test-collection-settings"
      aria-label="Thiết lập phiên"
    >
      <div>
        <h2>Thiết lập phiên</h2>
        <p>Tự thu bài khi rời màn hình</p>
      </div>
      {editable ? (
        <>
          <fieldset disabled={busy}>
            <legend className="sr-only">Tự thu bài khi rời màn hình</legend>
            <label className="confirmation-label">
              <input
                type="radio"
                name="session-collection"
                checked={!enabled}
                onChange={() => setEnabled(false)}
              />
              Không tự thu bài
            </label>
            <div className="test-collection-threshold">
              <label className="confirmation-label">
                <input
                  type="radio"
                  name="session-collection"
                  checked={enabled}
                  onChange={() => setEnabled(true)}
                />
                Tự thu sau
              </label>
              {enabled && (
                <>
                  <label>
                    <span className="sr-only">Số lần rời màn hình</span>
                    <NumberInput
                      aria-label="Số lần rời màn hình"
                      min={1}
                      max={2147483647}
                      step={1}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      aria-invalid={!valid}
                    />
                  </label>
                  <span>lần rời màn hình</span>
                </>
              )}
            </div>
          </fieldset>
          {!valid && (
            <p role="alert" className="test-error">
              Nhập số nguyên từ 1 trở lên.
            </p>
          )}
          {pending && valid && (
            <p className="muted">Lưu thiết lập trước khi bắt đầu phiên.</p>
          )}
          <button
            className="button secondary"
            disabled={busy || !valid || !pending}
            onClick={() => save(limit)}
          >
            Lưu thiết lập
          </button>
        </>
      ) : (
        <p>
          {current
            ? `Tự thu sau ${current} lần rời màn hình.`
            : "Không tự thu khi rời màn hình."}{" "}
          Quy tắc đã khóa từ lúc bắt đầu phiên.
        </p>
      )}
    </section>
  );
}
