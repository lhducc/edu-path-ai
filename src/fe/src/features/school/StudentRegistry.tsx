import { useState } from "react";
import type { Context } from "../../app/App";
import { Intake } from "../learning/LMS";
import { SchoolAdmin } from "./School";

export function StudentRegistry({
  ctx,
  initialTab = "profiles",
}: {
  ctx: Context;
  initialTab?: string;
}) {
  const [tab, setTab] = useState(initialTab);
  return (
    <>
      <h1 className="sr-only">Học sinh & gia đình</h1>
      <div className="workspace-tabs" aria-label="Hồ sơ học sinh">
        <button
          aria-pressed={tab === "profiles"}
          onClick={() => setTab("profiles")}
        >
          Hồ sơ & nhập học
        </button>
        <button
          aria-pressed={tab === "parents"}
          onClick={() => setTab("parents")}
        >
          Phụ huynh liên kết
        </button>
      </div>
      {tab === "parents" ? (
        <SchoolAdmin ctx={ctx} view="parents" embedded />
      ) : (
        <Intake ctx={ctx} embedded />
      )}
    </>
  );
}
