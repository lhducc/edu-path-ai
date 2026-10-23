import { useState } from "react";
import type { Context } from "../../app/App";
import { SchoolAdmin } from "./School";

export function StaffRegistry({
  ctx,
  initialTab = "users",
}: {
  ctx: Context;
  initialTab?: string;
}) {
  const [tab, setTab] = useState(initialTab);
  return (
    <>
      <h1 className="sr-only">Cán bộ nhà trường</h1>
      <div className="workspace-tabs" aria-label="Cán bộ nhà trường">
        <button aria-pressed={tab === "users"} onClick={() => setTab("users")}>
          Tài khoản & quyền
        </button>
        <button
          aria-pressed={tab === "assignments"}
          onClick={() => setTab("assignments")}
        >
          Phân công
        </button>
      </div>
      <SchoolAdmin key={tab} ctx={ctx} view={tab} />
    </>
  );
}
