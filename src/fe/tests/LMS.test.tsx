import { PasswordForm } from "../src/features/auth/PasswordForm";
import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Gradebook,
  ParentProvision,
  Intake,
  QuestionBank,
} from "../src/features/learning/LMS";
import { Modal, FeedbackContext } from "../src/shared/ui/components";
import { previewUser, previewOverview } from "../src/preview/preview";
import type { Context } from "../src/app/App";
const ctx: Context = {
  user: previewUser,
  data: previewOverview,
  preview: true,
  notify: () => {},
  navigate: () => {},
  reload: async () => {},
};
it("does not render academic data in the activation gate", () => {
  const html = renderToStaticMarkup(
    <PasswordForm forced onDone={async () => {}} />,
  );
  expect(html).toContain("Kích hoạt tài khoản");
  expect(html).toContain("current-password");
  expect(html).not.toContain("Ngân hàng câu hỏi");
  expect(html).not.toContain("000123");
});
it("keeps an empty gradebook honest rather than showing preview scores", () => {
  const html = renderToStaticMarkup(<Gradebook ctx={ctx} />);
  expect(html).toContain("Chưa có điểm");
  expect(html).not.toContain("85%");
  expect(html).not.toContain("Công bố điểm này");
});
it("requires explicit confirmation to provision a linked parent", () => {
  const html = renderToStaticMarkup(
    <ParentProvision ctx={ctx} onCredentials={() => {}} />,
  );
  expect(html).toContain('type="checkbox" required');
  expect(html).toContain("Không tạo trùng");
});
it("intake opens creation from a table instead of displaying long forms", () => {
  const html = renderToStaticMarkup(<Intake ctx={ctx} />);
  expect(html).toContain("Nhập danh sách học sinh");
  expect(html).toContain("Lớp hiện tại");
  expect(html).toContain("<table");
  expect(html).not.toContain("<form");
  expect(html).not.toContain("Môn được mở khi nhập học");
  expect(html).not.toContain('name="subject"');
});
it("bank has teacher-friendly controls without a JSON import", () => {
  const html = renderToStaticMarkup(<QuestionBank ctx={ctx} />);
  expect(html).toContain("Thêm câu hỏi");
  expect(html).toContain("bank-card-list");
  expect(html).not.toContain("JSON");
  expect(html).not.toContain("<form");
  expect(html).not.toContain('type="file"');
});
it("keeps request feedback inside a modal and blocks closing while saving", () => {
  const html = renderToStaticMarkup(
    <FeedbackContext.Provider value="Không thể lưu thay đổi">
      <Modal title="Nhập học" busy close={() => {}}>
        <form />
      </Modal>
    </FeedbackContext.Provider>,
  );
  expect(html).toContain('aria-label="Nhập học"');
  expect(html).toContain('role="status"');
  expect(html).toContain("Không thể lưu thay đổi");
  expect(html).toContain('aria-label="Đóng" disabled');
});
