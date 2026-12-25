"use client";

import { Moon, Sun } from "lucide-react";
import { setColorMode, useColorMode } from "@/hooks/useColorMode";

// Switches the whole site between light and dark.
export default function ModeToggle() {
  const mode = useColorMode();
  const next = mode === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setColorMode(next)}
      className="btn btn-secondary px-3"
      aria-label={`Switch to ${next} mode`}
    >
      {mode === "dark" ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}
