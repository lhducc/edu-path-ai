import type { Row } from "../../../shared/api/api";
import { Modal, ResponsiveTable } from "../../../shared/ui/components";
import { credentialsRows, exportSheet, printSheet } from "./setupExport";
export function AccountHandover({
  rows,
  close,
  notify,
}: {
  rows: Row[];
  close: () => void;
  notify: (m: string) => void;
}) {
  const classes = [
    ...new Set(
      rows
        .map((r) => [r.className, r.yearName].filter(Boolean).join(" · "))
        .filter(Boolean),
    ),
  ].join(", ");
  const title = `Bàn giao tài khoản${classes ? ` · ${classes}` : ""}`;
  return (
    <Modal title="Bàn giao tài khoản" close={close}>
      <div className="setup-flow-form account-handover">
        <p>
          {classes || "Tài khoản mới"} · Đổi mật khẩu lần đầu. Mật khẩu tạm chỉ
          xuất hiện tại lần cấp hoặc đặt lại này; đóng phiếu không xem lại được.
        </p>
        <div className="setup-preview-scroll">
          <ResponsiveTable>
            <thead>
              <tr>
                <th>Họ tên</th>
                <th>Tài khoản</th>
                <th>Mật khẩu tạm</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.name}</td>
                  <td>{r.username}</td>
                  <td>{r.password}</td>
                </tr>
              ))}
            </tbody>
          </ResponsiveTable>
        </div>
        <div className="setup-flow-actions">
          <button className="button secondary" onClick={close}>
            Đóng phiếu
          </button>
          <button
            className="button secondary"
            onClick={() =>
              exportSheet(
                title,
                ["Họ tên", "Mã", "Username", "Mật khẩu tạm", "Yêu cầu"],
                credentialsRows(rows),
              )
            }
          >
            Xuất Excel
          </button>
          <button
            className="button primary"
            onClick={() => {
              try {
                printSheet(
                  title,
                  ["Họ tên", "Mã", "Username", "Mật khẩu tạm", "Yêu cầu"],
                  credentialsRows(rows),
                );
              } catch (e) {
                notify((e as Error).message);
              }
            }}
          >
            In / Lưu PDF
          </button>
        </div>
      </div>
    </Modal>
  );
}
