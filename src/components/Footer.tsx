import Link from "next/link";

function Footer() {
  return (
    <footer className="mt-auto border-t-[3px] border-ink">
      <div className="shell flex flex-col gap-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>&copy; {new Date().getFullYear()} Multi-Language Code Runner</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-ink">
            Terms
          </Link>
          <a
            href="https://github.com/KedarGhadyalji/Multi-Language-Code-Runner"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-ink"
          >
            Source code on GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
