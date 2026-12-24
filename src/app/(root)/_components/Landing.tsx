import Image from "next/image";
import Link from "next/link";
import Brand from "@/components/Brand";
import { LANGUAGES, LANGUAGE_IDS } from "@/lib/languages";
import { MAX_CODE_CHARS, PROVIDER_TIMEOUT_MS } from "@/lib/execution/config";

// What happens when you press Run, in the order it happens. Each line is true of the code in
// src/app/api/execute/route.ts.
const STEPS = [
  {
    title: "You sign in first",
    body: "Anonymous visitors cannot run code. Sign-in is handled by Clerk.",
  },
  {
    title: "Your code goes to a remote runner",
    body: "A third-party code execution service runs it. Nothing you write is executed on this site's own servers.",
  },
  {
    title: "Limits apply",
    body: `Each run can contain up to ${MAX_CODE_CHARS.toLocaleString("en-US")} characters of code and gets ${PROVIDER_TIMEOUT_MS / 1000} seconds. Runs are also limited per user and across the whole site, so you may see a message saying a limit was reached.`,
  },
  {
    title: "The result is saved to your history",
    body: "Your code and its output are kept until you delete them. You can reopen any past run in the editor.",
  },
];

// A short program and what it prints. The output was produced by running this exact program
// in Node.js; it is an example, not a live run.
const SAMPLE_OUTPUT = "AMBER 5\nBENCH 5\nCHISEL 6";

const SAMPLE_LINES = [
  [["const", "k"], [" words = [", ""], ['"amber"', "s"], [", ", ""], ['"bench"', "s"], [", ", ""], ['"chisel"', "s"], ["];", ""]],
  [["for", "k"], [" (", ""], ["const", "k"], [" word ", ""], ["of", "k"], [" words) {", ""]],
  [["  console.log(word.toUpperCase(), word.length);", ""]],
  [["}", ""]],
] as const;

const tone = { k: "text-amber", s: "text-ok", "": "text-ink" } as const;

export default function Landing() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="lamp overflow-hidden">
        <header>
          <div className="shell flex h-16 items-center justify-between gap-4">
            <Brand />
            <Link href="/sign-in" className="btn btn-secondary">
              Sign in
            </Link>
          </div>
          <div className="header-rule" aria-hidden="true" />
        </header>

        <section className="shell grid gap-14 py-12 lg:grid-cols-12 lg:gap-8 lg:py-24">
          <div className="min-w-0 lg:col-span-5">
            <h1 className="display rise text-4xl text-ink sm:text-5xl lg:text-6xl">
              Run code in{" "}
              <span className="bg-[linear-gradient(transparent_64%,rgb(230_162_60/0.5)_64%,rgb(230_162_60/0.5)_92%,transparent_92%)] px-1">
                {LANGUAGE_IDS.length} languages
              </span>{" "}
              from your browser.
            </h1>
            <p className="rise mt-6 max-w-md text-lg leading-8 text-muted" style={{ "--d": "120ms" } as React.CSSProperties}>
              Write a program in the editor, run it on a remote runner and read the output. Every
              run is saved to your history. You need an account to run code.
            </p>
            <div className="rise mt-8" style={{ "--d": "240ms" } as React.CSSProperties}>
              <Link href="/sign-in" className="btn btn-primary">
                Sign in to run code
              </Link>
            </div>
          </div>

          <figure className="min-w-0 lg:col-span-7">
            <figcaption className="mb-3 text-sm text-muted">
              Example: a JavaScript program and what it prints
            </figcaption>
            <div className="relative pb-10">
              <div className="panel rise shadow-[0_40px_80px_-30px_rgb(230_162_60/0.3)]" style={{ "--d": "200ms" } as React.CSSProperties}>
                <div className="panel-bar flex items-center gap-3 px-4 py-3">
                  <span aria-hidden="true" className="flex gap-1.5">
                    <span className="size-2.5 rounded-full bg-amber" />
                    <span className="size-2.5 rounded-full bg-edge" />
                    <span className="size-2.5 rounded-full bg-edge" />
                  </span>
                  <span className="rounded-md border border-line bg-bench px-2.5 py-1 font-mono text-xs text-ink">
                    bench.js
                  </span>
                  <span className="ml-auto text-xs text-muted">JavaScript</span>
                </div>
                <pre
                  tabIndex={0}
                  aria-label="Example program"
                  className="overflow-x-auto py-4 font-mono text-sm leading-7"
                >
                  <code>
                    {SAMPLE_LINES.map((line, i) => (
                      <span key={i} className="flex">
                        <span aria-hidden="true" className="w-10 shrink-0 select-none pr-3 text-right text-faint">
                          {i + 1}
                        </span>
                        <span className="pr-4">
                          {line.map(([text, t], j) => (
                            <span key={j} className={tone[t]}>
                              {text}
                            </span>
                          ))}
                        </span>
                      </span>
                    ))}
                  </code>
                </pre>
              </div>

              <div
                className="panel rise relative ml-auto mt-[-0.5rem] w-full -rotate-1 border-edge sm:-mt-2 sm:w-[78%] sm:translate-y-2"
                style={{ "--d": "420ms" } as React.CSSProperties}
              >
                <div className="panel-bar flex items-center justify-between px-4 py-2.5">
                  <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <span aria-hidden="true" className="size-2.5 rounded-full bg-ok" />
                    Output
                  </span>
                  <span className="text-xs font-semibold text-ok">Succeeded</span>
                </div>
                <pre
                  tabIndex={0}
                  aria-label="Example output"
                  className="overflow-x-auto p-4 font-mono text-sm leading-7 text-ink"
                >
                  {SAMPLE_OUTPUT.split("\n").map((l, i) => (
                    <span key={l} className="print block" style={{ "--d": `${900 + i * 280}ms` } as React.CSSProperties}>
                      {l}
                    </span>
                  ))}
                  <span aria-hidden="true" className="blink inline-block h-[1em] w-2 translate-y-0.5 bg-amber" />
                </pre>
              </div>
            </div>
          </figure>
        </section>
      </div>

      <section aria-labelledby="langs" className="border-y border-line bg-surface">
        <div className="shell py-10">
          <h2 id="langs" className="text-sm font-semibold text-muted">
            Supported languages
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {LANGUAGE_IDS.map((id) => (
              <li
                key={id}
                className="flex items-center gap-3 rounded-lg border border-line bg-raised px-3 py-2.5 shadow-[0_1px_0_rgb(255_255_255/0.04)_inset,0_6px_12px_-8px_rgb(0_0_0/0.8)]"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-ink">
                  <Image src={LANGUAGES[id].logoPath} alt="" width={22} height={22} className="size-[22px] object-contain" />
                </span>
                <span className="font-mono text-sm text-ink">{LANGUAGES[id].label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="shell py-16 lg:py-24">
        <h2 className="display max-w-xl text-3xl text-ink sm:text-4xl">
          What happens when you press Run
        </h2>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className={`panel relative p-6 ${i % 2 ? "lg:translate-y-6" : ""}`}
            >
              <span
                aria-hidden="true"
                className="display pointer-events-none absolute right-4 top-3 select-none text-6xl text-amber/25"
              >
                {i + 1}
              </span>
              <span className="sr-only">Step {i + 1}: </span>
              <h3 className="relative pr-14 font-semibold text-ink">{step.title}</h3>
              <p className="relative mt-2 leading-7 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="shell pb-16 lg:pb-24">
        <div className="relative overflow-hidden rounded-2xl bg-amber text-bench shadow-[0_30px_60px_-30px_rgb(230_162_60/0.5)]">
          <div className="tape h-2 opacity-70" aria-hidden="true" />
          <div className="flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center lg:p-12">
            <div>
              <h2 className="display text-3xl sm:text-4xl">Pick up a language and try it.</h2>
              <p className="mt-3 max-w-md text-lg leading-8">
                Create an account, open the editor and press Run.
              </p>
            </div>
            <Link
              href="/sign-in"
              className="btn bg-bench px-6 text-ink shadow-[0_3px_0_#000] hover:bg-surface active:translate-y-0.5 active:shadow-none"
            >
              Sign in to run code
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
