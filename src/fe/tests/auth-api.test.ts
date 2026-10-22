import { afterEach, expect, it, vi } from "vitest";
import { api, ApiError, apiUrl, resetApiSession, setApiSubject, setLocalTransport, subscribeAuthFailure } from "../src/shared/api/api";

afterEach(() => { vi.unstubAllGlobals(); resetApiSession(); setLocalTransport(); });
const response = (status: number, code: string) => new Response(JSON.stringify({ code, message: "Thông báo từ hệ thống" }), { status, headers: { "Content-Type": "application/json" } });

it("uses HttpOnly cookie transport without putting a token in authorization headers", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "student" })));
  vi.stubGlobal("fetch", fetcher);
  expect(await api("/me")).toEqual({ id: "student" });
  expect(fetcher.mock.calls[0][1].credentials).toBe("same-origin");
  expect(fetcher.mock.calls[0][1].headers).not.toHaveProperty("Authorization");
});
it("notifies the auth boundary only for an expired or revoked session", async () => {
  const listener = vi.fn(), unsubscribe = subscribeAuthFailure(listener);
  try {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(401, "UNAUTHENTICATED")));
    await expect(api("/overview")).rejects.toMatchObject({ status: 401, code: "UNAUTHENTICATED" });
    expect(listener).toHaveBeenCalledTimes(1);
  } finally { unsubscribe(); }
});
it("does not log users out for wrong login credentials, ordinary permission denial or service errors", async () => {
  const listener = vi.fn(), unsubscribe = subscribeAuthFailure(listener);
  try {
    for (const [status, code] of [[401, "LOGIN_FAILED"], [403, "FORBIDDEN_SCOPE"], [429, "LOGIN_LIMIT"], [503, "NOT_READY"]] as const) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(status, code)));
      await expect(api("/login", "POST", {})).rejects.toBeInstanceOf(ApiError);
    }
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Network unavailable")));
    await expect(api("/overview")).rejects.toThrow("Network unavailable");
    expect(listener).not.toHaveBeenCalled();
  } finally { unsubscribe(); }
});
it("routes the password activation gate through the auth boundary", async () => {
  const listener = vi.fn(), unsubscribe = subscribeAuthFailure(listener);
  try {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(403, "PASSWORD_CHANGE_REQUIRED")));
    await expect(api("/overview")).rejects.toMatchObject({ code: "PASSWORD_CHANGE_REQUIRED" });
    expect(listener).toHaveBeenCalledTimes(1);
  } finally { unsubscribe(); }
});
it("ignores an old request's unauthorized response after switching or clearing sessions", async () => {
  let resolve!: (value: Response) => void;
  vi.stubGlobal("fetch", vi.fn().mockImplementation(() => new Promise<Response>((done) => { resolve = done; })));
  const listener = vi.fn(), unsubscribe = subscribeAuthFailure(listener);
  try {
    const pending = expect(api("/overview")).rejects.toBeInstanceOf(ApiError);
    setApiSubject("TIN6", 9);
    resetApiSession();
    expect(apiUrl("/me")).toBe("/api/me?grade=6");
    resolve(response(401, "UNAUTHENTICATED"));
    await pending;
    expect(listener).not.toHaveBeenCalled();
  } finally { unsubscribe(); }
});
it("keeps prototype failures isolated from real authentication", async () => {
  const listener = vi.fn(), unsubscribe = subscribeAuthFailure(listener);
  try {
    setLocalTransport(async () => { throw new Error("Preview error"); });
    await expect(api("/overview")).rejects.toThrow("Preview error");
    expect(listener).not.toHaveBeenCalled();
  } finally { unsubscribe(); }
});
