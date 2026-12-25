import Link from "next/link";

// The name, set in the display face, followed by a block cursor: the one detail that is
// specific to a thing you type code into.
export default function Brand() {
  return (
    <Link href="/" className="display block max-w-44 text-base leading-tight text-ink sm:max-w-none sm:text-lg">
      Multi-Language Code Runner
      <span
        aria-hidden="true"
        className="ml-2 inline-block h-[0.9em] w-2 bg-accent align-[-0.1em]"
      />
    </Link>
  );
}
