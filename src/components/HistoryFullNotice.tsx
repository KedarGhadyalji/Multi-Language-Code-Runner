"use client";

import type { ReactNode } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { TriangleAlert } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { MAX_SAVED_RUNS } from "@/lib/historyLimit";

// Warns that the next run will delete an old one. Shows nothing until the history is full.
export default function HistoryFullNotice({ children }: { children?: ReactNode }) {
  const { isAuthenticated } = useConvexAuth();
  const status = useQuery(api.codeExecutions.historyStatus, isAuthenticated ? {} : "skip");
  if (!status?.full) return null;

  return (
    <div role="alert" className="panel mb-4 flex flex-wrap items-center justify-between gap-3 border-danger p-4">
      <p className="flex items-center gap-2 text-ink">
        <TriangleAlert className="size-5 shrink-0 text-danger" aria-hidden="true" />
        <span>
          <strong>Your history is full</strong> ({status.count} of {MAX_SAVED_RUNS} runs). Your next run
          will delete your oldest saved {status.count < MAX_SAVED_RUNS ? "runs" : "run"}. Download anything
          you want to keep.
        </span>
      </p>
      {children}
    </div>
  );
}
