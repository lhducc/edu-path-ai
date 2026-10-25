import { sourceVersionLabel } from "./sourcePresentation";
import { formatExtractedText } from "./extractedText";
import { LearningText } from "../assistant/LearningText";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  FileText,
  Plus,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type { Context } from "../../app/App";
import { api, apiUrl, isPrototype, type Row } from "../../shared/api/api";
import { Badge, Empty, Modal, Section } from "../../shared/ui/components";
import { FileInput } from "../../shared/ui/Feedback";
import "./KnowledgeWorkspace.css";
import { LessonSections } from "./LessonSections";

const labels: Record<string, string> = {
  DRAFT: "Bản nháp",
  UPLOADED: "Chờ xử lý",
  PROCESSING: "Đang xử lý",
  PROCESSING_FAILED: "Cần kiểm tra",
  READY_FOR_REVIEW: "Đang biên soạn",
  SUBMITTED: "Chờ duyệt",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Đã lưu trữ",
};
const editable = (s: string) =>
  ["DRAFT", "READY_FOR_REVIEW", "PROCESSING_FAILED"].includes(s);
export function KnowledgeWorkspace({ ctx }: { ctx: Context }) {
  const [data, setData] = useState<Row | null>(null),
    [error, setError] = useState("");
  const [lesson, setLesson] = useState<Row | null>(null),
    [shared, setShared] = useState(false),
    [source, setSource] = useState<Row | null>(null);
  const [upload, setUpload] = useState(false),
    [form, setForm] = useState<Row | null>(null),
    [permissions, setPermissions] = useState(false),
    [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const uploaded = useRef(new Set<string>());
  const [uploadProgress, setUploadProgress] = useState("");
  const scope = `${ctx.data.subject?.code}:${ctx.data.subject?.grade || 6}`;
  useEffect(() => {
    let current = true;
    setData(null);
    setLesson(null);
    setSource(null);
    setShared(false);
    api<Row>("/knowledge-workspace")
      .then((r) => {
        if (current) setData(r);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [scope]);
  async function reload() {
    setData(await api("/knowledge-workspace"));
    await ctx.reload();
  }
  async function run(action: () => Promise<void>) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      sending.current = false;
    }
  }
  async function open(id: string) {
    try {
      setSource(await api(`/knowledge/${id}`));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  if (!data)
    return (
      <>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : (
          <Empty title="Đang mở học liệu…" />
        )}
      </>
    );
  const r = data.rights;
  const sections = data.sections.filter((s: Row) => s.lesson_id === lesson?.id);
  const sources = data.sources.filter((s: Row) =>
    shared ? s.shared : s.lesson_id === lesson?.id,
  );
  const lessonState = (l: Row) => {
    const own = data.sources.filter((s: Row) => s.lesson_id === l.id);
    return own.some((s: Row) => s.status === "SUBMITTED")
      ? "Chờ duyệt"
      : own.some(
            (s: Row) =>
              editable(s.status) ||
              s.status === "UPLOADED" ||
              s.status === "PROCESSING",
          )
        ? "Đang biên soạn"
        : own.some((s: Row) => s.status === "PUBLISHED")
          ? "Đã xuất bản"
          : Number(l.content_count) > 0
            ? "Đã xuất bản"
            : "Chưa có nội dung";
  };
  return (
    <div
      className={`knowledge-workspace${source ? " knowledge-source-detail" : ""}`}
    >
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!lesson && !shared && !source && (
        <div className="knowledge-toolbar">
          {r.structure && (
            <>
              <label>
                Môn
                <select
                  aria-label="Môn trong không gian tri thức"
                  value={ctx.data.subject?.code || ""}
                  disabled={busy}
                  onChange={(e) =>
                    ctx.selectSubject?.(
                      e.target.value,
                      ctx.data.subject?.grade || 6,
                      "knowledge",
                    )
                  }
                >
                  {ctx.data.subjects?.map((s: Row) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Khối
                <select
                  aria-label="Khối trong không gian tri thức"
                  value={ctx.data.subject?.grade || 6}
                  disabled={busy}
                  onChange={(e) =>
                    ctx.selectSubject?.(
                      ctx.data.subject?.code,
                      Number(e.target.value),
                      "knowledge",
                    )
                  }
                >
                  {[6, 7, 8, 9].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <div className="knowledge-toolbar-actions">
            {r.structure && (
              <>
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() => setPermissions(true)}
                >
                  <ShieldCheck size={17} />
                  Phân quyền
                </button>
                {!lesson && !shared && !source && (
                  <button
                    className="button primary"
                    onClick={() =>
                      setForm({
                        kind: "chapter",
                        title: "",
                        position: data.chapters.length + 1,
                      })
                    }
                  >
                    <Plus size={17} />
                    Thêm chủ đề
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {source ? (
        <SourceDetail
          key={`${source.id}:${source.revision}`}
          source={source}
          rights={{
            ...r,
            edit: source.shared
              ? data.canEditShared
              : data.editableLessons?.includes(source.lesson_id),
          }}
          sections={data.sections}
          busy={busy}
          back={() => setSource(null)}
          run={run}
          refresh={() => open(source.id)}
          revise={() =>
            void run(async () => {
              const v = await api(
                `/knowledge/${source.id}/revision`,
                "POST",
                {},
              );
              await open(v.id);
            })
          }
        />
      ) : lesson || shared ? (
        <>
          <button
            className="text-button back"
            onClick={() => {
              setLesson(null);
              setShared(false);
            }}
          >
            <ArrowLeft size={17} />
            Học liệu & chương trình
          </button>
          <div className="knowledge-heading">
            <div>
              <p className="eyebrow">
                {shared ? "DÙNG CHUNG BỘ MÔN" : lesson?.chapter}
              </p>
              <h1>
                {shared ? "Thuật ngữ & tài liệu dùng chung" : lesson?.title}
              </h1>
            </div>
            <div className="knowledge-toolbar-actions">
              {r.structure && lesson && (
                <button
                  className="button secondary"
                  onClick={() =>
                    setForm({
                      kind: "lesson",
                      ...lesson,
                      sections: sections.map((s: Row) => ({ ...s })),
                      units: "",
                    })
                  }
                >
                  Sửa khung bài
                </button>
              )}
              {(shared
                ? data.canEditShared
                : data.editableLessons?.includes(lesson?.id)) && (
                <button
                  className="button primary"
                  onClick={() => {
                    uploaded.current.clear();
                    setUploadProgress("");
                    setUpload(true);
                  }}
                >
                  <Upload size={17} />
                  {shared ? "Thêm tài liệu" : "Tải các trang sách"}
                </button>
              )}
            </div>
          </div>
          {lesson && (
            <LessonSections
              lesson={lesson}
              sections={sections}
              sources={sources}
              links={data.sectionPages || []}
              people={data.people || []}
              editors={data.editors || []}
              canEdit={data.editableLessons?.includes(lesson.id)}
              canManage={r.manage}
              busy={busy}
              run={run}
              openSource={open}
            />
          )}
          {(!lesson || !sections.length) && (
            <>
              <Section title={shared ? "Nguồn dùng chung" : "Tài liệu của bài"}>
                <div className="knowledge-source-grid">
                  {sources.map((s: Row) => (
                    <button
                      className="knowledge-source-card"
                      key={s.id}
                      onClick={() => open(s.id)}
                    >
                      <div>
                        <FileText size={22} />
                        <Badge
                          tone={
                            s.status === "PUBLISHED"
                              ? "green"
                              : s.status === "SUBMITTED"
                                ? "amber"
                                : "blue"
                          }
                        >
                          {labels[s.status] || s.status}
                        </Badge>
                      </div>
                      <h3>{s.title}</h3>
                      {sourceVersionLabel(s.version_label) && (
                        <p>{sourceVersionLabel(s.version_label)}</p>
                      )}
                      <small>
                        Biên soạn: {s.author}
                        {s.editor && s.editor !== s.author
                          ? ` · Sửa gần nhất: ${s.editor}`
                          : ""}
                      </small>
                      {s.reviewer && <small>Duyệt: {s.reviewer}</small>}
                      <span className="knowledge-open">
                        Xem tài liệu <ChevronRight size={16} />
                      </span>
                    </button>
                  ))}
                </div>
                {!sources.length && (
                  <Empty title="Chưa có tài liệu được phép xem" />
                )}
              </Section>
            </>
          )}
        </>
      ) : (
        <>
          <h1 className="sr-only">Học liệu & chương trình</h1>
          {data.chapters.map((ch: Row, i: number) => (
            <Section
              key={ch.id}
              title={ch.title}
              eyebrow={`CHỦ ĐỀ ${String(i + 1).padStart(2, "0")}`}
              action={
                r.structure && (
                  <div className="knowledge-chapter-actions">
                    <button
                      className="text-button"
                      onClick={() => setForm({ kind: "chapter", ...ch })}
                    >
                      Sửa chủ đề
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        setForm({
                          kind: "lesson",
                          chapter_id: ch.id,
                          title: "",
                          position: data.lessons.length + 1,
                          sections: [],
                          units: "",
                        })
                      }
                    >
                      <Plus size={16} />
                      Thêm bài
                    </button>
                  </div>
                )
              }
            >
              <div className="map-lessons">
                {data.lessons
                  .filter(
                    (l: Row) =>
                      l.chapter_id === ch.id ||
                      (!l.chapter_id && l.chapter === ch.title),
                  )
                  .map((l: Row) => (
                    <button
                      className="knowledge-lesson-card"
                      key={l.id}
                      onClick={() => setLesson(l)}
                    >
                      <span className="knowledge-lesson-number">
                        {String(l.position).padStart(2, "0")}
                      </span>
                      <span>
                        <strong>{l.title}</strong>
                        <span>{lessonState(l)}</span>
                      </span>
                      <ChevronRight size={20} />
                    </button>
                  ))}
              </div>
            </Section>
          ))}
          {!data.chapters.length && (
            <Empty title="Khung chương trình đang được nhà trường chuẩn bị" />
          )}
          <section className="panel knowledge-common">
            <BookOpen size={24} />
            <div>
              <h2>Thuật ngữ & tài liệu dùng chung</h2>
              <p className="muted">
                Nguồn tham khảo chung cho các bài trong môn và khối đang chọn.
              </p>
            </div>
            <button
              className="button secondary"
              onClick={() => setShared(true)}
            >
              Mở tài liệu
            </button>
          </section>
          {!!data.sources.filter((s: Row) => !s.lesson_id && !s.shared)
            .length && (
            <Section title="Nguồn chưa gắn riêng một bài">
              {data.sources
                .filter((s: Row) => !s.lesson_id && !s.shared)
                .map((s: Row) => (
                  <button
                    className="button secondary"
                    key={s.id}
                    onClick={() => open(s.id)}
                  >
                    {s.title} · {labels[s.status]}
                  </button>
                ))}
            </Section>
          )}
        </>
      )}
      {upload && (
        <UploadSource
          ctx={ctx}
          lesson={lesson}
          shared={shared}
          sections={sections}
          busy={busy}
          close={() => setUpload(false)}
          progress={uploadProgress}
          error={error}
          submit={(fd) =>
            run(async () => {
              const files = fd
                .getAll("file")
                .filter((x): x is File => x instanceof File && x.size > 0);
              if (!files.length || files.length > 20)
                throw new Error("Chọn từ 1 đến 20 PDF cho mỗi lần tải.");
              try {
                for (let i = 0; i < files.length; i++) {
                  const file = files[i],
                    key = `${file.name}:${file.size}:${file.lastModified}`;
                  if (uploaded.current.has(key)) continue;
                  setUploadProgress(
                    `Đang tải ${i + 1}/${files.length}: ${file.name}`,
                  );
                  const one = new FormData();
                  fd.forEach((value, name) => {
                    if (name !== "file") one.set(name, value);
                  });
                  one.set("file", file);
                  one.set("sectionId", "");
                  if (files.length > 1)
                    one.set(
                      "title",
                      `${fd.get("title")} · ${file.name.replace(/\.pdf$/i, "")}`.slice(
                        0,
                        200,
                      ),
                    );
                  await api("/knowledge", "POST", one);
                  uploaded.current.add(key);
                }
                setUpload(false);
                setUploadProgress("");
              } catch (e) {
                await reload();
                throw new Error(
                  `${(e as Error).message} Đã giữ ${uploaded.current.size} tệp tải thành công; bấm tải lại để tiếp tục các tệp còn lại.`,
                );
              }
            })
          }
        />
      )}
      {form && (
        <FrameworkForm
          key={`${form.kind}:${form.id || "new"}`}
          form={form}
          chapters={data.chapters}
          busy={busy}
          close={() => setForm(null)}
          save={(v) =>
            run(async () => {
              const kind =
                form.kind === "chapter"
                  ? "curriculum-chapters"
                  : "curriculum-lessons";
              await api(
                `/${kind}${form.id ? `/${form.id}` : ""}`,
                form.id ? "PUT" : "POST",
                v,
              );
              setForm(null);
              if (lesson) setLesson({ ...lesson, ...v });
            })
          }
        />
      )}
      {permissions && (
        <Modal
          title="Phân quyền học liệu"
          busy={busy}
          close={() => setPermissions(false)}
        >
          <div className="knowledge-permissions">
            {data.people.map((p: Row) => (
              <fieldset key={p.id} disabled={busy}>
                <legend>{p.name}</legend>
                <label>
                  <input
                    type="checkbox"
                    checked={p.can_edit}
                    disabled={p.inherited_edit}
                    onChange={(e) =>
                      void run(async () => {
                        await api("/knowledge-permissions", "PUT", {
                          userId: p.id,
                          edit: e.target.checked,
                          review: p.can_review,
                        });
                      })
                    }
                  />
                  Biên soạn
                  {p.inherited_edit ? " (theo phân công phụ trách môn)" : ""}
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={p.can_review}
                    disabled={p.inherited_edit}
                    onChange={(e) =>
                      void run(async () => {
                        await api("/knowledge-permissions", "PUT", {
                          userId: p.id,
                          edit: p.can_edit,
                          review: e.target.checked,
                        });
                      })
                    }
                  />
                  Duyệt và xuất bản
                  {p.inherited_edit ? " (theo phân công tổ trưởng)" : ""}
                </label>
              </fieldset>
            ))}
            {!data.people.length && (
              <Empty title="Chưa có giáo viên được phân công trong môn/khối này" />
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

function FrameworkForm({
  form,
  chapters,
  busy,
  close,
  save,
}: {
  form: Row;
  chapters: Row[];
  busy: boolean;
  close: () => void;
  save: (v: Row) => void;
}) {
  const [value, setValue] = useState(form);
  const isLesson = form.kind === "lesson";
  return (
    <Modal
      title={isLesson ? "Khung bài học" : "Chủ đề chương trình"}
      busy={busy}
      close={close}
    >
      <form
        className="knowledge-form"
        onSubmit={(e) => {
          e.preventDefault();
          save(
            isLesson
              ? {
                  title: value.title,
                  position: Number(value.position),
                  chapterId: value.chapter_id,
                  units: value.units
                    .split("\n")
                    .map((s: string) => s.trim())
                    .filter(Boolean),
                  sections: value.sections.map((s: Row, i: number) => ({
                    id: s.id || "",
                    title: s.title,
                    position: i + 1,
                  })),
                }
              : { title: value.title, position: Number(value.position) },
          );
        }}
      >
        {isLesson && (
          <label>
            Chủ đề
            <select
              value={value.chapter_id}
              onChange={(e) =>
                setValue({ ...value, chapter_id: e.target.value })
              }
            >
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Tên{isLesson ? " bài" : " chủ đề"}
          <input
            required
            maxLength={200}
            value={value.title}
            onChange={(e) => setValue({ ...value, title: e.target.value })}
          />
        </label>
        <label>
          Thứ tự
          <input
            type="number"
            required
            min={1}
            max={isLesson ? 1000 : 100}
            value={value.position}
            onChange={(e) => setValue({ ...value, position: e.target.value })}
          />
        </label>
        {isLesson && (
          <>
            {!form.id && (
              <label>
                Đơn vị kiến thức (mỗi dòng một nội dung)
                <textarea
                  required
                  maxLength={4000}
                  value={value.units}
                  onChange={(e) =>
                    setValue({ ...value, units: e.target.value })
                  }
                />
              </label>
            )}
            {value.sections.map((s: Row, i: number) => (
              <label key={s.id || i}>
                Phần {i + 1}
                <input
                  required
                  maxLength={200}
                  value={s.title}
                  onChange={(e) =>
                    setValue({
                      ...value,
                      sections: value.sections.map((p: Row, j: number) =>
                        j === i ? { ...p, title: e.target.value } : p,
                      ),
                    })
                  }
                />
              </label>
            ))}
            <button
              type="button"
              className="button secondary"
              disabled={busy || value.sections.length >= 50}
              onClick={() =>
                setValue({
                  ...value,
                  sections: [...value.sections, { title: "" }],
                })
              }
            >
              <Plus size={16} />
              Thêm phần học
            </button>
          </>
        )}
        <button className="button primary" disabled={busy}>
          {busy ? "Đang lưu…" : "Lưu khung chương trình"}
        </button>
      </form>
    </Modal>
  );
}

function UploadSource({
  ctx,
  lesson,
  shared,
  sections,
  busy,
  close,
  submit,
  progress,
  error,
}: {
  ctx: Context;
  lesson: Row | null;
  shared: boolean;
  sections: Row[];
  busy: boolean;
  close: () => void;
  submit: (fd: FormData) => void;
  progress: string;
  error: string;
}) {
  return (
    <Modal title="Thêm tài liệu vào học liệu" busy={busy} close={close}>
      <form
        className="knowledge-form"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          fd.set("lessonId", shared ? "" : lesson?.id || "");
          fd.set("shared", String(shared));
          submit(fd);
        }}
      >
        <label>
          Tên tài liệu
          <input name="title" required maxLength={200} />
        </label>
        <label>
          Bộ sách / tên nguồn
          <input
            name="series"
            required
            maxLength={200}
            defaultValue={
              ctx.data.subject?.code === "TIN6"
                ? "Kết nối tri thức với cuộc sống"
                : ""
            }
          />
        </label>
        <label>
          Nhà xuất bản / đơn vị biên soạn
          <input name="publisher" required maxLength={200} />
        </label>
        <label>
          Phiên bản
          <input
            name="version"
            required
            maxLength={80}
            placeholder="Ví dụ: Bản 1"
          />
        </label>
        {shared && !!sections.length && (
          <label>
            Phần học
            <select name="sectionId">
              <option value="">Toàn bài</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Chọn một hoặc nhiều PDF (tối đa 32 MB mỗi tệp)
          <FileInput
            name="file"
            required
            multiple
            accept="application/pdf,.pdf"
            disabled={busy}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {progress && <p role="status">{progress}</p>}
        <p className="muted">
          Tệp được giữ ở bản nháp để đối chiếu, chưa xuất bản cho học sinh.
        </p>
        <button className="button primary" disabled={busy}>
          {busy ? "Đang tải…" : "Tải tài liệu"}
        </button>
      </form>
    </Modal>
  );
}

function SourceDetail({
  source,
  rights,
  sections,
  busy,
  back,
  run,
  refresh,
  revise,
}: {
  source: Row;
  rights: Row;
  sections: Row[];
  busy: boolean;
  back: () => void;
  run: (f: () => Promise<void>) => Promise<void>;
  refresh: () => Promise<void>;
  revise: () => void;
}) {
  const [editing, setEditing] = useState(false),
    [metadataOpen, setMetadataOpen] = useState(false),
    [note, setNote] = useState(""),
    [confirm, setConfirm] = useState("");
  const [metadata, setMetadata] = useState({
    title: source.title || "",
    publisher: source.publisher || "",
    series: source.book_series || "",
    version: source.version_label || "",
  });
  const [pages, setPages] = useState<Row[]>(
    source.chunks?.length
      ? source.chunks.map((c: Row) => ({
          page: c.page,
          printedPage: c.printed_page || 0,
          sectionId: c.section_id || "",
          content: c.content,
        }))
      : [{ page: 1, printedPage: 0, sectionId: "", content: "" }],
  );
  const action = (name: string) =>
    run(async () => {
      await api(`/knowledge/${source.id}/${name}`, "POST", { note });
      setConfirm("");
      await refresh();
    });
  const filename = source.filename || "";
  const titleSuffix = filename ? ` · ${filename.replace(/\.pdf$/i, "")}` : "";
  const displayTitle =
    titleSuffix && source.title.endsWith(titleSuffix)
      ? source.title.slice(0, -titleSuffix.length)
      : source.title;
  return (
    <>
      <header className="panel knowledge-source-header">
        <div className="knowledge-source-nav">
          <button className="text-button back" disabled={busy} onClick={back}>
            <ArrowLeft size={17} />
            Quay lại tài liệu
          </button>
          <Badge tone={source.status === "PUBLISHED" ? "green" : "blue"}>
            {labels[source.status]}
          </Badge>
        </div>
        <div className="knowledge-heading">
          <div className="knowledge-source-identity">
            <span className="knowledge-source-icon">
              <FileText size={28} />
            </span>
            <div>
              <h1 title={source.title}>{displayTitle}</h1>
              <p className="muted">
                {[source.book_series, sourceVersionLabel(source.version_label)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {filename && (
                <p className="knowledge-source-filename">{filename}</p>
              )}
            </div>
          </div>
          {isPrototype() ? (
            <span className="muted">Nguồn minh họa · chưa có PDF gốc</span>
          ) : (
            <a
              className="button secondary"
              href={apiUrl(`/knowledge/${source.id}/original`)}
              target="_blank"
              rel="noreferrer"
            >
              Mở PDF gốc
            </a>
          )}
        </div>
        {(source.author || source.editor || source.reviewer) && (
          <div className="knowledge-attribution">
            {source.author && (
              <span>
                {source.editor === source.author
                  ? "Biên soạn & cập nhật: "
                  : "Biên soạn: "}
                <strong>{source.author}</strong>
              </span>
            )}
            {source.editor && source.editor !== source.author && (
              <span>
                Sửa gần nhất: <strong>{source.editor}</strong>
              </span>
            )}
            {source.reviewer && (
              <span>
                Duyệt: <strong>{source.reviewer}</strong>
              </span>
            )}
          </div>
        )}
        {source.review_note && source.status !== "PUBLISHED" && (
          <p className="knowledge-review-note">
            Yêu cầu chỉnh sửa: {source.review_note}
          </p>
        )}
        {source.error && (
          <p role="alert" className="form-error">
            {source.error}
          </p>
        )}
        <div className="knowledge-toolbar-actions knowledge-source-actions">
          {rights.edit && editable(source.status) && (
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setMetadataOpen(true)}
            >
              Sửa thông tin tài liệu
            </button>
          )}
          {rights.edit &&
            ["DRAFT", "PROCESSING_FAILED"].includes(source.status) && (
              <button
                className="button secondary"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await api(
                      `/knowledge/${source.id}/extract-text`,
                      "POST",
                      {},
                    );
                    await refresh();
                  })
                }
              >
                Trích chữ từ PDF
              </button>
            )}
          {rights.edit && editable(source.status) && (
            <button
              className={
                source.status === "READY_FOR_REVIEW"
                  ? "button secondary"
                  : "button primary"
              }
              disabled={busy}
              onClick={() => setEditing(!editing)}
            >
              {editing ? "Ẩn phần biên soạn" : "Biên soạn nội dung đối chiếu"}
            </button>
          )}
          {rights.edit && source.status === "READY_FOR_REVIEW" && (
            <button
              className="button primary"
              disabled={busy}
              onClick={() => void action("submit")}
            >
              Gửi duyệt
            </button>
          )}
          {rights.edit &&
            source.status === "PUBLISHED" &&
            source.document_id && (
              <button
                className="button secondary"
                disabled={busy}
                onClick={revise}
              >
                Tạo bản nháp phiên bản mới
              </button>
            )}
          {rights.review && source.status === "SUBMITTED" && (
            <>
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => setConfirm("reject")}
              >
                Trả về chỉnh sửa
              </button>
              <button
                className="button primary"
                disabled={busy}
                onClick={() => setConfirm("publish")}
              >
                <ShieldCheck size={17} />
                Duyệt và xuất bản
              </button>
            </>
          )}
          {rights.review && source.status === "PUBLISHED" && (
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setConfirm("archive")}
            >
              Lưu trữ phiên bản
            </button>
          )}
        </div>
      </header>
      {editing && (
        <form
          className="panel knowledge-form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await api(`/knowledge/${source.id}/pages`, "PUT", {
                revision: source.revision,
                pages: pages.map((p) => ({
                  ...p,
                  page: Number(p.page),
                  printedPage: Number(p.printedPage),
                })),
              });
              setEditing(false);
              await refresh();
            });
          }}
        >
          <h2>Nội dung đã đối chiếu với PDF</h2>
          {pages.map((p, i) => (
            <fieldset key={i} disabled={busy}>
              <legend>Đoạn {i + 1}</legend>
              <div className="knowledge-page-fields">
                <label>
                  Trang PDF
                  <input
                    type="number"
                    required
                    min={1}
                    max={10000}
                    value={p.page}
                    onChange={(e) =>
                      setPages(
                        pages.map((x, j) =>
                          i === j ? { ...x, page: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Trang in (0 nếu chưa xác định)
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={p.printedPage}
                    onChange={(e) =>
                      setPages(
                        pages.map((x, j) =>
                          i === j ? { ...x, printedPage: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </label>
              </div>
              {!source.shared && (
                <label>
                  Phần học
                  <select
                    value={p.sectionId}
                    disabled={!!source.section_id}
                    onChange={(e) =>
                      setPages(
                        pages.map((x, j) =>
                          i === j ? { ...x, sectionId: e.target.value } : x,
                        ),
                      )
                    }
                  >
                    <option value="">Nội dung chung của bài</option>
                    {sections
                      .filter((s: Row) => s.lesson_id === source.lesson_id)
                      .map((s: Row) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label>
                Nội dung, bảng và mô tả hình đã kiểm tra
                <button
                  type="button"
                  className="text-button"
                  onClick={() =>
                    setPages(
                      pages.map((x, j) =>
                        i === j
                          ? { ...x, content: formatExtractedText(x.content) }
                          : x,
                      ),
                    )
                  }
                >
                  Dàn lại đoạn văn
                </button>
                <textarea
                  required
                  maxLength={12000}
                  rows={8}
                  value={p.content}
                  onChange={(e) =>
                    setPages(
                      pages.map((x, j) =>
                        i === j ? { ...x, content: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
            </fieldset>
          ))}
          <div className="knowledge-toolbar-actions">
            <button
              type="button"
              className="button secondary"
              disabled={busy || pages.length >= 30}
              onClick={() =>
                setPages([
                  ...pages,
                  {
                    page: Number(pages.at(-1)!.page) + 1,
                    printedPage: 0,
                    sectionId: source.section_id || "",
                    content: "",
                  },
                ])
              }
            >
              Thêm đoạn/trang
            </button>
            <button className="button primary" disabled={busy}>
              Lưu bản biên soạn
            </button>
          </div>
        </form>
      )}
      {!editing && (
        <section className="panel knowledge-reading">
          <div className="knowledge-reading-heading">
            <h2>
              <BookOpen size={21} />
              Nội dung đối chiếu
            </h2>
            {!!source.chunks?.length && (
              <Badge tone="blue">{source.chunks.length} đoạn</Badge>
            )}
          </div>
          {source.chunks?.length ? (
            source.chunks.map((c: Row) => (
              <article className="knowledge-excerpt" key={c.id}>
                <Badge tone="blue">
                  Trang PDF {c.page}
                  {c.printed_page ? ` · Trang in ${c.printed_page}` : ""}
                </Badge>
                {c.section_id && (
                  <h3>
                    {sections.find((s: Row) => s.id === c.section_id)?.title}
                  </h3>
                )}
                <LearningText
                  text={formatExtractedText(c.content)}
                  preserveSpacing
                />
              </article>
            ))
          ) : (
            <div className="knowledge-source-empty">
              <span className="knowledge-source-empty-icon">
                <BookOpen size={30} />
              </span>
              <div>
                <h3>Chưa có nội dung đã đối chiếu</h3>
                <p>
                  Mở PDF gốc để kiểm tra, sau đó biên soạn nội dung trước khi
                  gửi duyệt.
                </p>
              </div>
            </div>
          )}
        </section>
      )}
      <details className="panel knowledge-source-history">
        <summary>Lịch sử biên soạn và duyệt</summary>
        <ol className="knowledge-history">
          {source.history?.map((h: Row, i: number) => (
            <li key={i}>
              <strong>{h.actor || "Hệ thống"}</strong>
              <span>
                {(
                  {
                    KNOWLEDGE_UPLOADED: "Tải tài liệu",
                    KNOWLEDGE_CONTENT_EDITED: "Sửa nội dung",
                    KNOWLEDGE_SUBMIT: "Gửi duyệt",
                    KNOWLEDGE_REJECT: "Trả về chỉnh sửa",
                    KNOWLEDGE_PUBLISH: "Xuất bản",
                    KNOWLEDGE_ARCHIVE: "Lưu trữ",
                    KNOWLEDGE_REVISION_CREATED: "Tạo phiên bản mới",
                  } as Record<string, string>
                )[h.action] || "Cập nhật học liệu"}
              </span>
              <time>{new Date(h.created_at).toLocaleString("vi-VN")}</time>
            </li>
          ))}
        </ol>
      </details>
      {metadataOpen && (
        <Modal
          title="Thông tin tài liệu"
          busy={busy}
          close={() => setMetadataOpen(false)}
        >
          <form
            className="knowledge-form"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await api(`/knowledge/${source.id}`, "PUT", {
                  ...metadata,
                  revision: source.revision,
                });
                setMetadataOpen(false);
                await refresh();
              });
            }}
          >
            {(
              [
                ["title", "Tên tài liệu"],
                ["publisher", "Nhà xuất bản"],
                ["series", "Bộ sách"],
                ["version", "Phiên bản"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  required
                  disabled={busy}
                  maxLength={key === "version" ? 80 : 200}
                  value={metadata[key]}
                  onChange={(e) =>
                    setMetadata({ ...metadata, [key]: e.target.value })
                  }
                />
              </label>
            ))}
            <div className="knowledge-toolbar-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setMetadataOpen(false)}
              >
                Quay lại
              </button>
              <button className="button primary" disabled={busy}>
                Lưu thông tin
              </button>
            </div>
          </form>
        </Modal>
      )}
      {confirm && (
        <Modal
          title={
            confirm === "publish"
              ? "Xuất bản tài liệu?"
              : confirm === "reject"
                ? "Trả về chỉnh sửa"
                : "Lưu trữ tài liệu?"
          }
          busy={busy}
          close={() => setConfirm("")}
        >
          <form
            className="knowledge-form"
            onSubmit={(e) => {
              e.preventDefault();
              void action(confirm);
            }}
          >
            <p>
              {confirm === "publish"
                ? "Phiên bản này sẽ được dùng cho học sinh và các tính năng AI. Các tài liệu khác vẫn được giữ."
                : confirm === "archive"
                  ? "Phiên bản này sẽ ngừng được dùng trong tìm kiếm học liệu và AI."
                  : "Người biên soạn sẽ thấy yêu cầu để sửa và gửi duyệt lại."}
            </p>
            <label>
              Ghi chú{confirm === "reject" ? " cần chỉnh sửa" : ""}
              <textarea
                required={confirm === "reject"}
                maxLength={2000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <div className="knowledge-toolbar-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setConfirm("")}
              >
                Quay lại
              </button>
              <button className="button primary" disabled={busy}>
                Xác nhận
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
