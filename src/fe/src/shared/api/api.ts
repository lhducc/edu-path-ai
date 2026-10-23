export type Row = Record<string, any>;
export type User = {
  id: string;
  name: string;
  username: string;
  schoolId: string;
  mustChangePassword?: boolean;
  assignments: {
    role: string;
    subject: string;
    classId: string;
    grade?: number;
  }[];
};
let activeSubject = "";
let activeGrade = 6;
type Transport = (
  path: string,
  method: string,
  value?: unknown,
) => Promise<any>;
let localTransport: Transport | undefined;
let sessionVersion = 0;
export class ApiError extends Error {
  constructor(message: string, public status: number, public code: string) {
    super(message);
    this.name = "ApiError";
  }
}
const authListeners = new Set<(error: ApiError) => void>();
export function subscribeAuthFailure(listener: (error: ApiError) => void) {
  authListeners.add(listener);
  return () => { authListeners.delete(listener); };
}
export function resetApiSession() {
  sessionVersion++;
  activeSubject = "";
  activeGrade = 6;
}
export function setLocalTransport(transport?: Transport) {
  localTransport = transport;
}
export function isPrototype() {
  return !!localTransport;
}
export function setApiSubject(code: string, grade = 6) {
  activeSubject = code;
  activeGrade = grade;
}
export function apiUrl(path: string) {
  return `/api${path}${path.includes("?") ? "&" : "?"}${activeSubject ? `subject=${encodeURIComponent(activeSubject)}&` : ""}grade=${activeGrade}`;
}
export const importAnswerNote = "Đáp án theo dấu gạch chân trong tài liệu được chủ sản phẩm cung cấp.";
export function cleanLearningExplanations(value: any): any {
  if(Array.isArray(value)) return value.map(cleanLearningExplanations);
  if(value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key,item])=>[key, key === "explanation" && typeof item === "string" ? item.replaceAll(importAnswerNote, "").trim() : cleanLearningExplanations(item)]));
  return value;
}
export async function api<T = any>(
  path: string,
  method = "GET",
  value?: unknown,
): Promise<T> {
  if (localTransport) return cleanLearningExplanations(await localTransport(path, method, value));
  const requestSession = sessionVersion;
  const multipart = value instanceof FormData;
  const res = await fetch(apiUrl(path), {
    method,
    credentials: "same-origin",
    headers: value && !multipart ? { "Content-Type": "application/json" } : {},
    body: value ? (multipart ? value : JSON.stringify(value)) : undefined,
  });
  const data = await res
    .json()
    .catch(() => ({ message: "Chưa kết nối được dịch vụ. Vui lòng thử lại." }));
  if (!res.ok) {
    const error = new ApiError(data.message || "Không thể hoàn thành thao tác.", res.status, data.code || "REQUEST_FAILED");
    if (requestSession === sessionVersion &&
        ((res.status === 401 && error.code === "UNAUTHENTICATED") ||
         (res.status === 403 && error.code === "PASSWORD_CHANGE_REQUIRED"))) {
      authListeners.forEach((listener) => listener(error));
    }
    throw error;
  }
  return cleanLearningExplanations(data) as T;
}
export function remaining(end: string, now: number): number {
  return Math.max(0, Math.ceil((Date.parse(end) - now) / 1000));
}
export function timeLabel(seconds: number): string {
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}
export function masteryLabel(value: number | null): string {
  return value === null ? "Chưa có bằng chứng" : `${value}% từ bài đã chấm`;
}
