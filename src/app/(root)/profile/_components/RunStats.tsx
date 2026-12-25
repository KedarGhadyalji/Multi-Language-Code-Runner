"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { getLanguage } from "@/lib/languages";
import { formatRunTime } from "../../history/_components/format";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="display mt-1 text-3xl text-ink">{value}</dd>
    </div>
  );
}

export default function RunStats() {
  const stats = useQuery(api.profile.mine);
  const [openedAt] = useState(() => Date.now());

  if (!stats) {
    return (
      <p role="status" className="text-muted">
        Loading your stats...
      </p>
    );
  }

  const { runs, failed, hasOlder, lastRunAt, languages, today } = stats;
  // A counter from a day that has ended no longer counts.
  const usedToday = today.resetsAt > openedAt ? today.used : 0;

  return (
    <div className="grid gap-6">
      <dl className="grid gap-4 sm:grid-cols-3">
        <Stat label={hasOlder ? "Recent runs counted" : "Saved runs"} value={String(runs)} />
        <Stat label="Succeeded" value={runs ? `${Math.round(((runs - failed) / runs) * 100)}%` : "-"} />
        <Stat label="Runs used today" value={`${usedToday} of ${today.limit}`} />
      </dl>

      <section aria-labelledby="languages-title" className="panel p-6">
        <h2 id="languages-title" className="display text-2xl text-ink">
          Your languages
        </h2>
        {languages.length === 0 ? (
          <>
            <p className="mt-2 text-muted">Run some code and your languages will show up here.</p>
            <Link href="/" className="btn btn-primary mt-4">
              Go to the editor
            </Link>
          </>
        ) : (
          <ul className="mt-4 grid gap-3">
            {languages.map(({ id, count }) => {
              const language = getLanguage(id);
              return (
                <li key={id}>
                  <div className="flex items-center justify-between gap-3 text-ink">
                    <span className="flex items-center gap-2 font-semibold">
                      {language && <Image src={language.logoPath} alt="" width={18} height={18} />}
                      {language?.label ?? id}
                    </span>
                    <span className="text-sm text-muted">
                      {count} {count === 1 ? "run" : "runs"}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-raised" aria-hidden="true">
                    <div className="h-2 rounded-full bg-accent" style={{ width: `${(count / runs) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {lastRunAt !== null && (
          <p className="mt-5 text-sm text-muted">
            Last run {formatRunTime(lastRunAt)}.{" "}
            <Link href="/history" className="font-semibold text-accent underline">
              See your history
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
