import { Fragment } from "react";

// Deliberately small Markdown subset: React escapes content; no HTML or active links.
function inline(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> :
    part.startsWith("`") && part.endsWith("`") ? <code key={i}>{part.slice(1, -1)}</code> : <Fragment key={i}>{part}</Fragment>);
}
export function LearningText({ text, preserveSpacing = false }: { text: string; preserveSpacing?: boolean }) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  for (let i = 0; i < lines.length;) {
    if (!lines[i].trim()) { i++; continue; }
    const list = lines[i].match(/^\s*(\d+[.)]|[-*])\s+(.+)$/);
    if (list) {
      const ordered = /^\d/.test(list[1]); const items = [];
      while (i < lines.length) {
        const item = lines[i].match(/^\s*(\d+[.)]|[-*])\s+(.+)$/);
        if (!item || /^\d/.test(item[1]) !== ordered) break;
        items.push(<li key={i}>{inline(item[2])}</li>); i++;
      }
      blocks.push(ordered ? <ol key={i} start={parseInt(list[1])}>{items}</ol> : <ul key={i}>{items}</ul>);
    } else {
      const paragraph = [];
      while (i < lines.length && lines[i].trim() && !/^\s*(\d+[.)]|[-*])\s+/.test(lines[i])) {
        if (paragraph.length) paragraph.push(<br key={`break-${i}`} />);
        paragraph.push(<Fragment key={i}>{inline(lines[i].replace(/^#{1,6}\s+/, ""))}</Fragment>); i++;
      }
      blocks.push(<p key={i}>{paragraph}</p>);
    }
  }
  return <div className={`learning-text${preserveSpacing ? " source-extract" : ""}`}>{blocks}</div>;
}
