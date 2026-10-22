import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { api, type Row } from "../../shared/api/api";
import { parseMicroUsd } from "./budget";
import { Badge, Empty, Section } from "../../shared/ui/components";
import type { Context } from "../../app/App";
import "./BudgetPanel.css";

export function BudgetPanel({ ctx }: { ctx: Context }) {
  const [calls, setCalls] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [pricesVerified, setPricesVerified] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const preview = ctx.preview;
  const reloadCalls = useCallback(async () => {
    if (!preview) setCalls(await api("/budget/calls"));
  }, [preview]);
  useEffect(() => {
    reloadCalls().catch((e) => ctx.notify(e.message));
  }, [reloadCalls]);
  const budget = ctx.data.budget;
  if (!budget) return <Empty title="Ngân sách hiển thị khi kết nối backend" />;
  return (
    <>
      <div className="budget-box">
        <p>Đã dùng / trần nội bộ (USD)</p>
        <p className="budget-number">
          ${(budget.spent / 1e6).toFixed(3)}{" "}
          <span style={{ fontSize: 16 }}>
            / ${(budget.ceiling / 1e6).toFixed(2)}
          </span>
        </p>
        <p>Đang giữ để xử lý/đối soát: ${(budget.reserved / 1e6).toFixed(6)}</p>
      </div>
      <p className="muted">
        Ngân sách được giữ trước khi gọi AI. Yêu cầu gián đoạn chưa rõ chi phí
        vẫn giữ khoản dự phòng.
      </p>
      {budget.paused && (
        <div className="teacher-note">
          <Badge tone="red">AI đang tạm dừng</Badge>
          <p>
            Đối soát các yêu cầu chưa rõ chi phí và kiểm tra lại model/bảng giá.
            Đối soát không tự mở lại AI.
          </p>
          <label className="confirmation-label">
            <input
              type="checkbox"
              checked={pricesVerified}
              onChange={(e) => setPricesVerified(e.target.checked)}
            />
            Tôi đã kiểm tra model và cấu hình giá hiện tại.
          </label>
          <button
            className="button secondary"
            disabled={busy || !pricesVerified || calls.length > 0}
            onClick={async () => {
              setBusy(true);
              try {
                await api("/budget/resume", "POST", { pricesVerified: true });
                await ctx.reload();
                setPricesVerified(false);
                ctx.notify("Đã mở lại AI trong hạn mức còn lại.", "success");
              } catch (e) {
                ctx.notify((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Mở lại AI
          </button>
        </div>
      )}
      <Section
        title="Yêu cầu cần đối soát"
        action={
          <button
            className="text-button"
            onClick={() => reloadCalls().catch((e) => ctx.notify(e.message))}
          >
            Làm mới
          </button>
        }
      >
        {!calls.length ? (
          <p className="muted">Không có yêu cầu chưa rõ chi phí.</p>
        ) : (
          calls.map((c) => (
            <form
              className="question-editor"
              key={c.id}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const actual = parseMicroUsd(String(f.get("actual")));
                if (actual === null) {
                  setFieldErrors((old) => ({
                    ...old,
                    [c.id]: "Nhập USD với tối đa 6 chữ số thập phân.",
                  }));
                  return;
                }
                setFieldErrors((old) => ({ ...old, [c.id]: "" }));
                setBusy(true);
                try {
                  await api(`/budget/calls/${c.id}/reconcile`, "POST", {
                    actualMicroUsd: actual,
                    reference: f.get("reference"),
                    confirmed: f.get("confirmed") === "on",
                  });
                  await reloadCalls();
                  await ctx.reload();
                  ctx.notify(
                    "Đã ghi nhận chi phí đã xác nhận; không tự tăng hạn mức.",
                    "success",
                  );
                } catch (err) {
                  ctx.notify((err as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <strong>
                {c.provider} · {c.task}
              </strong>
              <small>
                {new Date(c.created_at).toLocaleString("vi-VN")} · {c.model}
              </small>
              <small>Mã nội bộ: {c.id}</small>
              <p className="muted">
                Khoản giữ: ${(c.reserved / 1e6).toFixed(6)}
                {c.actual !== null && c.actual !== undefined
                  ? ` · Usage đã ghi nhận: $${(c.actual / 1e6).toFixed(6)}`
                  : ""}
              </p>
              <label>
                Chi phí xác nhận từ nhà cung cấp (USD)
                <input
                  name="actual"
                  aria-invalid={!!fieldErrors[c.id]}
                  aria-describedby={
                    fieldErrors[c.id] ? `cost-error-${c.id}` : undefined
                  }
                  onChange={() =>
                    setFieldErrors((old) => ({ ...old, [c.id]: "" }))
                  }
                  inputMode="decimal"
                  required
                  placeholder="Ví dụ: 0.001250"
                  defaultValue={
                    c.actual === null || c.actual === undefined
                      ? ""
                      : (c.actual / 1e6).toFixed(6)
                  }
                />
              </label>
              {fieldErrors[c.id] && (
                <p
                  className="field-feedback"
                  id={`cost-error-${c.id}`}
                  role="alert"
                >
                  {fieldErrors[c.id]}
                </p>
              )}
              <label>
                Căn cứ đối soát
                <input
                  name="reference"
                  required
                  maxLength={200}
                  placeholder="Mã báo cáo hoặc khoảng thời gian usage đã kiểm tra"
                />
              </label>
              <label className="confirmation-label">
                <input name="confirmed" type="checkbox" required />
                Tôi đã đối chiếu usage/billing, không suy đoán rằng yêu cầu miễn
                phí.
              </label>
              <button className="button secondary" disabled={busy}>
                <ShieldCheck size={16} />
                Ghi nhận đối soát
              </button>
            </form>
          ))
        )}
      </Section>
    </>
  );
}
