import { expect, it } from "vitest";
import {
  adminNavigation,
  navigationGroups,
  navigationParent,
} from "../src/app/navigation";

it("groups every actor's navigation once without adding other actors' pages", () => {
  const expected: Record<string, string[]> = {
    STUDENT: [
      "home",
      "subjects",
      "practice",
      "tests",
      "paths",
      "gradebook",
      "profile",
    ],
    TEACHER: [
      "home",
      "students",
      "teacher",
      "test-plans",
      "bank",
      "gradebook",
      "map",
    ],
    SUBJECT_HEAD: ["home", "knowledge"],
    ADMIN: [
      "home",
      "years",
      "classes",
      "subjects",
      "intake",
      "cohorts",
      "users",
      "knowledge",
      "budget",
      "audit",
      "settings",
    ],
    PARENT: ["home", "gradebook", "profile"],
  };
  for (const [role, pages] of Object.entries(expected)) {
    const groups = navigationGroups(role);
    expect(groups.flatMap((g) => g.pages).sort()).toEqual([...pages].sort());
    expect(groups.every((g) => g.title && g.description)).toBe(true);
  }
});

it("uses one approved admin menu and keeps nested operations under their owner", () => {
  const ids = adminNavigation.map((item) => item.id);
  expect(ids).toEqual(
    navigationGroups("ADMIN").flatMap((group) => group.pages),
  );
  expect(adminNavigation.find((item) => item.id === "users")?.label).toBe(
    "Cán bộ nhà trường",
  );
  expect(adminNavigation.find((item) => item.id === "intake")?.label).toBe(
    "Quản lý học sinh",
  );
  expect(adminNavigation.find((item) => item.id === "knowledge")?.label).toBe(
    "Học liệu & chương trình",
  );
  expect(navigationParent("assignments")).toBe("users");
  expect(navigationParent("accounts")).toBe("intake");
  expect(navigationParent("parents")).toBe("intake");
  expect(navigationParent("cohorts")).toBe("cohorts");
});
