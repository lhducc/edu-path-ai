import { apiUrl, isPrototype, type Row } from "./api";

export function knowledgeImage(page: Row) {
  return isPrototype()
    ? page.imageUrl || ""
    : apiUrl(`/knowledge/${page.version_id}/pages/${page.page}/image`);
}

export function knowledgeOriginal(source: Row) {
  return isPrototype()
    ? source.originalUrl || ""
    : apiUrl(`/knowledge/${source.version_id || source.id}/original`);
}
