import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { normalizeEntryUrl } from "../src/app/entryRoute";
import {
  TeacherClasses,
  TeacherOverview,
} from "../src/features/practice/QuizWorkspace";
import type { Context } from "../src/app/App";
it("recovers legacy preview login URLs without activating a mock login", () => {
  expect(normalizeEntryUrl("https://school.test/?preview=1&screen=login")).toBe(
    "/",
  );
  expect(
    normalizeEntryUrl(
      "https://school.test/?preview=1&screen=login&lang=vi#top",
    ),
  ).toBe("/?lang=vi#top");
  expect(normalizeEntryUrl("https://school.test/?preview=1")).toBe(
    "/?preview=1",
  );
});
const ctx = {
  user: {
    id: "teacher",
    name: "Teacher",
    assignments: [{ role: "TEACHER", classId: "a" }],
  },
  data: {
    classes: [
      {
        id: "a",
        name: "6A4",
        year_name: "2026–2027",
        homeroom_teacher_id: "teacher",
      },
      { id: "b", name: "6A7" },
    ],
    students: [{ name: "Student", class_ids: ["a"] }],
    subject: { name: "Tin học" },
  },
  notify() {},
  navigate() {},
  reload: async () => {},
  preview: false,
} as unknown as Context;
it("uses assigned class cards in both modes and shows real homeroom without prototype notes", () => {
  for (const prototype of [true, false]) {
    const html = renderToStaticMarkup(
      <TeacherClasses ctx={{ ...ctx, prototype }} />,
    );
    expect(html).toContain("Lớp 6A4");
    expect(html).not.toContain("Lớp 6A7");
    expect(html).toContain("Lớp chủ nhiệm");
    expect(html).toContain("1 học sinh");
    const overview = renderToStaticMarkup(
      <TeacherOverview ctx={{ ...ctx, prototype }} />,
    );
    expect(overview).toContain("6A4");
    expect(overview).not.toContain("Phác thảo");
  }
});
import { sourceVersionLabel } from "../src/features/knowledge/sourcePresentation";
it("hides known setup version labels without hiding legitimate book versions", () => {
  expect(sourceVersionLabel("Bản demo đối chiếu PDF 2026-10-23")).toBe("");
  expect(sourceVersionLabel("Bản mẫu UI")).toBe("");
  expect(sourceVersionLabel("Bản 2026")).toBe("Bản 2026");
});
