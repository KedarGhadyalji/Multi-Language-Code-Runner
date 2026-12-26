const ISSUES_URL = "https://github.com/KedarGhadyalji/Multi-Language-Code-Runner/issues";

// Who to write to about personal data. Set NEXT_PUBLIC_PRIVACY_EMAIL to show an address;
// without one, people are sent to GitHub, which is public.
export default function PrivacyContact() {
  const email = process.env.NEXT_PUBLIC_PRIVACY_EMAIL?.trim();

  if (email) {
    return (
      <p>
        Write to <a href={`mailto:${email}`}>{email}</a> from the email address on your account.
      </p>
    );
  }
  return (
    <p>
      Open an issue on{" "}
      <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
        GitHub
      </a>
      . Issues are public, so do not include personal details.
    </p>
  );
}
