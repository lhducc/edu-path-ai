import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StudentHome, type Context } from "../src/app/App";
import { ResponsiveTable, WorkEditor } from "../src/shared/ui/components";
import { FamilyContext } from "../src/features/family/FamilyContext";
import { StudentRegistry } from "../src/features/school/StudentRegistry";
import { Knowledge } from "../src/features/learning/Workspace";
import { previewOverview, previewUser } from "../src/preview/preview";

const ctx: Context = {
  user: previewUser,
  data: previewOverview,
  preview: true,
  navigate: () => {},
  notify: () => {},
  reload: async () => {},
};

it("prioritizes an assigned path but never presents an unreviewed proposal as assigned", () => {
  const html = renderToStaticMarkup(<StudentHome ctx={ctx} />);
  expect(html).toContain("Tiếp tục lộ trình");
  expect(html).not.toContain("Chạm vào tri thức");
  const proposed = {
    ...ctx,
    data: {
      ...previewOverview,
      profile: {
        paths: [
          { status: "TEACHER_REVIEW", summary: "PROPOSAL_ONLY", items: [{}] },
        ],
      },
    },
  };
  const proposalHTML = renderToStaticMarkup(<StudentHome ctx={proposed} />);
  expect(proposalHTML).not.toContain("PROPOSAL_ONLY");
  expect(proposalHTML).toContain("Mở bài học");
});

it("derives mobile record labels from real table headings without changing actions or colspan", () => {
  const html = renderToStaticMarkup(
    <ResponsiveTable>
      <thead>
        <tr>
          <>
            <th>Học sinh</th>
            <th>Điểm</th>
          </>
          <th />
        </tr>
      </thead>
      <tbody>
        <tr>
          <>
            <td>Minh An</td>
            <>
              <td>7/10</td>
            </>
          </>
          <td>
            <button>Xem</button>
          </td>
        </tr>
        <tr>
          <td colSpan={3}>Chưa có điểm</td>
        </tr>
      </tbody>
    </ResponsiveTable>,
  );
  expect(html).toContain('data-label="Học sinh"');
  expect(html).toContain('data-label="Điểm"');
  expect(html).toContain("<button>Xem</button>");
  expect(html).toContain('colSpan="3"');
});

it("keeps both new-parent provisioning and existing-parent linking in the registry", () => {
  const html = renderToStaticMarkup(
    <StudentRegistry ctx={ctx} initialTab="parents" />,
  );
  expect(html).toContain("Cấp tài khoản phụ huynh");
  expect(html).toContain("Liên kết tài khoản đã có");
  expect(html).not.toContain('type="password"');
});

it("opens long work in a page editor rather than a dialog", () => {
  const html = renderToStaticMarkup(
    <WorkEditor title="Soạn đề" close={() => {}} busy>
      <textarea />
    </WorkEditor>,
  );
  expect(html).not.toContain("<dialog");
  expect(html).toContain("disabled");
  expect(html).toContain("Đóng trình soạn");
});

it("keeps the head's curriculum route separate from source upload", () => {
  const html = renderToStaticMarkup(<Knowledge ctx={ctx} view="curriculum" />);
  expect(html).toContain("Thêm bài học");
  expect(html).not.toContain("Thêm nguồn");
  expect(html).not.toContain("Tải nguồn mới");
});

it("keeps parent context on linked identities instead of the school subject directory", () => {
  const parent = {
    ...ctx,
    parentStudentId: "child-b",
    data: {
      ...previewOverview,
      children: [
        { id: "child-a", name: "An", student_code: "001" },
        { id: "child-b", name: "An", student_code: "002" },
      ],
    },
  };
  const html = renderToStaticMarkup(<FamilyContext ctx={parent} />);
  expect(html).toContain("An · 001");
  expect(html).toContain("An · 002");
  expect(html).not.toContain("Toán");
  expect(html).not.toContain('aria-label="Khối đang chọn"');
});
