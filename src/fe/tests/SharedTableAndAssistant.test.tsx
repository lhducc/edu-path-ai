import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ResponsiveTable } from "../src/shared/ui/components";
import { sortTableRows, compareTableValues } from "../src/shared/table/tableSort";
import { staffRows } from "../src/features/school/setup/StaffDirectory";
import { LessonAssistant, askLesson } from "../src/features/assistant/LessonAssistant";
it("sorts the complete result before pagination, including natural numbers and dates", () => {
  const rows = Array.from({ length: 23 }, (_, i) => ({
    name: `Lớp ${23 - i}`,
    dob: i === 0 ? "31/01/2020" : "01/02/2019",
  }));
  const sorted = sortTableRows(
    rows,
    { column: 0, direction: "ascending" },
    (r) => [r.name],
  );
  expect(sorted.slice(0, 10).map((r) => r.name)).toEqual(
    Array.from({ length: 10 }, (_, i) => `Lớp ${i + 1}`),
  );
  expect(rows[0].name).toBe("Lớp 23");
  expect(compareTableValues("31/01/2020", "01/02/2019")).toBeGreaterThan(0);
  expect(compareTableValues(9, 10)).toBeLessThan(0);
  expect(compareTableValues("9,8", "9,75")).toBeGreaterThan(0);
  expect(compareTableValues("7/20", "5/10")).toBeLessThan(0);
});
it("adds accessible sortable column controls, preserving action and checkbox headers", () => {
  const html = renderToStaticMarkup(
    <ResponsiveTable>
      <thead>
        <tr>
          <th>Họ tên</th>
          <th>Thao tác</th>
          <th>
            <input type="checkbox" aria-label="Chọn tất cả" readOnly />
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>An</td>
          <td>Xem</td>
          <td />
        </tr>
      </tbody>
    </ResponsiveTable>,
  );
  expect(html).toContain('aria-sort="none"');
  expect(html).toContain("Sắp xếp theo Họ tên");
  expect(html).not.toContain("Sắp xếp theo Thao tác");
  expect(html).toContain('data-label="Họ tên"');
});
it("combines staff filters and excludes student or parent roles", () => {
  const data = {
    users: [
      {
        name: "An",
        username: "an",
        phone: "0901234567",
        email: "an@example.test",
        roles: ["TEACHER"],
        active: true,
        mustChangePassword: true,
        id: "a",
      },
      {
        name: "Bình",
        username: "binh",
        roles: ["ADMIN"],
        active: true,
        id: "b",
      },
      { name: "An học sinh", username: "hs", roles: ["STUDENT"], id: "s" },
    ],
    teaching: [{ userId: "a", subject: "TIN6" }],
    heads: [],
  };
  expect(
    staffRows(data, "example.test", "TEACHER", "TIN6", "pending").map(
      (u: any) => u.id,
    ),
  ).toEqual(["a"]);
  expect(staffRows(data, "", "ADMIN", "TIN6", "")).toEqual([]);
  expect(staffRows(data, "", "", "", "")).toHaveLength(2);
});
it("shares the quiz chat presentation in lessons while sending the exact lesson context", async () => {
  const html = renderToStaticMarkup(
    <LessonAssistant lessonId="lesson-2" title="Xử lí thông tin" />,
  );
  expect(html).toContain("assistant-mascot");
  expect(html).toContain("practice-chat-composer");
  expect(html).toContain("Xử lí thông tin");
  expect(html).not.toContain("Đang xem câu");
  const request = vi.fn().mockResolvedValue({
    answer: "Phản hồi",
    sources: [{ id: "s", title: "SGK", page: 12 }],
  });
  const reply = await askLesson("lesson-2", "Câu hỏi", request);
  expect(request).toHaveBeenCalledWith("/assistant", "POST", {
    lessonId: "lesson-2",
    message: "Câu hỏi",
  });
  expect(reply.sources?.[0].page).toBe(12);
  const failure = vi.fn().mockRejectedValue(Error("Chưa có nguồn được duyệt"));
  await expect(askLesson("lesson-2", "Hỏi", failure)).rejects.toThrow(
    "Chưa có nguồn",
  );
});
