"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { SIGNUPS_CLOSED_MESSAGE } from "@/lib/signups";

// Stays until closed, so nobody misses it by reading slowly.
export default function SignupsClosedToast() {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  return (
    <div
      role="status"
      className="panel rise fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-start gap-3 p-4"
    >
      <p className="text-sm leading-6 text-ink">
        {SIGNUPS_CLOSED_MESSAGE} If you already have an account, you can still sign in.{" "}
        <Link href="/demo" className="font-semibold text-accent underline">
          Watch the demo
        </Link>
      </p>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close this message"
        className="btn btn-secondary px-3"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
