import Image from "next/image";
import Link from "next/link";
import Brand from "@/components/Brand";
import ModeToggle from "@/components/ModeToggle";
import { LANGUAGES, LANGUAGE_IDS } from "@/lib/languages";
import { MAX_CODE_CHARS, PROVIDER_TIMEOUT_MS } from "@/lib/execution/config";
import { MAX_SAVED_RUNS } from "@/lib/historyLimit";
import { SIGNUPS_OPEN } from "@/lib/signups";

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
    body: `Your latest ${MAX_SAVED_RUNS} runs are kept with their output. You can reopen any of them in the editor or delete it.`,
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

const tone = { k: "text-accent", s: "text-ok", "": "text-ink" } as const;

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export default function Landing() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="halftone overflow-hidden">
        <header>
          <div className="shell flex h-16 items-center justify-between gap-3">
            <Brand />
            <div className="flex items-center gap-3">
              <ModeToggle />
              <Link href="/sign-in" className="btn btn-secondary">
                Sign in
              </Link>
            </div>
          </div>
          <div className="header-rule" aria-hidden="true" />
        </header>

        <section className="shell grid gap-14 py-12 lg:grid-cols-12 lg:gap-10 lg:py-24">
          <div className="min-w-0 lg:col-span-6">
            <h1 className="display rise text-5xl text-ink sm:text-6xl lg:text-7xl">
              Run code in{" "}
              <span className="bg-[linear-gradient(transparent_60%,var(--c-slab)_60%,var(--c-slab)_90%,transparent_90%)] px-1 text-ink">
                {LANGUAGE_IDS.length} languages
              </span>{" "}
              from your browser.
            </h1>
            <p className="rise mt-7 max-w-md text-lg leading-8 text-muted" style={delay(120)}>
              Write a program in the editor, run it on a remote runner and read the output. Every
              run is saved to your history. You need an account to run code.
            </p>
            <div className="rise mt-9 flex flex-wrap gap-4" style={delay(240)}>
              <Link href="/sign-in" className="btn btn-primary">
                Sign in to run code
              </Link>
              <Link href="/demo" className="btn btn-secondary">
                Watch the demo
              </Link>
            </div>
          </div>

          <figure className="min-w-0 lg:col-span-6">
            <figcaption className="mb-4 text-sm text-muted">
              Example: a JavaScript program and what it prints
            </figcaption>
            <div className="relative pb-12">
              <div
                className="dark-scope panel rise border-ink shadow-[9px_9px_0_var(--c-slab)]"
                style={delay(200)}
              >
                <div className="panel-bar flex items-center gap-3 px-4 py-3">
                  <span aria-hidden="true" className="flex gap-1.5">
                    <span className="size-2.5 rounded-full bg-accent" />
                    <span className="size-2.5 rounded-full bg-edge" />
                    <span className="size-2.5 rounded-full bg-edge" />
                  </span>
                  <span className="rounded border border-line bg-bench px-2.5 py-1 font-mono text-xs text-ink">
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
                className="panel rise relative ml-auto -mt-2 w-full rotate-1 sm:w-[76%] sm:translate-y-3"
                style={delay(420)}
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
                    <span key={l} className="print block" style={delay(900 + i * 280)}>
                      {l}
                    </span>
                  ))}
                  <span aria-hidden="true" className="blink inline-block h-[1em] w-2 translate-y-0.5 bg-accent" />
                </pre>
              </div>
            </div>
          </figure>
        </section>
      </div>

      <section aria-labelledby="langs" className="border-y-[3px] border-ink bg-raised">
        <div className="shell py-10">
          <h2 id="langs" className="display text-2xl text-ink">
            Supported languagessize-5.5
          </h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {LANGUAGE_IDS.map((id, i) => (
              <li
                key={id}
                className={`flex items-center gap-3 rounded-md border-[1.5px] border-ink bg-surface px-3 py-2.5 shadow-[3px_3px_0_var(--c-shadow)] ${i % 2 ? "rotate-1" : "-rotate-1"}`}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded border border-line bg-[#fffdf8]">
                  <Image src={LANGUAGES[id].logoPath} alt="" width={22} height={22} className="size-5.5 object-contain" />
                </span>
                <span className="font-mono text-sm text-ink">{LANGUAGES[id].label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="shell py-16 lg:py-24">
        <h2 className="display max-w-xl text-4xl text-ink sm:text-5xl">
          What happens when you press Run
        </h2>
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className={`panel p-6 ${i % 2 ? "lg:translate-y-6" : ""}`}
            >
              <span aria-hidden="true" className="display block text-5xl text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="sr-only">Step {i + 1}: </span>
              <h3 className="mt-3 font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 leading-7 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="shell pb-16 lg:pb-24">
        <div className="relative overflow-hidden rounded-lg border-[1.5px] border-ink bg-accent text-on-accent shadow-[8px_8px_0_var(--c-shadow)]">
          <div className="tape h-3 opacity-60" aria-hidden="true" />
          <div className="flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center lg:p-12">
            <div>
              <h2 className="display text-4xl sm:text-5xl">Pick a language and try it.</h2>
              <p className="mt-3 max-w-md text-lg leading-8">
                {SIGNUPS_OPEN ? "Create an account" : "Sign in"}, open the editor and press Run.
              </p>
            </div>
            <Link href="/sign-in" className="btn btn-secondary px-6">
              Sign in to run code
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
