"use client";

import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { Check, Copy } from "lucide-react";
import { useState } from "react";

function OutputPanel() {
  const { output, error, isRunning } = useCodeEditorStore();
  const [isCopied, setIsCopied] = useState(false);

  const text = error || output;

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // The browser can block clipboard access; there is nothing useful to show.
    }
  };

  const status = isRunning ? (
    <span className="text-muted">Running...</span>
  ) : error ? (
    <span className="font-semibold text-danger">Failed</span>
  ) : output ? (
    <span className="font-semibold text-ok">Succeeded</span>
  ) : null;

  return (
    <section
      aria-labelledby="output-heading"
      className="dark-scope panel flex min-h-96 flex-col"
    >
      <div className="panel-bar flex min-h-16 items-center justify-between gap-4 px-4">
        <h2 id="output-heading" className="flex items-center gap-2 font-semibold text-ink">
          <span aria-hidden="true" className={`size-2.5 rounded-full ${isRunning ? "blink bg-accent" : error ? "bg-danger" : output ? "bg-ok" : "bg-edge"}`} />
          Output
        </h2>
        <div className="flex items-center gap-4 text-sm" aria-live="polite">
          {status}
          {text && !isRunning && (
            <button onClick={handleCopy} className="btn btn-secondary">
              {isCopied ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {isCopied ? "Copied" : "Copy"}
            </button>
          )}
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Program output"
        className="flex-1 overflow-auto p-4 font-mono text-sm leading-7"
      >
        {isRunning ? (
          <p className="text-muted">Sending your code to the runner...</p>
        ) : error ? (
          <pre className="whitespace-pre-wrap text-danger">{error}</pre>
        ) : output ? (
          <pre className="whitespace-pre-wrap text-ink">{output}</pre>
        ) : (
          <p className="max-w-sm font-sans text-base leading-7 text-muted">
            Nothing has run yet. Press Run to send your code to the runner and see what it prints
            here.
          </p>
        )}
      </div>
    </section>
  );
}

export default OutputPanel;
