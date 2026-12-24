import Link from "next/link";
import Brand from "@/components/Brand";
import { LANGUAGES, LANGUAGE_IDS } from "@/lib/languages";
import { MAX_CODE_CHARS, PROVIDER_TIMEOUT_MS } from "@/lib/execution/config";

const languageNames = LANGUAGE_IDS.map((id) => LANGUAGES[id].label);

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

export default function Landing() {
  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b border-line">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <Brand />
          <Link href="/sign-in" className="btn btn-secondary">
            Sign in
          </Link>
        </div>
      </header>

      <section className="shell grid gap-12 py-12 lg:grid-cols-12 lg:gap-8 lg:py-20">
        <div className="min-w-0 lg:col-span-5">
          <h1 className="display text-4xl text-ink sm:text-5xl lg:text-6xl">
            Run code in {LANGUAGE_IDS.length} languages from your browser.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-muted">
            Write a program in the editor, run it on a remote runner and read the output. Every
            run is saved to your history. You need an account to run code.
          </p>
          <Link href="/sign-in" className="btn btn-primary mt-8">
            Sign in to run code
          </Link>

          <h2 className="mt-12 text-sm font-semibold text-muted">Supported languages</h2>
          <p className="mt-2 font-mono text-sm leading-7 text-ink">{languageNames.join(", ")}</p>
        </div>

        <figure className="min-w-0 lg:col-span-7">
          <figcaption className="mb-2 text-sm text-muted">
            Example: a JavaScript program and what it prints
          </figcaption>
          <div className="rounded border border-line bg-surface">
            <pre
              tabIndex={0}
              aria-label="Example program"
              className="overflow-x-auto p-4 font-mono text-sm leading-7 text-ink"
            >
              <code>
                <span className="text-amber">const</span> words = [
                <span className="text-ok">&quot;amber&quot;</span>,{" "}
                <span className="text-ok">&quot;bench&quot;</span>,{" "}
                <span className="text-ok">&quot;chisel&quot;</span>];
                {"\n"}
                <span className="text-amber">for</span> (<span className="text-amber">const</span>{" "}
                word <span className="text-amber">of</span> words) {"{"}
                {"\n"}
                {"  "}console.log(word.toUpperCase(), word.length);
                {"\n"}
                {"}"}
              </code>
            </pre>
            <div className="border-t border-line p-4">
              <p className="text-sm font-semibold text-muted">Output</p>
              <pre
                tabIndex={0}
                aria-label="Example output"
                className="mt-2 overflow-x-auto font-mono text-sm leading-7 text-ink"
              >
                {SAMPLE_OUTPUT}
              </pre>
            </div>
          </div>
        </figure>
      </section>

      <section className="border-t border-line">
        <div className="shell grid gap-8 py-12 lg:grid-cols-12 lg:gap-8 lg:py-16">
          <h2 className="display text-2xl text-ink sm:text-3xl lg:col-span-5">
            What happens when you press Run
          </h2>
          <ol className="divide-y divide-line border-y border-line lg:col-span-7">
            {STEPS.map((step, i) => (
              <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-4 py-5">
                <span className="font-mono text-sm text-amber">{i + 1}</span>
                <div>
                  <h3 className="font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1 leading-7 text-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
