import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Brand from "@/components/Brand";
import ModeToggle from "@/components/ModeToggle";

// The frame shared by the History and Profile pages.
export default function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex-1 flex flex-col">
      <header>
        <div className="shell flex h-16 items-center justify-between gap-3">
          <Brand />
          <div className="flex items-center gap-3">
            <ModeToggle />
            <Link href="/" className="btn btn-secondary">
              <ArrowLeft className="size-4" aria-hidden="true" /> Back to editor
            </Link>
          </div>
        </div>
        <div className="header-rule" aria-hidden="true" />
      </header>
      <div className="shell flex-1 py-8">
        <h1 className="display text-4xl text-ink">{title}</h1>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
