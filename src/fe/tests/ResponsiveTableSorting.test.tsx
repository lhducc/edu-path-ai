import { afterEach, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";
import type { TableSort } from "../src/shared/table/tableSort";

const local = vi.hoisted(() => ({ sort: null as TableSort }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState() {
    return [
      local.sort,
      (update: any) => {
        local.sort = typeof update === "function" ? update(local.sort) : update;
      },
    ];
  },
}));
import { ResponsiveTable } from "../src/shared/ui/components";

function elements(node: ReactNode): ReactElement<any>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const element = node as ReactElement<any>;
  return [element, ...elements(element.props.children)];
}
function text(node: ReactNode): string {
  if (Array.isArray(node)) return node.map(text).join("");
  return node && typeof node === "object" && "props" in node
    ? text((node as ReactElement<any>).props.children)
    : String(node ?? "");
}
const children = [
  <thead key="head">
    <tr>
      <th>Học sinh</th>
      <th>Điểm</th>
      <th>Thao tác</th>
    </tr>
  </thead>,
  <tbody key="body">
    <tr key="a">
      <td>
        <div>
          <strong>Học sinh 2</strong>
          <small>k2</small>
        </div>
      </td>
      <td>7/20</td>
      <td>
        <button>Xem A</button>
      </td>
    </tr>
    <tr key="b">
      <td>
        <div>
          <strong>Học sinh 10</strong>
          <small>k10</small>
        </div>
      </td>
      <td>5/10</td>
      <td>
        <button>Xem B</button>
      </td>
    </tr>
    <tr key="c">
      <td>
        <div>
          <strong>Học sinh 1</strong>
          <small>k1</small>
        </div>
      </td>
      <td>10/10</td>
      <td>
        <button>Xem C</button>
      </td>
    </tr>
  </tbody>,
];
function view(props = {}) {
  return elements(ResponsiveTable({ children, ...props }));
}
function rows(props = {}) {
  return view(props)
    .filter((e) => e.type === "tbody")
    .flatMap((e) => elements(e.props.children).filter((e) => e.type === "tr"));
}
function names(props = {}) {
  return rows(props).map((row) =>
    text(elements(row).find((e) => e.type === "td")!.props.children),
  );
}
function sort(label: string, props = {}) {
  view(props)
    .find((e) => e.props["aria-label"] === `Sắp xếp theo ${label}`)!
    .props.onClick();
}
afterEach(() => {
  local.sort = null;
});

it("sorts real rows in both directions using nested names and natural numbers", () => {
  expect(names()).toEqual(["Học sinh 2k2", "Học sinh 10k10", "Học sinh 1k1"]);
  sort("Học sinh");
  expect(names()).toEqual(["Học sinh 1k1", "Học sinh 2k2", "Học sinh 10k10"]);
  sort("Học sinh");
  expect(names()).toEqual(["Học sinh 10k10", "Học sinh 2k2", "Học sinh 1k1"]);
  expect(text(rows()[0])).toContain("Xem B");
});

it("uses ratio values and supports the mobile sort controls", () => {
  const select = view().find((e) => e.type === "select")!;
  select.props.onChange({ target: { value: "1" } });
  expect(names()).toEqual(["Học sinh 2k2", "Học sinh 10k10", "Học sinh 1k1"]);
  view()
    .find((e) => e.props["aria-label"] === "Đổi sang giảm dần")!
    .props.onClick();
  expect(names()).toEqual(["Học sinh 1k1", "Học sinh 10k10", "Học sinh 2k2"]);
});

it("delegates controlled sorting without reordering already paginated rows", () => {
  const onSort = vi.fn();
  const props = {
    onSort,
    sortState: { column: 0, direction: "ascending" as const },
  };
  sort("Điểm", props);
  expect(onSort).toHaveBeenCalledWith(1);
  expect(names(props)).toEqual([
    "Học sinh 2k2",
    "Học sinh 10k10",
    "Học sinh 1k1",
  ]);
  expect(local.sort).toBeNull();
});

it("keeps fixed-order tables unchanged when sorting is disabled", () => {
  local.sort = { column: 0, direction: "ascending" };
  expect(names({ sortable: false })).toEqual([
    "Học sinh 2k2",
    "Học sinh 10k10",
    "Học sinh 1k1",
  ]);
  expect(
    view({ sortable: false }).some(
      (e) => e.props["aria-label"] === "Sắp xếp theo Học sinh",
    ),
  ).toBe(false);
});
