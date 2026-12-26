"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, Check, Copy, Download, ExternalLink, Trash2 } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { getLanguage } from "@/lib/languages";
import { downloadFile, runFileName, runToText } from "@/lib/runExport";
import { formatRunTime } from "./format";

interface Props {
  id: Id<"codeExecutions">;
  onBack: () => void;
  onDeleted: () => void;
}

export default function RunDetail({ id, onBack, onDeleted }: Props) {
  const run = useQuery(api.codeExecutions.getMine, { id });
  const deleteRun = useMutation(api.codeExecutions.deleteMine);
  const openSaved = useCodeEditorStore((s) => s.openSaved);
  const router = useRouter();

  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const backButton = (
    <button
      onClick={onBack}
      className="mb-4 inline-flex items-center gap-2 text-sm text-muted hover:text-ink lg:hidden"
    >
      <ArrowLeft className="size-4" aria-hidden="true" /> Back to list
    </button>
  );

  if (run === undefined) {
    return (
      <div className="panel p-6" role="status" aria-busy="true">
        {backButton}
        <p className="text-muted">Loading this run...</p>
      </div>
    );
  }

  if (run === null) {
    return (
      <div className="panel p-6">
        {backButton}
        <p className="font-semibold text-ink">This run no longer exists.</p>
        <p className="mt-1 text-muted">It may have been deleted in another tab.</p>
      </div>
    );
  }

  const config = getLanguage(run.language);
  const failed = run.error !== undefined;
  const result = failed ? run.error : run.output;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(run.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked by the browser; nothing useful to show.
    }
  };

  const handleOpen = () => {
    if (openSaved(run.language, run.code)) router.push("/");
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteRun({ id });
      onDeleted();
    } catch {
      setDeleteError("Couldn't delete this run. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <div className="panel p-6">
      {backButton}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="display text-2xl text-ink">{config?.label ?? run.language}</h2>
          <p className="mt-1 text-sm text-muted">{formatRunTime(run._creationTime)}</p>
        </div>
        <span className={`font-semibold ${failed ? "text-danger" : "text-ok"}`}>
          {failed ? "Failed" : "Succeeded"}
        </span>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          onClick={handleOpen}
          disabled={!config}
          title={config ? undefined : "This language is no longer supported in the editor"}
          className="btn btn-primary"
        >
          <ExternalLink className="size-4" aria-hidden="true" /> Open in editor
        </button>
        <button onClick={handleCopy} className="btn btn-secondary">
          {copied ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy code"}
        </button>
        <button
          onClick={() => downloadFile(runFileName(run), runToText(run), "text/plain;charset=utf-8")}
          className="btn btn-secondary"
        >
          <Download className="size-4" aria-hidden="true" /> Download .txt
        </button>
        {!confirming && (
          <button onClick={() => setConfirming(true)} className="btn btn-secondary text-danger">
            <Trash2 className="size-4" aria-hidden="true" /> Delete
          </button>
        )}
      </div>
      {config && (
        <p className="mt-2 text-sm text-muted">
          Opening replaces the {config.label} draft saved in this browser.
        </p>
      )}

      {confirming && (
        <div
          role="alertdialog"
          aria-label="Confirm delete"
          className="mt-4 rounded-lg border border-danger p-4"
        >
          <p className="text-ink">Delete this run? This can&apos;t be undone.</p>
          {deleteError && <p className="mt-1 text-danger">{deleteError}</p>}
          <div className="mt-4 flex gap-2">
            <button onClick={handleDelete} disabled={deleting} className="btn btn-danger">
              {deleting ? "Deleting..." : "Delete run"}
            </button>
            <button
              onClick={() => {
                setConfirming(false);
                setDeleteError(null);
              }}
              disabled={deleting}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <h3 className="mt-8 text-sm font-semibold text-muted">Code</h3>
      <pre
        tabIndex={0}
        aria-label="Code of this run"
        className="mt-2 max-h-96 overflow-auto rounded-lg border border-line bg-bench p-4 font-mono text-sm leading-7 text-ink"
      >
        {run.code}
      </pre>

      <h3 className="mt-6 text-sm font-semibold text-muted">{failed ? "Error" : "Output"}</h3>
      <pre
        tabIndex={0}
        aria-label={failed ? "Error of this run" : "Output of this run"}
        className={`mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-bench p-4 font-mono text-sm leading-7 ${
          failed ? "text-danger" : "text-ink"
        }`}
      >
        {result || "No output was recorded for this run."}
      </pre>
    </div>
  );
}
