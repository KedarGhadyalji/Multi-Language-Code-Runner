import { useSyncExternalStore } from "react";

export type ColorMode = "light" | "dark";

export const COLOR_MODE_KEY = "color-mode";
const EVENT = "color-mode-change";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

function getMode(): ColorMode {
  return document.documentElement.dataset.mode === "dark" ? "dark" : "light";
}

// The mode lives on <html data-mode>, set before first paint by a small script in layout.tsx.
// The server always renders "light"; the client corrects it right after hydration.
export function useColorMode(): ColorMode {
  return useSyncExternalStore(subscribe, getMode, () => "light");
}

export function setColorMode(mode: ColorMode) {
  if (mode === "dark") document.documentElement.dataset.mode = "dark";
  else delete document.documentElement.dataset.mode;
  try {
    localStorage.setItem(COLOR_MODE_KEY, mode);
  } catch {
    // Storage can be blocked; the choice then lasts until the page is closed.
  }
  window.dispatchEvent(new Event(EVENT));
}
