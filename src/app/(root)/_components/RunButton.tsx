"use client";

import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { Play } from "lucide-react";

function RunButton() {
  const { runCode, isRunning } = useCodeEditorStore();

  // History is recorded server-side by /api/execute after a run really happens.
  return (
    <button onClick={() => runCode()} disabled={isRunning} className="btn btn-primary">
      <Play className="size-4" aria-hidden="true" />
      {isRunning ? "Running..." : "Run"}
    </button>
  );
}
export default RunButton;
