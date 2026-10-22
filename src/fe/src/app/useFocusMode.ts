import { useEffect } from "react";

// The app layout remains focused when browser fullscreen is unavailable or exited with Esc.
export function useFocusMode(
  active: boolean,
  onChange?: (active: boolean) => void,
) {
  useEffect(() => {
    const keyboard = (
      navigator as Navigator & {
        keyboard?: {
          lock: (keys: string[]) => Promise<void>;
          unlock: () => void;
        };
      }
    ).keyboard;
    let disposed = false;
    let requestingLock = false;
    let ownsLock = false;
    const syncKeyboardLock = async () => {
      if (!active || !document.fullscreenElement) {
        if (ownsLock) keyboard?.unlock();
        ownsLock = false;
        return;
      }
      if (!keyboard || ownsLock || requestingLock) return;
      requestingLock = true;
      try {
        // Only F11 is reserved. Esc and OS escape mechanisms remain available.
        await keyboard.lock(["F11"]);
        if (disposed || !document.fullscreenElement) keyboard.unlock();
        else ownsLock = true;
      } catch {
        // Permission/support is browser-controlled; the focused app layout is the fallback.
      } finally {
        requestingLock = false;
      }
    };
    const captureF11 = (event: KeyboardEvent) => {
      if (active && document.fullscreenElement && event.code === "F11")
        event.preventDefault();
    };
    document.addEventListener("fullscreenchange", syncKeyboardLock);
    window.addEventListener("keydown", captureF11);
    onChange?.(active);
    void syncKeyboardLock();
    if (active && document.fullscreenEnabled && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
    return () => {
      disposed = true;
      document.removeEventListener("fullscreenchange", syncKeyboardLock);
      window.removeEventListener("keydown", captureF11);
      if (ownsLock) keyboard?.unlock();
      onChange?.(false);
      if (active && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [active, onChange]);
}
