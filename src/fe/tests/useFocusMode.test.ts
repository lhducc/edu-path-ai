import { afterEach, expect, it, vi } from "vitest";
const effect = vi.hoisted(() => ({
  run: undefined as undefined | (() => () => void),
}));
vi.mock("react", () => ({
  useEffect: (callback: () => () => void) => {
    effect.run = callback;
  },
}));
import { useFocusMode } from "../src/app/useFocusMode";

afterEach(() => vi.unstubAllGlobals());

it("reserves only F11 in fullscreen, leaves Escape available, and releases the lock on cleanup", async () => {
  const listeners = new Map<string, Function>();
  const keyboard = {
    lock: vi.fn().mockResolvedValue(undefined),
    unlock: vi.fn(),
  };
  const doc = {
    fullscreenElement: {},
    fullscreenEnabled: true,
    addEventListener: vi.fn((name, listener) => listeners.set(name, listener)),
    removeEventListener: vi.fn(),
    exitFullscreen: vi.fn().mockResolvedValue(undefined),
  };
  vi.stubGlobal("navigator", { keyboard });
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", {
    addEventListener: vi.fn((name, listener) => listeners.set(name, listener)),
    removeEventListener: vi.fn(),
  });
  const onChange = vi.fn();
  useFocusMode(true, onChange);
  const cleanup = effect.run!();
  await Promise.resolve();
  expect(keyboard.lock).toHaveBeenCalledWith(["F11"]);
  const preventF11 = vi.fn(),
    preventEsc = vi.fn();
  listeners.get("keydown")!({ code: "F11", preventDefault: preventF11 });
  listeners.get("keydown")!({ code: "Escape", preventDefault: preventEsc });
  expect(preventF11).toHaveBeenCalledOnce();
  expect(preventEsc).not.toHaveBeenCalled();
  cleanup();
  expect(keyboard.unlock).toHaveBeenCalledOnce();
  expect(doc.exitFullscreen).toHaveBeenCalledOnce();
  expect(onChange).toHaveBeenLastCalledWith(false);
});

it("keeps the focused app usable when fullscreen or keyboard lock is unavailable", () => {
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("document", {
    fullscreenEnabled: false,
    fullscreenElement: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal("window", {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  const onChange = vi.fn();
  useFocusMode(true, onChange);
  const cleanup = effect.run!();
  expect(onChange).toHaveBeenCalledWith(true);
  expect(() => cleanup()).not.toThrow();
});
