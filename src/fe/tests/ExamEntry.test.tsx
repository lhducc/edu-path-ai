import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { JoinTest, type Context } from "../src/app/App";
import { Profile } from "../src/features/learning/Workspace";
import { previewUser, previewOverview } from "../src/preview/preview";

const base: Context = {
  preview: false,
  user: previewUser,
  data: previewOverview,
  navigate: () => {},
  notify: () => {},
  reload: async () => {},
};
it("keeps code entry independent from resuming a current exam or approval request", () => {
  const html = renderToStaticMarkup(
    <JoinTest
      ctx={{
        ...base,
        data: {
          ...previewOverview,
          mySession: { id: "room", title: "Đề đang làm", state: "IN_PROGRESS" },
        },
      }}
    />,
  );
  expect(html).toContain("Tham gia phòng kiểm tra");
  expect(html).toContain("Tiếp tục phòng kiểm tra");
  expect(html.indexOf("</form>")).toBeLessThan(
    html.indexOf("Tiếp tục phòng kiểm tra"),
  );
  const empty = renderToStaticMarkup(
    <JoinTest
      ctx={{ ...base, data: { ...previewOverview, mySession: null } }}
    />,
  );
  expect(empty).not.toContain("Tiếp tục phòng kiểm tra");
  const pending = renderToStaticMarkup(
    <JoinTest
      ctx={{
        ...base,
        data: {
          ...previewOverview,
          mySession: { id: "room", title: "Đề", admission_status: "PENDING" },
        },
      }}
    />,
  );
  expect(pending).toContain("Xem yêu cầu vào phòng");
  expect(pending).not.toContain("Tiếp tục phòng kiểm tra");
});
it("explains weighted evidence without exposing implementation identifiers to students", () => {
  const profile = {
    mastery: [
      {
        unit_id: "unit",
        title: "An toàn",
        mastery: 20,
        evidence_count: 5,
        formula_version: "weighted-points-v1",
      },
    ],
    results: [],
    paths: [],
  };
  const html = renderToStaticMarkup(
    <Profile
      ctx={{ ...base, data: { ...previewOverview, profile } }}
      studentId={previewUser.id}
    />,
  );
  expect(html).toContain("Em đạt 20% số điểm");
  expect(html).toContain("Câu hỏi nhiều điểm");
  expect(html).not.toContain("weighted-points-v1");
});
