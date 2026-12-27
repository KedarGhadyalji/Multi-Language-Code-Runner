import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import PrivacyContact from "@/components/PrivacyContact";
import { MAX_SAVED_RUNS } from "@/lib/historyLimit";

export const metadata: Metadata = {
  title: "Privacy - Multi-Language Code Runner",
  description: "What Multi-Language Code Runner stores about you and who receives your code.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="26 December 2026">
      <p className="text-muted">
        This page describes, in plain language, what Multi-Language Code Runner does with your
        personal data. It is written from how the app actually works. It is not legal advice, and
        it has not been reviewed by a lawyer.
      </p>

      <h2>What we collect, and why</h2>
      <ul>
        <li>
          <strong>Your account:</strong> name, email address, profile picture and sign-in details,
          so that you can sign in and your runs stay yours. Clerk handles and stores these. We do
          not copy your name or email into our own database.
        </li>
        <li>
          <strong>Your runs:</strong> the language, your code, the output or error message and the
          time, so that we can run your code and show you your history. We store these with your
          account ID.
        </li>
        <li>
          <strong>Usage counters:</strong> how many runs you made in the current minute and day,
          with your account ID, to enforce the run limits.
        </li>
      </ul>
      <p>
        Please do not put personal information, passwords or API keys in your programs or their
        output.
      </p>

      <h2>Who else handles it</h2>
      <ul>
        <li>
          <strong>Clerk</strong> provides sign-in and holds your account.
        </li>
        <li>
          <strong>Convex</strong> is the database that holds your run history and usage counters.
        </li>
        <li>
          <strong>OnlineCompiler.io</strong> runs your code. Our server sends it your code and the
          language, and not your name, email or account ID. Its{" "}
          <a href="https://onlinecompiler.io/privacy" target="_blank" rel="noopener noreferrer">
            privacy policy
          </a>{" "}
          says that it keeps each run&apos;s code, output, errors and the sending IP address (our
          server&apos;s, not yours) for 365 days, on servers in the European Union.{" "}
          <strong>Deleting a run or your account here does not delete that copy.</strong>
        </li>
        <li>
          <strong>Vercel</strong> hosts this site. Your requests, including the code you run, pass
          through its servers, and it may keep request logs that include IP addresses.
        </li>
      </ul>
      <p>These services may store data outside your country.</p>

      <h2>What stays in your browser</h2>
      <p>
        The editor remembers your draft for each language, your selected language, your theme and
        your font size in your browser&apos;s local storage. The drafts stay on your device until
        you run them. Clerk also sets the cookies it needs to keep you signed in.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your latest {MAX_SAVED_RUNS} runs, or fewer if they are very large. Older runs are
        deleted when new ones are saved. When your account is deleted, we receive a notice from
        Clerk and delete your run history and your usage counters. Other expired counters are
        deleted once a day.
      </p>

      <h2>Your choices and rights</h2>
      <ul>
        <li>See, download or delete your runs on the History page.</li>
        <li>Change your name on the Profile page.</li>
        <li>
          Delete your account from the Profile page: open Password and security, then choose to
          delete the account. This also withdraws your consent to our use of your data.
        </li>
        <li>
          You can also ask us for a summary of your data, to correct or erase it, to name someone
          to act for you, or to look into a complaint. We aim to reply within 30 days.
        </li>
      </ul>
      <p>
        If you are in India and are not satisfied with our answer, you may complain to the Data
        Protection Board of India under the Digital Personal Data Protection Act, 2023.
      </p>

      <h2>Age</h2>
      <p>You must be 18 or older to create an account.</p>

      <h2>What we do not do</h2>
      <p>There are no advertising or analytics scripts in this app, and we do not sell your data.</p>

      <h2>Contact</h2>
      <PrivacyContact />
    </LegalPage>
  );
}
