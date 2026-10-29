import { afterEach, expect, it, vi } from "vitest";
import {
  courseSelection,
  rememberCourse,
  forgetCourse,
} from "../src/features/auth/courseSelection";
import type { User } from "../src/shared/api/api";

afterEach(() => vi.unstubAllGlobals());
const user: User = {
  id: "student",
  schoolId: "school",
  username: "student",
  name: "Student",
  assignments: [
    { role: "STUDENT", subject: "MATH6", classId: "a", grade: 6 },
    { role: "STUDENT", subject: "TIN6", classId: "a", grade: 6 },
    { role: "STUDENT", subject: "TIN6", classId: "b", grade: 7 },
  ],
};
it("restores only an assigned course for the same account and school and clears it on logout", () => {
  const stored = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => stored.get(k) || null,
    setItem: (k: string, v: string) => stored.set(k, v),
    removeItem: (k: string) => stored.delete(k),
  });
  expect(courseSelection(user)).toEqual({ code: "MATH6", grade: 6 });
  rememberCourse(user, "TIN6", 7);
  expect(courseSelection(user)).toEqual({ code: "TIN6", grade: 7 });
  expect(courseSelection({ ...user, id: "other" })).toEqual({
    code: "MATH6",
    grade: 6,
  });
  expect(courseSelection({ ...user, schoolId: "other" })).toEqual({
    code: "MATH6",
    grade: 6,
  });
  expect(
    courseSelection({ ...user, assignments: user.assignments.slice(0, 2) }),
  ).toEqual({ code: "MATH6", grade: 6 });
  rememberCourse(user, "FOREIGN", 6);
  expect(courseSelection(user)).toEqual({ code: "TIN6", grade: 7 });
  forgetCourse(user);
  expect(courseSelection(user)).toEqual({ code: "MATH6", grade: 6 });
});
it("does not let malformed or unavailable storage break login or logout", () => {
  vi.stubGlobal("sessionStorage", {
    getItem: () => "not-json",
    setItem: () => {
      throw Error("blocked");
    },
    removeItem: () => {
      throw Error("blocked");
    },
  });
  expect(courseSelection(user)).toEqual({ code: "MATH6", grade: 6 });
  expect(() => rememberCourse(user, "TIN6", 6)).not.toThrow();
  expect(() => forgetCourse(user)).not.toThrow();
  expect(courseSelection({ ...user, assignments: [] })).toEqual({
    code: "",
    grade: 6,
  });
});
