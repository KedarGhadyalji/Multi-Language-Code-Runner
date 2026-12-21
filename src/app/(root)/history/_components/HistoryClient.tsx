"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useConvexAuth, usePaginatedQuery } from "convex/react";
import { ArrowLeft, Blocks, Clock, Loader2 } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { LANGUAGE_CONFIG } from "../../_constants";
import HistoryErrorBoundary from "./HistoryErrorBoundary";
import RunDetail from "./RunDetail";
import { formatRunTime } from "./format";

const PAGE_SIZE = 20;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full min-h-screen bg-[#0a0a12] text-gray-100 p-4">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex items-center justify-between bg-[#0a0a0f]/80 backdrop-blur-xl p-5 rounded-lg">
          <div className="flex items-center gap-3">
            <div className="bg-linear-to-br from-[#1a1a2e] to-[#0a0a0f] p-2 rounded-xl ring-1 ring-white/10">
              <Blocks className="size-5 text-blue-400" />
            </div>
            <h1 className="text-lg font-semibold text-gray-100">Run history</h1>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white bg-[#1e1e2e]/80 hover:bg-[#262637] rounded-lg ring-1 ring-gray-800 hover:ring-gray-700 transition-all"
          >
            <ArrowLeft className="size-4" /> Back to editor
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading your history">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-20 bg-[#181825] rounded-xl ring-1 ring-gray-800/50 animate-pulse" />
      ))}
    </div>
  );
}

function HistoryList() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.codeExecutions.listMine,
    {},
    { initialNumItems: PAGE_SIZE },
  );
  const [selectedId, setSelectedId] = useState<Id<"codeExecutions"> | null>(null);

  if (status === "LoadingFirstPage") return <ListSkeleton />;

  if (results.length === 0) {
    return (
      <div className="bg-[#181825] rounded-xl p-10 ring-1 ring-gray-800/50 text-center">
        <Clock className="size-8 text-gray-500 mx-auto mb-3" />
        <p className="text-gray-200 font-medium">No runs yet</p>
        <p className="text-sm text-gray-400 mt-1">Run some code and it will show up here.</p>
        <Link
          href="/"
          className="inline-block mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
        >
          Go to the editor
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-4 items-start">
      <div className={selectedId ? "hidden lg:block" : ""}>
        <ul className="space-y-2">
          {results.map((run) => {
            const config = LANGUAGE_CONFIG[run.language];
            const selected = run._id === selectedId;
            return (
              <li key={run._id}>
                <button
                  onClick={() => setSelectedId(run._id)}
                  aria-current={selected ? "true" : undefined}
                  className={`w-full text-left p-3.5 rounded-xl bg-[#181825] ring-1 transition-all ${
                    selected ? "ring-blue-500/60" : "ring-gray-800/50 hover:ring-gray-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-gray-200">
                      {config && <Image src={config.logoPath} alt="" width={18} height={18} />}
                      {config?.label ?? run.language}
                    </span>
                    <span
                      className={`text-xs font-medium ${run.failed ? "text-red-400" : "text-emerald-400"}`}
                    >
                      {run.failed ? "Failed" : "Succeeded"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{formatRunTime(run._creationTime)}</p>
                  <pre className="mt-2 text-xs text-gray-400 font-mono line-clamp-2 whitespace-pre-wrap break-all">
                    {run.codePreview}
                  </pre>
                </button>
              </li>
            );
          })}
        </ul>

        {status === "CanLoadMore" && (
          <button
            onClick={() => loadMore(PAGE_SIZE)}
            className="w-full mt-3 px-4 py-2.5 text-sm text-gray-300 hover:text-white bg-[#181825] ring-1 ring-gray-800 hover:ring-gray-700 rounded-xl transition-all"
          >
            Load more
          </button>
        )}
        {status === "LoadingMore" && (
          <div className="flex justify-center mt-3 text-gray-400" aria-live="polite">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}
        {status === "Exhausted" && (
          <p className="text-center text-xs text-gray-600 mt-3">That&apos;s everything.</p>
        )}
      </div>

      <div className={selectedId ? "" : "hidden lg:block"}>
        {selectedId ? (
          <RunDetail
            key={selectedId}
            id={selectedId}
            onBack={() => setSelectedId(null)}
            onDeleted={() => setSelectedId(null)}
          />
        ) : (
          <div className="bg-[#181825] rounded-xl p-10 ring-1 ring-gray-800/50 text-center text-gray-500 text-sm">
            Select a run to see its code and output.
          </div>
        )}
      </div>
    </div>
  );
}

export default function HistoryClient() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  return (
    <Shell>
      {isLoading ? (
        <ListSkeleton />
      ) : !isAuthenticated ? (
        <div className="bg-[#181825] rounded-xl p-10 ring-1 ring-gray-800/50 text-center">
          <p className="text-gray-200 font-medium">Sign in to see your history</p>
          <Link
            href="/sign-in"
            className="inline-block mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <HistoryErrorBoundary>
          <HistoryList />
        </HistoryErrorBoundary>
      )}
    </Shell>
  );
}
