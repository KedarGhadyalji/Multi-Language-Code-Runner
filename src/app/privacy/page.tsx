import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { MAX_SAVED_RUNS } from "@/lib/historyLimit";

export const metadata: Metadata = {
  title: "Privacy - Multi-Language Code Runner",
  description: "What Multi-Language Code Runner stores about you and who receives your code.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="25 December 2026">
      <p className="text-muted">
        This page describes, in plain language, what Multi-Language Code Runner does with your
        data. It is written from how the app actually works. It is not legal advice, and it has
        not been reviewed by a lawyer.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Your account.</strong> Sign-in is handled by Clerk, which holds your name,
          email address and profile picture. We do not copy them into our own database.
        </li>
        <li>
          <strong>Your runs.</strong> Each time you press Run we save the language, your code, the
          output or error message, and the time. This is your run history.
        </li>
        <li>
          <strong>Usage counters.</strong> To enforce run limits we count your runs per minute and
          per day against your user ID. Expired counters are deleted automatically once a day.
        </li>
      </ul>

      <h2>Who receives your code</h2>
      <p>
        When you run code, it is sent from our server to a third-party code execution service
        (JDoodle or OnlineCompiler.io, whichever this site is set up to use). That service
        receives your code and the language. We do not send it your name, email or user ID. What
        it does with the code is covered by its own privacy policy.
      </p>
      <p>
        Because your code and its output are stored and sent to a third party, do not put
        passwords, API keys or other secrets in your programs.
      </p>

      <h2>What stays in your browser</h2>
      <p>
        The editor remembers your draft for each language, your selected language, your theme and
        your font size in your browser&apos;s local storage. This never leaves your device. Clerk
        also sets the cookies it needs to keep you signed in.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your latest {MAX_SAVED_RUNS} runs, or fewer if they are very large. Older runs are
        deleted automatically when new ones are saved, and you can download or delete your runs
        from the History page. When your Clerk account is deleted, we receive a notice from Clerk and delete all of
        your runs.
      </p>

      <h2>What we do not do</h2>
      <p>
        There are no advertising or analytics scripts in this app, and we do not sell your data.
        Like any web host, the service that hosts this site may keep ordinary server logs of
        requests.
      </p>

      <h2>Questions</h2>
      <p>
        This is an open source project. You can ask a question or report a problem by opening an
        issue on{" "}
        <a
          href="https://github.com/KedarGhadyalji/Multi-Language-Code-Runner/issues"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        .
      </p>
    </LegalPage>
  );
}
