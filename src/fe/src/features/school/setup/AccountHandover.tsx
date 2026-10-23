import { useState } from "react";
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
  const [initialDemo, setInitialDemo] = useState(false);
  const existing = rows.some((row) => row.issuedAccount);
  const exported = rows.map((row) =>
    row.issuedAccount
      ? {
          ...row,
          password: initialDemo ? row.username : "",
          mustChangePassword: false,
          passwordNote: initialDemo
            ? "Mật khẩu khởi tạo demo; nếu đã đổi, dùng mật khẩu cá nhân."
            : "Không lưu mật khẩu; cấp lại riêng khi cần.",
        }
      : row,
  );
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
          {classes || "Tài khoản mới"}
          {existing
            ? " · Danh sách tài khoản đã cấp. Xem và xuất lại không đổi mật khẩu."
            : " · Mật khẩu tạm chỉ xuất hiện tại lần cấp hoặc đặt lại này; đóng phiếu không xem lại được."}
        </p>
        {existing && (
          <label className="confirmation-label account-demo-option">
            <input
              type="checkbox"
              checked={initialDemo}
              onChange={(event) => setInitialDemo(event.target.checked)}
            />
            Phiếu demo: mật khẩu khởi tạo trùng tên đăng nhập
          </label>
        )}
        {initialDemo && (
          <p className="scope-note">
            Chỉ dùng cho đợt demo đã khởi tạo theo quy ước này. Học sinh đã đổi
            mật khẩu dùng mật khẩu cá nhân; phiếu không xác minh hoặc khôi phục
            mật khẩu hiện tại.
          </p>
        )}
        <div className="setup-preview-scroll">
          <ResponsiveTable>
            <thead>
              <tr>
                <th>Họ tên</th>
                <th>Tài khoản</th>
                <th>{existing ? "Mật khẩu khởi tạo" : "Mật khẩu tạm"}</th>
              </tr>
            </thead>
            <tbody>
              {exported.map((r, i) => (
                <tr key={i}>
                  <td>{r.name}</td>
                  <td>{r.username}</td>
                  <td>{r.password || "Không lưu mật khẩu"}</td>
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
                [
                  "Họ tên",
                  "Mã",
                  "Tên đăng nhập",
                  existing ? "Mật khẩu khởi tạo" : "Mật khẩu tạm",
                  "Ghi chú",
                ],
                credentialsRows(exported),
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
                  [
                    "Họ tên",
                    "Mã",
                    "Tên đăng nhập",
                    existing ? "Mật khẩu khởi tạo" : "Mật khẩu tạm",
                    "Ghi chú",
                  ],
                  credentialsRows(exported),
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
