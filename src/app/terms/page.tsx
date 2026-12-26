import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms - Multi-Language Code Runner",
  description: "The rules for using Multi-Language Code Runner.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="26 December 2026">
      <p className="text-muted">
        These are the rules for using Multi-Language Code Runner. They are written in plain
        language and have not been reviewed by a lawyer.
      </p>

      <h2>Using the service</h2>
      <ul>
        <li>You need an account to run code, and you must be 18 or older to create one.</li>
        <li>
          Do not use the service to attack, scan or overload other systems, to mine cryptocurrency,
          to run malware, or for anything illegal.
        </li>
        <li>
          Do not try to get around the run limits, the size limits or the sign-in requirement.
        </li>
        <li>
          Do not put secrets, such as passwords or API keys, in your code. It is stored in your
          history and sent to a third-party service. See the{" "}
          <Link href="/privacy">privacy page</Link>.
        </li>
      </ul>

      <h2>Limits</h2>
      <p>
        Runs are limited per user and across the whole site, and each run has a size limit and a
        time limit. The limits can change, and a run can fail when the limit has been reached or
        when the third-party execution service is unavailable.
      </p>

      <h2>Your code</h2>
      <p>
        Your code stays yours. By running it you allow us to store it in your history and to send
        it to the execution service so it can be run.
      </p>

      <h2>No guarantees</h2>
      <p>
        The service is provided as it is, with no promise that it will always be available,
        correct or error free. We may change it, limit it or shut it down. We may suspend an
        account that breaks these rules. Do not rely on it for anything where a failed or lost run
        would cause harm.
      </p>

      <h2>The source code</h2>
      <p>
        The source code of this project is open source under the MIT License. See the{" "}
        <a
          href="https://github.com/KedarGhadyalji/Multi-Language-Code-Runner"
          target="_blank"
          rel="noopener noreferrer"
        >
          repository on GitHub
        </a>
        .
      </p>

      <h2>Questions</h2>
      <p>
        Open an issue on{" "}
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
