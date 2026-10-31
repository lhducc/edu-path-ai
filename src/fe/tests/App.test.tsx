import { afterEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import App from "../src/app/App";
import { Login } from "../src/features/auth/Login";

afterEach(() => vi.unstubAllGlobals());

it("keeps preview role tools in a closed disclosure without a demo banner", () => {
  vi.stubGlobal("location", { search: "?preview=1" });
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('<details class="preview-tools">');
  expect(html).toContain('aria-label="Xem vai trò"');
  expect(html).not.toContain('<option value="SUBJECT_HEAD"');
  expect(html).not.toContain('class="preview-bar"');
  expect(html).toContain("Không gian của bạn");
  expect(html).toContain("Học &amp; luyện tập");
  expect(html).toContain("Hành trình của em");
  expect(html).not.toContain('class="hero"');
  expect(html).toContain("LỘ TRÌNH ĐƯỢC GIAO");
  for (const label of [
    "Đặt lại dữ liệu mẫu",
    "Bắt đầu trường trống",
    "Demo chuyển năm",
  ])
    expect(html).not.toContain(label);
});

it("does not offer preview role switching in the real login flow", () => {
  vi.stubGlobal("location", { search: "" });
  const html = renderToStaticMarkup(<App />);
  expect(html).not.toContain('aria-label="Xem vai trò"');
  expect(html).not.toContain("preview-tools");
});

it("keeps login focused and uses a transparent hero without a role picker", () => {
  const html = renderToStaticMarkup(<Login onLogin={async () => {}} />);
  expect(html).toContain("edupath-robot-cutout.png");
  expect(html).toContain("Đăng nhập");
  expect(html).not.toContain("Học đúng hướng. Lớn lên mỗi ngày.");
  expect(html).not.toContain(
    "Thông tin học tập được bảo vệ theo từng tài khoản.",
  );
  expect(html).not.toContain("<select");
});
