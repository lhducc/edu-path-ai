import { useState } from "react";
import { api, type User } from "../../shared/api/api";
import { Logo } from "../../shared/ui/components";

export function PasswordForm({
  onDone,
  forced = false,
}: {
  onDone: (u: User) => Promise<void>;
  forced?: boolean;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <section
      className={`panel account-security ${forced ? "activation-form" : ""}`}
    >
      {forced && <Logo />}
      {forced ? <h1>Kích hoạt tài khoản</h1> : <h2>Đổi mật khẩu</h2>}
      <p>
        {forced
          ? "Đổi mật khẩu tạm để mở không gian của bạn."
          : "Đổi mật khẩu sẽ thu hồi các phiên đăng nhập khác."}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const form = e.currentTarget;
          const f = new FormData(form);
          if (f.get("next") !== f.get("confirm")) {
            setError("Hai mật khẩu mới chưa khớp.");
            return;
          }
          setBusy(true);
          setError("");
          try {
            await api("/password", "POST", {
              current: f.get("current"),
              next: f.get("next"),
            });
            const updated = await api<User>("/me");
            form.reset();
            await onDone(updated);
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Mật khẩu hiện tại
          <input
            name="current"
            type="password"
            autoComplete="current-password"
            maxLength={72}
            required
          />
        </label>
        <label>
          Mật khẩu mới
          <input
            name="next"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={72}
            required
          />
        </label>
        <label>
          Nhập lại mật khẩu mới
          <input
            name="confirm"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={72}
            required
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button className="button" disabled={busy}>
          {busy ? "Đang cập nhật…" : "Đổi mật khẩu"}
        </button>
      </form>
      {forced && (
        <button
          className="text-button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await api("/logout", "POST", {});
              location.href = "/";
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Đăng xuất
        </button>
      )}
    </section>
  );
}
