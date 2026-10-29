import type { User } from "../../shared/api/api";

const key = (u: User) => `edupath:course:${JSON.stringify([u.schoolId, u.id])}`;

export function courseSelection(u: User) {
  let saved: { code?: string; grade?: number } | null = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(key(u)) || "null");
  } catch {
    /* Storage may be disabled. */
  }
  const assignment =
    u.assignments.find(
      (a) => a.subject === saved?.code && (a.grade || 6) === saved?.grade,
    ) || u.assignments.find((a) => a.subject);
  return { code: assignment?.subject || "", grade: assignment?.grade || 6 };
}

export function rememberCourse(u: User, code: string, grade: number) {
  if (
    !u.assignments.some((a) => a.subject === code && (a.grade || 6) === grade)
  )
    return;
  try {
    sessionStorage.setItem(key(u), JSON.stringify({ code, grade }));
  } catch {
    /* Course selection still works without storage. */
  }
}

export function forgetCourse(u: User) {
  try {
    sessionStorage.removeItem(key(u));
  } catch {
    /* Logout must not depend on storage. */
  }
}
