import type { Row } from "../../../shared/api/api";
export const escape = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export function exportSheet(
  title: string,
  headings: string[],
  rows: unknown[][],
) {
  const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Danh sách"><Table>${[headings, ...rows].map((r) => `<Row>${r.map((c) => `<Cell><Data ss:Type="String">${escape(c)}</Data></Cell>`).join("")}</Row>`).join("")}</Table></Worksheet></Workbook>`;
  const url = URL.createObjectURL(
    new Blob([xml], { type: "application/vnd.ms-excel" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title}.xls`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function printSheet(
  title: string,
  headings: string[],
  rows: unknown[][],
) {
  const win = window.open("", "_blank");
  if (!win) throw Error("Hãy cho phép mở cửa sổ in để lưu PDF.");
  win.opener = null;
  win.document.write(printSheetHtml(title, headings, rows));
  win.document.close();
  win.print();
}
export function printSheetHtml(
  title: string,
  headings: string[],
  rows: unknown[][],
) {
  return `<!doctype html><html lang="vi"><meta charset="utf-8"><title>${escape(title)}</title><style>body{font:14px Arial;margin:28px;color:#17334b}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bfcbd4;padding:8px;text-align:left;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}h1{font-size:21px}@page{margin:15mm}</style><h1>${escape(title)}</h1><table><thead><tr>${headings.map((h) => `<th>${escape(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${escape(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></html>`;
}
export function credentialsRows(rows: Row[]) {
  return rows.map((r) => [
    r.name,
    r.code || "",
    r.username,
    r.password,
    r.passwordNote ||
      (r.mustChangePassword === false
        ? "Dùng mật khẩu cá nhân nếu đã đổi"
        : "Đổi mật khẩu lần đầu"),
  ]);
}
