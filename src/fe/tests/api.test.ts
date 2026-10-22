import { expect, test } from "vitest";
import {
  remaining,
  timeLabel,
  masteryLabel,
  apiUrl,
  setApiSubject,
} from "../src/shared/api/api";
test("deadline expires independently of client timer ticks", () => {
  expect(
    remaining("2026-10-14T00:01:00Z", Date.parse("2026-10-14T00:00:30Z")),
  ).toBe(30);
  expect(
    remaining("2026-10-14T00:01:00Z", Date.parse("2026-10-14T00:02:00Z")),
  ).toBe(0);
  expect(timeLabel(61)).toBe("01:01");
});
test("HTTP and event streams keep the selected subject in request context", () => {
  setApiSubject("TOAN6", 7);
  expect(apiUrl("/sessions/room/stream")).toBe(
    "/api/sessions/room/stream?subject=TOAN6&grade=7",
  );
  expect(apiUrl("/overview?filter=all")).toBe(
    "/api/overview?filter=all&subject=TOAN6&grade=7",
  );
  setApiSubject("TIN6");
});
test("unknown mastery never becomes zero", () => {
  expect(masteryLabel(null)).toBe("Chưa có bằng chứng");
  expect(masteryLabel(0)).toContain("0%");
});
test("unselected context does not silently choose Informatics", () => {
  setApiSubject("");
  expect(apiUrl("/me")).toBe("/api/me?grade=6");
});
