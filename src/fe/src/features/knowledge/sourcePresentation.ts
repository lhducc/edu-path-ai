// Legacy setup provenance stays in stored metadata/audit, outside customer-facing labels.
export function sourceVersionLabel(value: string = ""): string {
  return /^(Bản demo đối chiếu PDF|Bản mẫu UI)(?:\s|$)/i.test(value.trim())
    ? ""
    : value;
}
