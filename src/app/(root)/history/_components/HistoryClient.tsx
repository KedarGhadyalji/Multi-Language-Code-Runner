"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useConvexAuth, usePaginatedQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import LoadErrorBoundary from "@/components/LoadErrorBoundary";
import PageShell from "@/components/PageShell";
import { getLanguage } from "@/lib/languages";
import RunDetail from "./RunDetail";
import { formatRunTime } from "./format";
import ExportAllButton from "@/components/ExportAllButton";
import HistoryFullNotice from "@/components/HistoryFullNotice";
import { MAX_SAVED_RUNS } from "@/lib/historyLimit";

const PAGE_SIZE = 20;

function Loading() {
  return (
    <p role="status" aria-label="Loading your history" className="text-muted">
      Loading your runs...
    </p>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <div className="max-w-md panel p-6">{children}</div>;
}

function HistoryList() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.codeExecutions.listMine,
    {},
    { initialNumItems: PAGE_SIZE },
  );
  const [selectedId, setSelectedId] = useState<Id<"codeExecutions"> | null>(null);

  if (status === "LoadingFirstPage") return <Loading />;

  if (results.length === 0) {
    return (
      <Notice>
        <p className="font-semibold text-ink">No runs yet</p>
        <p className="mt-1 leading-7 text-muted">Run some code and it will show up here.</p>
        <Link href="/" className="btn btn-primary mt-4">
          Go to the editor
        </Link>
      </Notice>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <div className={selectedId ? "hidden lg:block" : ""}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">Your latest {MAX_SAVED_RUNS} runs are kept.</p>
          <ExportAllButton />
        </div>
        <ul className="divide-y divide-line panel">
          {results.map((run) => {
            const config = getLanguage(run.language);
            const selected = run._id === selectedId;
            return (
              <li key={run._id}>
                <button
                  onClick={() => setSelectedId(run._id)}
                  aria-current={selected ? "true" : undefined}
                  className={`block w-full border-l-4 p-4 text-left hover:bg-raised ${
                    selected ? "border-accent bg-raised" : "border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold text-ink">
                      {config && <Image src={config.logoPath} alt="" width={16} height={16} />}
                      {config?.label ?? run.language}
                    </span>
                    <span
                      className={`text-sm font-semibold ${run.failed ? "text-danger" : "text-ok"}`}
                    >
                      {run.failed ? "Failed" : "Succeeded"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{formatRunTime(run._creationTime)}</p>
                  <pre className="mt-2 line-clamp-2 whitespace-pre-wrap break-all font-mono text-sm text-muted">
                    {run.codePreview}
                  </pre>
                </button>
              </li>
            );
          })}
        </ul>

        {status === "CanLoadMore" && (
          <button onClick={() => loadMore(PAGE_SIZE)} className="btn btn-secondary mt-4 w-full">
            Load more
          </button>
        )}
        {status === "LoadingMore" && (
          <p className="mt-4 text-center text-sm text-muted" role="status">
            Loading more runs...
          </p>
        )}
        {status === "Exhausted" && (
          <p className="mt-4 text-center text-sm text-muted">That&apos;s everything.</p>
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
          <div className="panel p-6 text-muted">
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
    <PageShell title="Run history">
      {isLoading ? (
        <Loading />
      ) : !isAuthenticated ? (
        <Notice>
          <p className="font-semibold text-ink">Sign in to see your history</p>
          <Link href="/sign-in" className="btn btn-primary mt-4">
            Sign in
          </Link>
        </Notice>
      ) : (
        <LoadErrorBoundary what="your history">
          <HistoryFullNotice />
          <HistoryList />
        </LoadErrorBoundary>
      )}
    </PageShell>
  );
}
