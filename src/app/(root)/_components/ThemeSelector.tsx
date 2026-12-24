"use client";

import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { THEMES } from "../_constants";
import { ChevronDown } from "lucide-react";

function ThemeSelector() {
  const { theme, setTheme } = useCodeEditorStore();

  return (
    <div className="relative">
      <label htmlFor="theme-select" className="sr-only">
        Editor theme
      </label>
      <select
        id="theme-select"
        value={theme}
        onChange={(e) => setTheme(e.target.value)}
        className="field w-full appearance-none pr-10"
      >
        {THEMES.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </div>
  );
}
export default ThemeSelector;
