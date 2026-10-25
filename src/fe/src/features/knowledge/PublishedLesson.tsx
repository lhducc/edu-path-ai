import { useState } from "react";
import { ArrowLeft, ChevronRight, BookOpen } from "lucide-react";
import { apiUrl } from "../../shared/api/api";
import type { Row } from "../../shared/api/api";

export function PublishedLesson({
  lesson,
  onSectionChange,
  activeSectionId,
}: {
  lesson: Row;
  onSectionChange?: (title: string, id: string) => void;
  activeSectionId?: string;
}) {
  const [localActive, setActive] = useState("");
  const active = activeSectionId ?? localActive;
  const parts: Row[] = lesson.sections || [];
  const chunks: Row[] = lesson.chunks || [];
  return (
    <>
      {!!parts.length && !active && (
        <div className="knowledge-parts-grid">
          {parts.map((s, i) => (
            <button
              type="button"
              className="knowledge-part-card"
              key={s.id}
              onClick={() => {
                setActive(s.id);
                onSectionChange?.(s.title, s.id);
              }}
            >
              <span className="knowledge-part-icon">
                <BookOpen size={24} />
              </span>
              <span className="knowledge-part-copy">
                <small>PHẦN {i + 1}</small>
                <strong>{s.title}</strong>
                <span>
                  {chunks.some((c) => c.section_id === s.id) ||
                  (lesson.sectionPages || []).some(
                    (p: Row) => p.section_id === s.id,
                  )
                    ? "Khám phá nội dung"
                    : "Đang chuẩn bị nội dung"}
                </span>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}
      {active && (
        <section>
          {activeSectionId === undefined && (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setActive("");
                onSectionChange?.("", "");
              }}
            >
              <ArrowLeft size={16} />
              Các phần học
            </button>
          )}
          <h2>{parts.find((s) => s.id === active)?.title}</h2>
          <div className="knowledge-page-grid">
            {(lesson.sectionPages || [])
              .filter((p: Row) => p.section_id === active)
              .map((p: Row) => (
                <article
                  className="knowledge-page-card"
                  key={`${p.version_id}:${p.page}`}
                >
                  <strong>
                    {p.title} ·{" "}
                    {p.printed_page
                      ? `Trang sách ${p.printed_page}`
                      : `Trang PDF ${p.page}`}
                  </strong>
                  <a
                    href={apiUrl(
                      `/knowledge/${p.version_id}/pages/${p.page}/image`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img
                      loading="lazy"
                      src={apiUrl(
                        `/knowledge/${p.version_id}/pages/${p.page}/image`,
                      )}
                      alt={`${p.title}, trang ${p.printed_page || p.page}`}
                    />
                  </a>
                </article>
              ))}
          </div>
          {!chunks.some((c) => c.section_id === active) &&
            !(lesson.sectionPages || []).some(
              (p: Row) => p.section_id === active,
            ) && <p>Nội dung phần này đang được chuẩn bị.</p>}
        </section>
      )}
    </>
  );
}
