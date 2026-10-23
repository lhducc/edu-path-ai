import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, Monitor } from "lucide-react";
import { api, type User } from "../../shared/api/api";
import { Logo } from "../../shared/ui/components";

export function Login({
  onLogin,
  notice = "",
}: {
  onLogin: (u: User) => Promise<void>;
  notice?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const u = await api<User>("/login", "POST", {
        username: f.get("username"),
        password: f.get("password"),
      });
      await onLogin(u);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <div className="login-story">
        <Logo />
        <div>
          <h1>
            Dạy học hiệu quả.
            <br />
            Theo sát từng <em>bước tiến.</em>
          </h1>
          <p>
            Quản lý lớp học, tổ chức kiểm tra và hỗ trợ học sinh trên một nền
            tảng.
          </p>
        </div>
        <img
          src="/assets/edupath-robot-cutout.png"
          alt="Robot AI đồng hành cùng hai bạn học sinh đọc sách và khám phá kiến thức"
        />
      </div>
      <div className="login-form-wrap">
        <div className="mobile-login-logo">
          <Logo />
        </div>
        <div className="login-form">
          <span className="welcome-icon">
            <BookOpen size={28} />
          </span>
          <p className="eyebrow">CHÀO MỪNG TRỞ LẠI</p>
          <h2>Đăng nhập</h2>
          <p>Đăng nhập bằng tài khoản được nhà trường cấp.</p>
          <form onSubmit={submit}>
            <label>
              Tên đăng nhập
              <input
                disabled={busy}
                name="username"
                autoComplete="username"
                required
                placeholder="Nhập tên đăng nhập"
                maxLength={80}
              />
            </label>
            <label>
              Mật khẩu
              <input
                disabled={busy}
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Nhập mật khẩu"
                maxLength={72}
              />
            </label>
            {(error || notice) && (
              <p className="form-error" role="alert">
                {error || notice}
              </p>
            )}
            <button className="button primary full" disabled={busy}>
              {busy ? "Đang đăng nhập…" : "Đăng nhập"}
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="login-help">
            Chưa có tài khoản? Liên hệ giáo viên hoặc quản trị trường.
          </p>
          <a className="preview-link" href="/?preview=1">
            <Monitor size={16} />
            Khám phá giao diện minh họa
            <ArrowUpRightIcon />
          </a>
        </div>
      </div>
      <footer className="login-footer">
        <span className="login-foot">
          EduPath AI · Hành trình học tập thông minh
        </span>
        <div className="login-attribution">
          <span>
            Giáo viên Tin Học: <strong>Phan Thanh Thuỳ</strong>
          </span>
          <span>
            Trường: <strong>Tiểu Học Và Trung Học Cơ Sở Cái Dầu</strong>
          </span>
        </div>
      </footer>
    </div>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight size={15} />;
}
