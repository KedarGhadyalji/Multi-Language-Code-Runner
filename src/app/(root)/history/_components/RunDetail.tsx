"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Copy,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { getLanguage } from "@/lib/languages";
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
      className="lg:hidden mb-3 inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white"
    >
      <ArrowLeft className="size-4" /> Back to list
    </button>
  );

  if (run === undefined) {
    return (
      <div
        className="bg-[#181825] rounded-xl p-5 ring-1 ring-gray-800/50 animate-pulse"
        aria-busy="true"
      >
        {backButton}
        <div className="h-5 w-40 bg-gray-800 rounded mb-4" />
        <div className="h-64 bg-gray-800/60 rounded-lg" />
      </div>
    );
  }

  if (run === null) {
    return (
      <div className="bg-[#181825] rounded-xl p-8 ring-1 ring-gray-800/50 text-center">
        {backButton}
        <p className="text-gray-200 font-medium">This run no longer exists.</p>
        <p className="text-sm text-gray-400 mt-1">
          It may have been deleted in another tab.
        </p>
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
    <div className="bg-[#181825] rounded-xl p-5 ring-1 ring-gray-800/50">
      {backButton}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">
            {config?.label ?? run.language}
          </h2>
          <p className="text-xs text-gray-500">
            {formatRunTime(run._creationTime)}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            failed
              ? "bg-red-500/10 text-red-400"
              : "bg-emerald-500/10 text-emerald-400"
          }`}
        >
          {failed ? (
            <AlertTriangle className="size-3.5" />
          ) : (
            <CheckCircle className="size-3.5" />
          )}
          {failed ? "Failed" : "Succeeded"}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={handleOpen}
          disabled={!config}
          title={
            config
              ? undefined
              : "This language is no longer supported in the editor"
          }
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          <ExternalLink className="size-4" /> Open in editor
        </button>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm text-gray-300 hover:text-white bg-[#1e1e2e] ring-1 ring-gray-800 hover:ring-gray-700 rounded-lg transition-all"
        >
          {copied ? (
            <CheckCircle className="size-4 text-emerald-400" />
          ) : (
            <Copy className="size-4" />
          )}
          {copied ? "Copied" : "Copy code"}
        </button>
        {!confirming && (
          <button
            onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm text-red-400 hover:text-red-300 bg-[#1e1e2e] ring-1 ring-gray-800 hover:ring-red-500/40 rounded-lg transition-all"
          >
            <Trash2 className="size-4" /> Delete
          </button>
        )}
      </div>
      {config && (
        <p className="text-xs text-gray-500 -mt-2 mb-4">
          Opening replaces the {config.label} draft saved in this browser.
        </p>
      )}

      {confirming && (
        <div
          role="alertdialog"
          aria-label="Confirm delete"
          className="mb-4 p-3 rounded-lg bg-red-500/5 ring-1 ring-red-500/30"
        >
          <p className="text-sm text-gray-200">
            Delete this run? This can&apos;t be undone.
          </p>
          {deleteError && (
            <p className="text-sm text-red-400 mt-1">{deleteError}</p>
          )}
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="px-3 py-1.5 text-sm font-medium text-white bg-red-600 hover:bg-red-500 disabled:opacity-60 rounded-lg transition-colors"
            >
              {deleting ? "Deleting..." : "Delete run"}
            </button>
            <button
              onClick={() => {
                setConfirming(false);
                setDeleteError(null);
              }}
              disabled={deleting}
              className="px-3 py-1.5 text-sm text-gray-300 hover:text-white bg-[#1e1e2e] ring-1 ring-gray-800 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <h3 className="text-xs font-medium uppercase tracking-wide text-gray-500 mb-2">
        Code
      </h3>
      <pre className="max-h-96 overflow-auto bg-[#1e1e2e]/50 border border-[#313244] rounded-xl p-4 font-mono text-sm text-gray-300 whitespace-pre">
        {run.code}
      </pre>

      <h3 className="text-xs font-medium uppercase tracking-wide text-gray-500 mt-5 mb-2">
        {failed ? "Error" : "Output"}
      </h3>
      <pre
        className={`max-h-96 overflow-auto bg-[#1e1e2e]/50 border border-[#313244] rounded-xl p-4 font-mono text-sm whitespace-pre-wrap ${
          failed ? "text-red-400/80" : "text-gray-300"
        }`}
      >
        {result || "No output was recorded for this run."}
      </pre>
    </div>
  );
}
