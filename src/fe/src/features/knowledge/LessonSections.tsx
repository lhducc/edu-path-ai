import { NumberInput } from "../../shared/ui/NumberInput";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  Library,
  Users,
} from "lucide-react";
import { api, apiUrl, type Row } from "../../shared/api/api";
import { Badge, Modal } from "../../shared/ui/components";

export function LessonSections({
  lesson,
  sections,
  sources,
  links,
  people,
  editors,
  canEdit,
  canManage,
  busy,
  run,
  openSource,
}: {
  lesson: Row;
  sections: Row[];
  sources: Row[];
  links: Row[];
  people: Row[];
  editors: Row[];
  canEdit: boolean;
  canManage: boolean;
  busy: boolean;
  run: (f: () => Promise<void>) => Promise<void>;
  openSource: (id: string) => void;
}) {
  const [active, setActive] = useState("");
  const [pool, setPool] = useState(false),
    [assign, setAssign] = useState(false);
  const [pages, setPages] = useState<Row[]>([]),
    [issue, setIssue] = useState(""),
    [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Row[]>([]);
  const section = sections.find((s) => s.id === active);
  const ownLinks = links.filter((p) => p.section_id === active);
  const sourceKey = sources.map((s) => `${s.id}:${s.revision}`).join(",");
  useEffect(() => {
    if (!active && !pool) return;
    let live = true;
    setLoading(true);
    setIssue("");
    Promise.allSettled(
      sources
        .filter((s) => s.status !== "ARCHIVED")
        .map(async (s) => {
          const list: Row[] = await api(`/knowledge/${s.id}/pages`);
          return list.map((p) => ({ ...p, title: s.title, status: s.status }));
        }),
    ).then((results) => {
      if (!live) return;
      setPages(
        results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])),
      );
      setIssue(
        results
          .filter((r) => r.status === "rejected")
          .map((r) => (r as PromiseRejectedResult).reason.message)
          .join(" "),
      );
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [active, pool, sourceKey]);
  function enter(id: string) {
    setActive(id);
    setSelected(
      links
        .filter((p) => p.section_id === id)
        .map((p) => ({
          versionId: p.version_id,
          page: p.page,
          printedPage: p.printed_page || 0,
        })),
    );
  }
  function toggle(p: Row, checked: boolean) {
    setSelected((current) =>
      checked
        ? [
            ...current,
            { versionId: p.version_id, page: p.page, printedPage: 0 },
          ]
        : current.filter(
            (x) => x.versionId !== p.version_id || x.page !== p.page,
          ),
    );
  }
  const assigned = editors.filter((e) => e.lesson_id === lesson.id);
  return (
    <>
      {!section ? (
        <>
          <div className="knowledge-parts-heading">
            <h2>Các phần học</h2>
            <div className="knowledge-toolbar-actions">
              <button
                className="button secondary"
                onClick={() => setPool(true)}
              >
                <Library size={17} />
                Kho trang của bài <span>{sources.length}</span>
              </button>
              {canManage && (
                <button
                  className="button secondary"
                  onClick={() => setAssign(true)}
                >
                  <Users size={17} />
                  Phân công biên soạn
                </button>
              )}
            </div>
          </div>
          {!!assigned.length && (
            <p className="knowledge-assignees">
              Biên soạn: {assigned.map((e) => e.name).join(", ")}
            </p>
          )}
          <div className="knowledge-parts-grid">
            {sections.map((s, i) => {
              const own = links.filter((p) => p.section_id === s.id);
              const ready =
                own.length > 0 && own.every((p) => p.status === "PUBLISHED");
              return (
                <button
                  className="knowledge-part-card"
                  key={s.id}
                  onClick={() => enter(s.id)}
                >
                  <span className="knowledge-part-icon">
                    <FileText size={24} />
                  </span>
                  <span className="knowledge-part-copy">
                    <small>PHẦN {i + 1}</small>
                    <strong>{s.title}</strong>
                    <span>
                      {own.length
                        ? `${own.length} trang sách đã chọn`
                        : "Chưa chọn trang sách"}
                    </span>
                  </span>
                  <Badge tone={ready ? "green" : own.length ? "blue" : "gray"}>
                    {ready
                      ? "Đã xuất bản"
                      : own.length
                        ? "Đang biên soạn"
                        : "Chưa có nguồn"}
                  </Badge>
                  <ChevronRight size={19} />
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <section className="panel knowledge-section-workspace">
          <div className="knowledge-parts-heading">
            <div>
              <button className="text-button" onClick={() => setActive("")}>
                <ArrowLeft size={16} />
                Các phần học
              </button>
              <h2>{section.title}</h2>
            </div>
            <Badge tone="blue">{ownLinks.length} trang đã chọn</Badge>
          </div>
          <p className="muted">
            Chọn trang từ kho của bài. Một trang có thể dùng cho nhiều phần;
            không cần tải lại hay cắt ảnh.
          </p>
          {loading && <p role="status">Đang mở các trang PDF…</p>}
          {issue && (
            <p className="form-error" role="alert">
              {issue}
            </p>
          )}
          {!loading && !pages.length && (
            <p>
              Chưa có trang sách. Quay lại bài để tải các PDF lên kho trang.
            </p>
          )}
          <div className="knowledge-page-grid">
            {pages.map((p) => {
              const choice = selected.find(
                (x) => x.versionId === p.version_id && x.page === p.page,
              );
              const locked =
                p.status === "PUBLISHED" ||
                p.status === "SUBMITTED" ||
                !canEdit;
              return (
                <article
                  className={`knowledge-page-card ${choice ? "selected" : ""}`}
                  key={`${p.version_id}:${p.page}`}
                >
                  <label className="knowledge-page-check">
                    <input
                      type="checkbox"
                      checked={!!choice}
                      disabled={busy || locked}
                      onChange={(e) => toggle(p, e.target.checked)}
                    />
                    <span>
                      {p.title} · PDF {p.page}
                    </span>
                  </label>
                  <a
                    href={
                      apiUrl(`/knowledge/${p.version_id}/original`) +
                      `#page=${p.page}`
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img
                      loading="lazy"
                      src={apiUrl(
                        `/knowledge/${p.version_id}/pages/${p.page}/image`,
                      )}
                      alt={`${p.title}, trang PDF ${p.page}`}
                    />
                  </a>
                  {choice && (
                    <label>
                      Trang sách
                      <NumberInput
                        min={1}
                        max={10000}
                        placeholder="Ví dụ 13"
                        disabled={busy || locked}
                        value={choice.printedPage || ""}
                        onChange={(e) =>
                          setSelected(
                            selected.map((x) =>
                              x === choice
                                ? { ...x, printedPage: Number(e.target.value) }
                                : x,
                            ),
                          )
                        }
                      />
                    </label>
                  )}
                  <button
                    className="text-button"
                    disabled={busy}
                    onClick={() => openSource(p.version_id)}
                  >
                    Nội dung và duyệt tài liệu
                    <ChevronRight size={16} />
                  </button>
                </article>
              );
            })}
          </div>
          {canEdit && (
            <div className="knowledge-toolbar-actions">
              <button
                className="button primary"
                disabled={busy || loading || !!issue}
                onClick={() =>
                  void run(async () => {
                    await api(`/lesson-sections/${section.id}/pages`, "PUT", {
                      pages: selected,
                      revision: section.source_revision,
                    });
                    setActive("");
                  })
                }
              >
                {busy ? "Đang lưu…" : "Lưu trang cho phần học"}
              </button>
            </div>
          )}
        </section>
      )}
      {pool && (
        <Modal
          title="Kho trang của bài"
          busy={busy}
          close={() => setPool(false)}
        >
          <div className="knowledge-pool-list">
            {loading && <p>Đang mở trang…</p>}
            {issue && <p role="alert">{issue}</p>}
            {pages.map((p) => (
              <button
                key={`${p.version_id}:${p.page}`}
                className="knowledge-pool-row"
                onClick={() => {
                  setPool(false);
                  openSource(p.version_id);
                }}
              >
                <img
                  loading="lazy"
                  src={apiUrl(
                    `/knowledge/${p.version_id}/pages/${p.page}/image`,
                  )}
                  alt=""
                />
                <span>
                  <strong>{p.title}</strong>
                  <small>Trang PDF {p.page}</small>
                </span>
                <ChevronRight size={18} />
              </button>
            ))}
            {!loading && !pages.length && (
              <p>Chưa tải trang sách lên bài này.</p>
            )}
          </div>
        </Modal>
      )}
      {assign && (
        <Modal
          title={`Phân công · ${lesson.title}`}
          busy={busy}
          close={() => setAssign(false)}
        >
          <div className="knowledge-permissions">
            {people.map((p) => (
              <label key={p.id}>
                <input
                  type="checkbox"
                  disabled={busy || p.can_edit}
                  checked={
                    p.can_edit || assigned.some((e) => e.user_id === p.id)
                  }
                  onChange={(e) =>
                    void run(async () => {
                      await api(
                        `/curriculum-lessons/${lesson.id}/editors`,
                        "PUT",
                        { userId: p.id, assigned: e.target.checked },
                      );
                    })
                  }
                />
                {p.name}
                {p.can_edit ? " · Có quyền biên soạn toàn môn" : ""}
              </label>
            ))}
            {!people.length && (
              <p>Chưa có giáo viên được phân công đúng môn/khối.</p>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
