import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FileInput } from "../src/shared/ui/Feedback";
import { expect, it } from "vitest";
import { fieldError } from "../src/shared/ui/Feedback";
const field = (
  validity: Partial<ValidityState>,
  extra: Record<string, unknown> = {},
) =>
  ({
    tagName: "INPUT",
    type: "text",
    validity: { valid: false, ...validity },
    title: "",
    validationMessage: "Lỗi khác",
    getAttribute: (key: string) =>
      ({ min: "2", max: "10", minlength: "8" })[key as "min"],
    ...extra,
  }) as unknown as HTMLInputElement;
it("explains field constraints without the browser tooltip or technical jargon", () => {
  expect(fieldError(field({ valueMissing: true }))).toBe(
    "Vui lòng điền thông tin này.",
  );
  expect(
    fieldError(field({ valueMissing: true }, { type: "checkbox" })),
  ).toContain("xác nhận");
  expect(
    fieldError(field({ typeMismatch: true }, { type: "email" })),
  ).toContain("email");
  expect(fieldError(field({ rangeOverflow: true }))).toContain("10");
  expect(fieldError(field({ rangeUnderflow: true }))).toContain("2");
  expect(fieldError(field({ tooShort: true }))).toContain("8");
  expect(
    fieldError(field({ patternMismatch: true }, { title: "Nhập 10 chữ số." })),
  ).toBe("Nhập 10 chữ số.");
  expect(fieldError(field({ valid: true }))).toBe("");
});

it("keeps upload constraints and uses Vietnamese file controls", () => {
  const html = renderToStaticMarkup(
    createElement(FileInput, {
      name: "file",
      accept: ".pdf",
      required: true,
      disabled: true,
    }),
  );
  expect(html).toContain("Chọn tệp");
  expect(html).toContain("Chưa chọn tệp");
  expect(html).toContain('type="file"');
  expect(html).toContain('accept=".pdf"');
  expect(html).toContain('required=""');
  expect(html).toContain('disabled=""');
});
