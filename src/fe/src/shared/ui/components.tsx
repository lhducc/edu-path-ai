import { sortTableRows, type TableSort } from "../table/tableSort";
import {
  BookOpen,
  Check,
  Lock,
  ChevronRight,
  X,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useId,
  type ReactNode,
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type TableHTMLAttributes,
  Fragment,
} from "react";

export const FeedbackContext = createContext("");
export const ClearFeedbackContext = createContext<() => void>(() => {});

// Keep native table semantics; mobile labels follow the same column headings.
export function ResponsiveTable({
  children,
  className = "",
  sortable = true,
  sortState,
  onSort,
  ...props
}: TableHTMLAttributes<HTMLTableElement> & {
  sortable?: boolean;
  sortState?: TableSort;
  onSort?: (column: number) => void;
}) {
  const [localSort, setLocalSort] = useState<TableSort>(null);
  const sort = sortState === undefined ? localSort : sortState;
  const selectSort = (column: number) => {
    if (onSort) onSort(column);
    else
      setLocalSort((old) => ({
        column,
        direction:
          old?.column === column && old.direction === "ascending"
            ? "descending"
            : "ascending",
      }));
  };
  const flatten = (node: ReactNode): ReactNode[] =>
    Children.toArray(node).flatMap((part) =>
      isValidElement<{ children: ReactNode }>(part) && part.type === Fragment
        ? flatten(part.props.children)
        : [part],
    );
  const parts = flatten(children);
  const head = parts.find(
    (part) => isValidElement(part) && part.type === "thead",
  ) as ReactElement<{ children: ReactNode }> | undefined;
  const headingRow =
    head &&
    (Children.toArray(head.props.children).find(isValidElement) as
      ReactElement<{ children: ReactNode }> | undefined);
  const text = (node: ReactNode): string =>
    Children.toArray(node)
      .map((part): string =>
        isValidElement<{
          children?: ReactNode;
          value?: string | number;
          defaultValue?: string | number;
        }>(part)
          ? part.props.value !== undefined ||
            part.props.defaultValue !== undefined
            ? String(part.props.value ?? part.props.defaultValue)
            : text(part.props.children)
          : String(part),
      )
      .join("");
  const labels = headingRow ? flatten(headingRow.props.children).map(text) : [];
  const sortColumns = headingRow
    ? flatten(headingRow.props.children).flatMap((cell, index) =>
        isValidElement<{ children: ReactNode; colSpan?: number }>(cell) &&
        cell.type === "th" &&
        !cell.props.colSpan &&
        typeof cell.props.children === "string" &&
        labels[index]?.trim() &&
        !/^(Thao tác|Chọn|STT|#|Số thứ tự|Dòng)$/.test(labels[index].trim())
          ? [{ index, label: labels[index] }]
          : [],
      )
    : [];
  return (
    <>
      {sortable && sortColumns.length > 0 && (
        <div className="mobile-table-sort">
          <label>
            Sắp xếp
            <select
              aria-label="Sắp xếp bảng theo cột"
              value={sort?.column ?? ""}
              onChange={(e) => selectSort(Number(e.target.value))}
            >
              <option value="" disabled>
                Chọn cột
              </option>
              {sortColumns.map((c) => (
                <option key={c.index} value={c.index}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="icon-button"
            disabled={!sort}
            aria-label={
              sort?.direction === "ascending"
                ? "Đổi sang giảm dần"
                : "Đổi sang tăng dần"
            }
            onClick={() => sort && selectSort(sort.column)}
          >
            {sort?.direction === "descending" ? (
              <ArrowDown size={18} />
            ) : (
              <ArrowUp size={18} />
            )}
          </button>
        </div>
      )}
      <table {...props} className={`responsive-table ${className}`}>
        {parts.map((part) => {
          if (
            sortable &&
            isValidElement<{ children: ReactNode }>(part) &&
            part.type === "thead" &&
            headingRow
          )
            return cloneElement(
              part,
              {},
              cloneElement(
                headingRow,
                {},
                flatten(headingRow.props.children).map((cell, index) => {
                  if (
                    !isValidElement<{ children: ReactNode; colSpan?: number }>(
                      cell,
                    ) ||
                    cell.type !== "th" ||
                    cell.props.colSpan ||
                    !labels[index]?.trim() ||
                    /^(Thao tác|Chọn|STT|#|Số thứ tự|Dòng)$/.test(
                      labels[index].trim(),
                    ) ||
                    typeof cell.props.children !== "string"
                  )
                    return cell;
                  const active = sort?.column === index;
                  return cloneElement(
                    cell,
                    {
                      key: index,
                      "aria-sort": active ? sort.direction : "none",
                    } as any,
                    <button
                      type="button"
                      className="table-sort-button"
                      onClick={() => selectSort(index)}
                      aria-label={`Sắp xếp theo ${labels[index]}`}
                    >
                      {cell.props.children}
                      {active ? (
                        sort.direction === "ascending" ? (
                          <ArrowUp size={14} />
                        ) : (
                          <ArrowDown size={14} />
                        )
                      ) : (
                        <ArrowUpDown size={14} />
                      )}
                    </button>,
                  );
                }),
              ),
            );
          if (
            !isValidElement<{ children: ReactNode }>(part) ||
            part.type !== "tbody"
          )
            return part;
          return cloneElement(
            part,
            {},
            sortTableRows(
              flatten(part.props.children),
              sortable && !onSort && sortState === undefined ? localSort : null,
              (row) =>
                isValidElement<{ children: ReactNode }>(row)
                  ? flatten(row.props.children).map(text)
                  : [],
            ).map((row) => {
              if (
                !isValidElement<{ children: ReactNode }>(row) ||
                row.type !== "tr"
              )
                return row;
              return cloneElement(
                row,
                {},
                flatten(row.props.children).map((cell, index) => {
                  if (
                    !isValidElement<{
                      colSpan?: number;
                      "data-label"?: string;
                    }>(cell) ||
                    cell.type !== "td" ||
                    cell.props.colSpan
                  )
                    return cell;
                  return cloneElement(cell, {
                    key: index,
                    "data-label": labels[index] || "",
                  });
                }),
              );
            }),
          );
        })}
      </table>
    </>
  );
}

export function WorkEditor({
  title,
  close,
  children,
  busy = false,
  closeLabel = "Đóng trình soạn",
  heading,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  busy?: boolean;
  closeLabel?: string;
  heading?: ReactNode;
}) {
  const feedback = useContext(FeedbackContext);
  const clearFeedback = useContext(ClearFeedbackContext);
  useEffect(() => {
    clearFeedback();
  }, []);
  return (
    <section className="work-editor" aria-label={title}>
      {heading || (
        <div className="editor-heading">
          <div>
            <h2>{title}</h2>
          </div>
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={close}
          >
            {closeLabel}
          </button>
        </div>
      )}
      {feedback && (
        <p className="modal-feedback" role="status">
          {feedback}
        </p>
      )}
      {children}
    </section>
  );
}

export function Modal({
  title,
  close,
  children,
  footer,
  busy = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  footer?: ReactNode;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const feedback = useContext(FeedbackContext);
  const clearFeedback = useContext(ClearFeedbackContext);
  useEffect(() => {
    clearFeedback();
  }, []);
  useEffect(() => {
    const dialog = ref.current;
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="school-dialog"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="dialog-heading">
        <h2>{title}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Đóng"
          disabled={busy}
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>
      <div className="dialog-body">
        {feedback && (
          <p className="modal-feedback" role="status">
            {feedback}
          </p>
        )}
        {children}
      </div>
      {footer && <div className="dialog-footer">{footer}</div>}
    </dialog>
  );
}

export function FormLauncher({
  title,
  children,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  busy?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="button primary"
        onClick={() => setOpen(true)}
      >
        <Plus size={16} />
        {title}
      </button>
      {open && (
        <Modal title={title} close={() => setOpen(false)} busy={busy}>
          {children}
        </Modal>
      )}
    </>
  );
}
export function Logo() {
  return (
    <span className="logo">
      <span className="logo-mark">
        <BookOpen size={25} />
        <i />
      </span>
      <span>
        EduPath<span className="brand-ai"> AI</span>
        <small>HÀNH TRÌNH HỌC TẬP THÔNG MINH</small>
      </span>
    </span>
  );
}
export function Section({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="section">
      <div className="section-heading">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function SearchSelect({
  label,
  name,
  options,
  required = true,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  required?: boolean;
}) {
  const id = useId();
  const [search, setSearch] = useState("");
  const [value, setValue] = useState("");
  const normalized = search.trim().toLocaleLowerCase("vi");
  const visible = options.filter(
    (o) =>
      o.value === value || o.label.toLocaleLowerCase("vi").includes(normalized),
  );
  return (
    <div className="searchable-select">
      <label htmlFor={`${id}-search`}>
        Tìm {label.toLocaleLowerCase("vi")}
        <input
          id={`${id}-search`}
          type="search"
          placeholder="Nhập tên hoặc mã…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <label htmlFor={id}>
        {label}
        <select
          id={id}
          name={name}
          required={required}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        >
          <option value="">Chọn {label.toLocaleLowerCase("vi")}</option>
          {visible.map((o) => (
            <option value={o.value} key={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {!visible.length && <small>Không tìm thấy kết quả.</small>}
    </div>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <BookOpen size={30} />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Badge({
  children,
  tone = "green",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function LessonCard({
  lesson,
  index,
  onClick,
}: {
  lesson: any;
  index: number;
  onClick: () => void;
}) {
  return (
    <button className="lesson-card" onClick={onClick}>
      <span className={`lesson-number ${lesson.completed ? "done" : ""}`}>
        {lesson.completed ? (
          <Check size={19} />
        ) : (
          String(index + 1).padStart(2, "0")
        )}
      </span>
      <span className="lesson-copy">
        <small>{lesson.chapter}</small>
        <strong>{lesson.title}</strong>
        <span>
          {lesson.completed
            ? "Đã hoàn thành"
            : lesson.content_count
              ? "Sẵn sàng khám phá"
              : "Đang chuẩn bị nội dung"}
        </span>
      </span>
      {lesson.content_count ? <ChevronRight size={19} /> : <Lock size={17} />}
    </button>
  );
}
