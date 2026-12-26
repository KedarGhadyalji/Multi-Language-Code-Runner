"use client";

import ExportAllButton from "@/components/ExportAllButton";
import HistoryFullNotice from "@/components/HistoryFullNotice";
import useMounted from "@/hooks/useMounted";
import Header from "./Header";
import EditorPanel from "./EditorPanel";
import OutputPanel from "./OutputPanel";

// The signed-in screen. It waits until the browser has loaded because the editor reads your saved
// language, theme and code from local storage, which the server cannot see.
export default function Workspace() {
  const mounted = useMounted();
  if (!mounted) return null;

  return (
    <div className="flex-1 flex flex-col">
      <Header />
      <h1 className="sr-only">Run code</h1>
      <div className="shell pt-4 empty:hidden">
        <HistoryFullNotice>
          <ExportAllButton />
        </HistoryFullNotice>
      </div>
      <div className="shell grid flex-1 gap-4 py-4 lg:grid-cols-2">
        <EditorPanel />
        <OutputPanel />
      </div>
    </div>
  );
}
