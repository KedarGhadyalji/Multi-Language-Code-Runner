"use client";

import { useAuth } from "@clerk/nextjs";
import useMounted from "@/hooks/useMounted";
import Landing from "./_components/Landing";
import Header from "./_components/Header";
import EditorPanel from "./_components/EditorPanel";
import OutputPanel from "./_components/OutputPanel";

export default function Home() {
  const { isSignedIn } = useAuth();
  const mounted = useMounted();

  if (!mounted) return null;
  if (!isSignedIn) return <Landing />;

  return (
    <div className="flex-1 flex flex-col">
      <Header />
      <h1 className="sr-only">Run code</h1>
      <div className="shell grid flex-1 gap-4 py-4 lg:grid-cols-2">
        <EditorPanel />
        <OutputPanel />
      </div>
    </div>
  );
}
