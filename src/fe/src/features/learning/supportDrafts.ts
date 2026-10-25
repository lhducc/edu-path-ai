import type { Row } from "../../shared/api/api";

export type CommentDraft = {
  body: string;
  artifactId: string;
  visibility: string;
};
export type SupportDraft = { path?: Row; comment?: CommentDraft };

// Session memory only: rotate this store on identity changes; never persist student drafts in browser storage.
export function createSupportDrafts() {
  const drafts = new Map<string, SupportDraft>();
  return {
    get: (key: string) => drafts.get(key),
    hasDrafts: () => drafts.size > 0,
    clear: () => drafts.clear(),
    clearIfUnchanged(
      key: string,
      kind: "path" | "comment",
      expected: Row | CommentDraft,
    ) {
      const current = drafts.get(key);
      if (
        !current ||
        JSON.stringify(current[kind]) !== JSON.stringify(expected)
      )
        return;
      delete current[kind];
      if (!current.path && !current.comment) drafts.delete(key);
    },
    set(key: string, kind: "path" | "comment", value: Row) {
      const next = { ...drafts.get(key) };
      const dirty =
        kind === "path"
          ? Boolean(value.summary || value.items?.length || value.artifactId)
          : Boolean(
              value.body ||
              value.artifactId ||
              value.visibility !== "TEACHER_ONLY",
            );
      if (dirty) Object.assign(next, { [kind]: structuredClone(value) });
      else delete next[kind];
      if (next.path || next.comment) drafts.set(key, next);
      else drafts.delete(key);
    },
  };
}
export type SupportDrafts = ReturnType<typeof createSupportDrafts>;
export function warnSupportReload(
  drafts: SupportDrafts,
  event: Pick<BeforeUnloadEvent, "preventDefault" | "returnValue">,
) {
  if (!drafts.hasDrafts()) return;
  event.preventDefault();
  event.returnValue = "";
}
export function supportDraftKey(
  school: string,
  teacher: string,
  subject: string,
  grade: number,
  student: string,
) {
  return JSON.stringify([school, teacher, subject, grade, student]);
}
