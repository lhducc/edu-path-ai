import type { Row } from "../../shared/api/api";
import {
  knowledgeImage,
  knowledgeOriginal,
} from "../../shared/api/knowledgeAssets";

export function KnowledgePage({ page }: { page: Row }) {
  const image = knowledgeImage(page);
  const title = `${page.title || "Tài liệu"}, trang ${page.printed_page || page.page}`;
  if (image) return <img loading="lazy" src={image} alt={title} />;
  const pdf = knowledgeOriginal(page);
  return pdf ? (
    <iframe
      title={title}
      src={`${pdf}#page=${page.page}`}
      style={{ width: "100%", minHeight: 420, border: 0 }}
    />
  ) : (
    <p>Chưa có bản xem trước.</p>
  );
}
