import { expect, it } from "vitest";
import { navigationGroups } from "../src/app/navigation";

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
    SUBJECT_HEAD: ["home", "knowledge", "curriculum"],
    ADMIN: [
      "home",
      "years",
      "classes",
      "subjects",
      "intake",
      "cohorts",
      "accounts",
      "users",
      "assignments",
      "sources",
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
