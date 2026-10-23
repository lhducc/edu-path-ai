import type { Row } from "../../../shared/api/api";
import { escape } from "./setupExport";

export type ClassReport = {
  title: string;
  school: string;
  students: Row[];
  teachers: Row[];
};
function portrait(person: Row) {
  const avatar = String(person.avatarUrl || "");
  const safe =
    /^\/(?![/\\])/.test(avatar) ||
    /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(avatar);
  return safe
    ? `<img class="portrait" src="${escape(avatar)}" alt="">`
    : `<span class="portrait">${escape(Array.from(person.name || "?")[0])}</span>`;
}
function card(person: Row, subtitle: string) {
  return `<article class="profile-card">${portrait(person)}<div><strong>${escape(person.name)}</strong><small>${escape(subtitle)}</small></div></article>`;
}
export function classReportHtml(report: ClassReport) {
  const rows = [
    ...report.teachers.map((p) => [p.role, p.name, "", ""]),
    ...report.students.map((p) => ["Học sinh", p.name, p.student_code, p.dob]),
  ];
  return `<!doctype html><html lang="vi"><meta charset="utf-8"><title>${escape(report.title)}</title><style>
*{box-sizing:border-box}body{print-color-adjust:exact;-webkit-print-color-adjust:exact;font:14px Arial,sans-serif;color:#183d50;background:#f1f7fb;margin:0}.report-controls{padding:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#fff;border-bottom:1px solid #d1e4ee;position:sticky;top:0}button{font:inherit;border:1px solid #bbd6e4;background:#fff;color:#125a79;padding:10px 16px;border-radius:10px;cursor:pointer}button[aria-pressed=true],.print-button{background:#079dcd;color:#fff;border-color:#079dcd}.report-section{background:#fff;padding:24px;max-width:1160px;margin:20px auto;border:1px solid #d1e4ee;border-radius:14px}header{border-bottom:3px solid #11a9d2;padding-bottom:12px;margin-bottom:16px}h1{font-size:23px;margin:5px 0}header p{margin:4px 0;color:#517586}h2{font-size:17px;color:#087fa4;margin:0 0 12px}.diagram{display:grid;grid-template-columns:minmax(180px,1fr) minmax(0,3fr);gap:20px}.teacher-cards{display:grid;gap:10px;align-content:start}.student-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.profile-card{display:flex;gap:8px;align-items:center;padding:10px;border:1px solid #d5e7ef;border-radius:10px;break-inside:avoid;min-width:0}.profile-card div{min-width:0}.profile-card strong{font-size:12px;line-height:1.35;display:block;overflow-wrap:anywhere}.profile-card small{font-size:11px;color:#527587;display:block;margin-top:4px}.portrait{width:32px;height:32px;flex-shrink:0;background:#e0f5ff;border-radius:10px;color:#048fb7;display:grid;place-items:center;font-weight:bold;object-fit:cover}.teacher-cards .profile-card{background:#f0faff;border-left:3px solid #13a9cf}table{border-collapse:collapse;width:100%;font-size:12px}td,th{padding:8px 10px;border:1px solid #d5e5ed;text-align:left;overflow-wrap:anywhere}th{background:#087fa4;color:white}tbody tr:nth-child(even){background:#f1f8fc}tr.teacher-row{background:#e4f5ff;font-weight:bold}thead{display:table-header-group}tr{break-inside:avoid}body[data-view=diagram] .list-section,body[data-view=list] .diagram-section{display:none}@media(max-width:760px){.diagram{grid-template-columns:1fr}.student-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.report-section{margin:12px;padding:16px}}@page{size:A4 landscape;margin:12mm}@media print{body{background:white}.report-controls{display:none}.report-section{border:0;margin:0;padding:0;max-width:none;border-radius:0}body[data-view=all] .list-section{break-before:page}.diagram{grid-template-columns:1fr 3fr;gap:14px}.student-cards{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.profile-card{padding:6px}.profile-card strong{font-size:11px}.profile-card small{font-size:10px}.portrait{width:28px;height:28px}h1{font-size:20px}h2{font-size:14px}header{margin-bottom:12px}.teacher-cards{gap:8px}}
</style><body data-view="all"><nav class="report-controls" aria-label="Bản in lớp"><button data-view="diagram" aria-pressed="false">Sơ đồ lớp</button><button data-view="list" aria-pressed="false">Danh sách</button><button data-view="all" aria-pressed="true">Cả hai phần</button><button class="print-button" id="print-report">In / Lưu PDF</button></nav>
<section class="report-section diagram-section"><header><p>${escape(report.school)}</p><h1>${escape(report.title)}</h1><p>Sơ đồ lớp · ${report.students.length} học sinh</p></header><div class="diagram"><section><h2>Đội ngũ giáo viên</h2><div class="teacher-cards">${report.teachers.map((p) => card(p, p.role)).join("")}</div></section><section><h2>Học sinh</h2><div class="student-cards">${report.students.map((p) => card(p, p.student_code)).join("")}</div></section></div></section>
<section class="report-section list-section"><header><p>${escape(report.school)}</p><h1>${escape(report.title)}</h1><p>Danh sách giáo viên và học sinh</p></header><table><thead><tr>${["Vai trò / Môn", "Họ tên", "Mã", "Ngày sinh"].map((text) => `<th>${escape(text)}</th>`).join("")}</tr></thead><tbody>${rows.map((row, index) => `<tr${index < report.teachers.length ? ' class="teacher-row"' : ""}>${row.map((value) => `<td>${escape(value)}</td>`).join("")}</tr>`).join("")}</tbody></table></section></body></html>`;
}
export function printClassReport(report: ClassReport) {
  const win = window.open("", "_blank");
  if (!win) throw Error("Hãy cho phép mở cửa sổ xem trước để in hoặc lưu PDF.");
  win.opener = null;
  win.document.write(classReportHtml(report));
  win.document.close();
  // The new window inherits the application's CSP, which blocks inline scripts.
  const buttons =
    win.document.querySelectorAll<HTMLButtonElement>("button[data-view]");
  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      win.document.body.dataset.view = button.dataset.view;
      buttons.forEach((item) =>
        item.setAttribute("aria-pressed", String(item === button)),
      );
    }),
  );
  win.document
    .getElementById("print-report")
    ?.addEventListener("click", () => win.print());
}
