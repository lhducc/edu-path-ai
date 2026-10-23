import { useEffect, useState, type ReactNode } from "react";
import { BookOpen } from "lucide-react";

export function StudyBook({ children }: { children: ReactNode }) {
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width:901px)").matches);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(min-width:901px)");
    const update = () => setDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return (
    <details className="panel reading study-book" open={desktop || expanded}
      onToggle={(event) => { if (!desktop) setExpanded(event.currentTarget.open); }}>
      <summary><BookOpen size={20} /><span>{expanded ? "Thu gọn sách giáo khoa" : "Xem sách giáo khoa"}<small>Đọc sách cùng AI để hiểu bài hơn nhé.</small></span></summary>
      <div className="study-book-content">{children}</div>
      <button className="text-button study-book-close" onClick={() => setExpanded(false)}>Thu gọn sách giáo khoa</button>
    </details>
  );
}
