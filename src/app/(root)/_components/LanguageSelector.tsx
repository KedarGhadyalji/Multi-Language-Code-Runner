"use client";

import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { LANGUAGES } from "@/lib/languages";
import { ChevronDown } from "lucide-react";

// A native select: keyboard, screen reader and phone pickers all work without extra code.
function LanguageSelector() {
  const { language, setLanguage } = useCodeEditorStore();

  return (
    <div className="relative">
      <label htmlFor="language-select" className="sr-only">
        Language
      </label>
      <select
        id="language-select"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="field w-full appearance-none pr-10"
      >
        {Object.values(LANGUAGES).map((lang) => (
          <option key={lang.id} value={lang.id}>
            {lang.label}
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
export default LanguageSelector;
