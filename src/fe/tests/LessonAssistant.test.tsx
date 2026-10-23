import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LessonAssistant } from "../src/features/assistant/LessonAssistant";

it("offers three starter questions without sending a model request", () => {
  const html = renderToStaticMarkup(<LessonAssistant lessonId="lesson" title="Bài 3" sectionTitle="Đơn vị đo thông tin" />);
  expect(html).toContain("Đơn vị đo thông tin");
  expect(html.match(/class="chat-suggestion"/g)).toHaveLength(3);
  expect(html).toContain("Giải thích phần này bằng một ví dụ gần gũi nhé.");
});
it("locks starter questions and the composer until approved learning sources exist", () => {
  const html = renderToStaticMarkup(<LessonAssistant lessonId="lesson" title="Bài 3" available={false} />);
  expect(html).toContain("đang chờ xuất bản nội dung");
  expect(html.match(/disabled=""/g)).toHaveLength(5);
});
