import Link from "next/link";
import Brand from "@/components/Brand";
import ModeToggle from "@/components/ModeToggle";

interface Props {
  title: string;
  updated: string;
  children: React.ReactNode;
}

// Shared frame for the Privacy and Terms pages.
export default function LegalPage({ title, updated, children }: Props) {
  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b-[3px] border-ink">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <Brand />
          <div className="flex items-center gap-3">
            <ModeToggle />
            <Link href="/" className="btn btn-secondary">
              Back to the app
            </Link>
          </div>
        </div>
      </header>
      <article className="shell flex-1 py-12">
        <div className="max-w-2xl">
          <h1 className="display text-4xl text-ink">{title}</h1>
          <p className="mt-3 text-sm text-muted">Last updated {updated}</p>
          <div className="mt-8 space-y-4 leading-7 text-ink [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_a]:text-accent [&_a]:underline [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
            {children}
          </div>
        </div>
      </article>
    </div>
  );
}
