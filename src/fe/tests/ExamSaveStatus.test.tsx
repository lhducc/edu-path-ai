import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ExamSaveStatus } from "../src/features/assessments/ExamSaveStatus";

const base = {
  answered: 2,
  total: 15,
  pending: 0,
  saving: false,
  offline: false,
  preview: false,
  onRetry: () => {},
};
it("only announces successful persistence after all chosen answers are acknowledged", () => {
  const saved = renderToStaticMarkup(<ExamSaveStatus {...base} />);
  expect(saved).toContain('data-save-state="saved"');
  expect(saved).toContain("2/15 câu đã lưu thành công.");
  const empty = renderToStaticMarkup(<ExamSaveStatus {...base} answered={0} />);
  expect(empty).toContain("Chưa chọn đáp án");
  expect(empty).not.toContain('data-save-state="saved"');
});
it("distinguishes sending, failed saves and connectivity without a false saved signal", () => {
  const sending = renderToStaticMarkup(
    <ExamSaveStatus {...base} pending={1} saving />,
  );
  expect(sending).toContain("Đang lưu đáp án");
  expect(sending).not.toContain("Thử lưu lại");
  const unsaved = renderToStaticMarkup(
    <ExamSaveStatus {...base} pending={2} />,
  );
  expect(unsaved).toContain("2 đáp án chưa lưu");
  expect(unsaved).toContain("Thử lưu lại");
  const offline = renderToStaticMarkup(
    <ExamSaveStatus {...base} pending={1} offline />,
  );
  expect(offline).toContain("Kết nối gián đoạn");
  expect(offline).toContain("1 đáp án chưa lưu");
  expect(offline).not.toContain('data-save-state="saved"');
  const acknowledgedOffline = renderToStaticMarkup(
    <ExamSaveStatus {...base} offline />,
  );
  expect(acknowledgedOffline).toContain("2 câu đã lưu trước đó");
  expect(acknowledgedOffline).not.toContain('data-save-state="saved"');
});
it("does not claim that preview selections were persisted as real exam answers", () => {
  const preview = renderToStaticMarkup(<ExamSaveStatus {...base} preview />);
  expect(preview).toContain("Chế độ xem thử");
  expect(preview).not.toContain("Đã lưu đáp án");
});
