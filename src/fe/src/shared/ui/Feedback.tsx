import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Info, X } from "lucide-react";

export type FeedbackKind = "success" | "info" | "error" | "warning";
export type ToastMessage = {
  id: number;
  message: string;
  kind: "success" | "info";
};

export function Toast({
  value,
  close,
}: {
  value: ToastMessage;
  close: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dismiss = useRef(close);
  dismiss.current = close;
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    ref.current?.showPopover?.();
  }, []);
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => dismiss.current(), 4000);
    return () => window.clearTimeout(timer);
  }, [value.id, paused]);
  const Icon = value.kind === "success" ? CheckCircle2 : Info;
  return createPortal(
    <div
      ref={ref}
      popover="manual"
      className={`feedback-toast ${value.kind}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <Icon size={22} aria-hidden="true" />
      <div role="status" aria-live="polite" aria-atomic="true">
        <strong>{value.kind === "success" ? "Thành công" : "Thông tin"}</strong>
        <p>{value.message}</p>
      </div>
      <button type="button" aria-label="Đóng thông báo" onClick={close}>
        <X size={18} />
      </button>
    </div>,
    document.body,
  );
}

export function fieldError(
  field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
): string {
  const v = field.validity;
  if (v.valid) return "";
  if (v.valueMissing) {
    const type =
      field.tagName === "INPUT" ? (field as HTMLInputElement).type : "";
    if (type === "checkbox") return "Vui lòng xác nhận mục này.";
    if (type === "file") return "Vui lòng chọn tệp.";
    if (field.tagName === "SELECT")
      return "Vui lòng chọn một mục trong danh sách.";
    return "Vui lòng điền thông tin này.";
  }
  if (v.typeMismatch)
    return field.tagName === "INPUT" &&
      (field as HTMLInputElement).type === "email"
      ? "Vui lòng nhập địa chỉ email hợp lệ."
      : "Thông tin chưa đúng định dạng.";
  if (v.rangeUnderflow)
    return `Giá trị tối thiểu là ${field.getAttribute("min")}.`;
  if (v.rangeOverflow) return `Giá trị tối đa là ${field.getAttribute("max")}.`;
  if (v.tooLong)
    return `Vui lòng nhập tối đa ${field.getAttribute("maxlength")} ký tự.`;
  if (v.tooShort)
    return `Vui lòng nhập ít nhất ${field.getAttribute("minlength")} ký tự.`;
  if (v.patternMismatch)
    return field.title || "Thông tin chưa đúng định dạng yêu cầu.";
  if (v.badInput || v.stepMismatch) return "Vui lòng nhập giá trị hợp lệ.";
  return field.validationMessage || "Vui lòng kiểm tra lại thông tin.";
}

// Preserve native constraints and submit blocking; replace only the browser tooltip.
export function FormValidation() {
  useEffect(() => {
    let sequence = 0;
    let first: HTMLElement | null = null;
    let focusFrame = 0;
    const errors = new Map<
      HTMLElement,
      { node: HTMLElement; described: string | null; invalid: string | null }
    >();
    const clear = (field: HTMLElement) => {
      const error = errors.get(field);
      if (!error) return;
      error.node.remove();
      if (error.described === null) field.removeAttribute("aria-describedby");
      else field.setAttribute("aria-describedby", error.described);
      if (error.invalid === null) field.removeAttribute("aria-invalid");
      else field.setAttribute("aria-invalid", error.invalid);
      errors.delete(field);
    };
    const invalid = (event: Event) => {
      const field = event.target;
      if (!(
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement ||
        field instanceof HTMLSelectElement
      ))
        return;
      event.preventDefault();
      if (!first) {
        first = field;
        focusFrame = requestAnimationFrame(() => {
          first?.focus();
          first = null;
        });
      }
      let error = errors.get(field);
      if (!error) {
        const node = document.createElement("span");
        node.id = `field-feedback-${++sequence}`;
        node.className = "field-feedback";
        node.setAttribute("role", "alert");
        const parent = field.closest("label") || field.parentElement;
        if (!parent) return;
        error = {
          node,
          described: field.getAttribute("aria-describedby"),
          invalid: field.getAttribute("aria-invalid"),
        };
        parent.append(node);
        field.setAttribute(
          "aria-describedby",
          [error.described, node.id].filter(Boolean).join(" "),
        );
        errors.set(field, error);
      }
      field.setAttribute("aria-invalid", "true");
      error.node.textContent = fieldError(field);
    };
    const edit = (event: Event) => {
      const field = event.target;
      if (
        !(
          field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement ||
          field instanceof HTMLSelectElement
        ) ||
        !errors.has(field)
      )
        return;
      if (field.validity.valid) clear(field);
      else errors.get(field)!.node.textContent = fieldError(field);
    };
    const reset = (event: Event) => {
      for (const field of errors.keys())
        if ((field as HTMLInputElement).form === event.target) clear(field);
    };
    const cleanup = new MutationObserver(() => {
      for (const field of errors.keys()) if (!field.isConnected) clear(field);
    });
    cleanup.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("invalid", invalid, true);
    document.addEventListener("input", edit, true);
    document.addEventListener("change", edit, true);
    document.addEventListener("reset", reset, true);
    return () => {
      cancelAnimationFrame(focusFrame);
      cleanup.disconnect();
      document.removeEventListener("invalid", invalid, true);
      document.removeEventListener("input", edit, true);
      document.removeEventListener("change", edit, true);
      document.removeEventListener("reset", reset, true);
      for (const field of errors.keys()) clear(field);
    };
  }, []);
  return null;
}

export function FileInput({
  onChange,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const ref = useRef<HTMLInputElement>(null);
  const [names, setNames] = useState("");
  useEffect(() => {
    const form = ref.current?.form;
    const reset = () => setNames("");
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);
  return (
    <div className={`file-picker ${props.disabled ? "disabled" : ""}`}>
      <input
        {...props}
        type="file"
        ref={ref}
        onChange={(e) => {
          setNames(
            Array.from(e.currentTarget.files || [])
              .map((file) => file.name)
              .join(", "),
          );
          onChange?.(e);
        }}
      />
      <span className="file-picker-button" aria-hidden="true">
        Chọn tệp
      </span>
      <span className="file-picker-name" aria-hidden="true">
        {names || "Chưa chọn tệp"}
      </span>
    </div>
  );
}
