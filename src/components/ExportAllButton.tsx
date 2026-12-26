"use client";

import { useState } from "react";
import { useConvex } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Download } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { downloadFile, zipRuns, type ExportedRun } from "@/lib/runExport";

// Fetches every saved run, one at a time so no single request is large, and saves them as a zip.
export default function ExportAllButton() {
  const convex = useConvex();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const exportAll = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const runs: ExportedRun[] = [];
      let cursor: string | null = null;
      let isDone = false;
      while (!isDone) {
        const result: FunctionReturnType<typeof api.codeExecutions.listMine> = await convex.query(
          api.codeExecutions.listMine,
          { paginationOpts: { numItems: 30, cursor } },
        );
        for (const { _id } of result.page) {
          const run = await convex.query(api.codeExecutions.getMine, { id: _id });
          if (run) runs.push(run);
        }
        ({ isDone, continueCursor: cursor } = result);
      }
      if (runs.length === 0) setMessage("There are no runs to download yet.");
      else downloadFile("code-runner-history.zip", zipRuns(runs), "application/zip");
    } catch {
      setMessage("Couldn't download your runs. Please try again.");
    }
    setBusy(false);
  };

  return (
    <div>
      <button onClick={exportAll} disabled={busy} className="btn btn-secondary">
        <Download className="size-4" aria-hidden="true" />
        {busy ? "Preparing zip..." : "Download all (.zip)"}
      </button>
      {message && (
        <p role="status" className="mt-2 text-sm text-muted">
          {message}
        </p>
      )}
    </div>
  );
}
