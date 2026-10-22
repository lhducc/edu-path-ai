import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SchoolAdmin, StaffOverview, SubjectDirectory } from "../src/features/school/School";
import { previewOverview, previewUser } from "../src/preview/preview";
import type { Context } from "../src/app/App";

const context: Context = {
  user: previewUser,
  data: previewOverview,
  preview: true,
  reload: async () => {},
  notify: () => {},
  navigate: () => {},
};
describe("role workspace boundaries", () => {
  it("gives the head a governance overview rather than student/class progress", () => {
    const head = {
      ...context,
      user: {
        ...previewUser,
        assignments: [{ role: "SUBJECT_HEAD", subject: "TIN6", classId: "" }],
      },
    };
    const html = renderToStaticMarkup(<StaffOverview ctx={head} head />);
    expect(html).toContain("Phiên bản học liệu");
    expect(html).not.toContain("Lớp được phân công");
    expect(html).not.toContain("đã hoàn thành");
  });
  it("manages the curriculum from the class directory", () => {
    const html = renderToStaticMarkup(
      <SchoolAdmin ctx={context} view="classes" />,
    );
    expect(html).toContain("Chương trình môn học");
  });
  it("keeps provisioning forms out of the school overview", () => {
    const html = renderToStaticMarkup(<SchoolAdmin ctx={context} />);
    expect(html).toContain("Tổng quan nhà trường");
    expect(html).toContain("Sẵn sàng triển khai");
    expect(html).not.toContain('type="password"');
  });
  it("presents multiple configured subjects without claiming content is available for all", () => {
    const html = renderToStaticMarkup(<SubjectDirectory ctx={context} />);
    expect(html).toContain("Toán");
    expect(html).toContain("Tin học");
    expect(html).toContain("Chưa có nội dung học tập khả dụng");
    expect(html).not.toContain("Thêm tài khoản");
  });
  it("separates teacher overview from the question editor", () => {
    const teacher = {
      ...context,
      user: {
        ...previewUser,
        assignments: [
          { role: "TEACHER", subject: "TIN6", classId: "preview-6a" },
        ],
      },
    };
    const html = renderToStaticMarkup(<StaffOverview ctx={teacher} />);
    expect(html).toContain("Học sinh &amp; lộ trình");
    expect(html).not.toContain("Đáp án đúng");
    expect(html).not.toContain('type="password"');
  });
  it("limits the teacher subject directory to assigned subjects", () => {
    const teacher = {
      ...context,
      user: {
        ...previewUser,
        assignments: [
          { role: "TEACHER", subject: "TIN6", classId: "preview-6a" },
        ],
      },
    };
    const html = renderToStaticMarkup(<SubjectDirectory ctx={teacher} staff />);
    expect(html).toContain("Tin học");
    expect(html).not.toContain("Toán");
  });
});
