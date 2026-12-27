"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { X } from "lucide-react";
import { SIGNUPS_CLOSED_MESSAGE } from "@/lib/signups";

// Slides in from the right edge when a visitor tries to sign up, and slides back out when closed. The outer box is always on the page so that screen readers
// announce the message when it arrives.
export default function SignupsClosedToast({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <div role="status" className="pointer-events-none fixed top-4 right-4 left-4 z-50 flex justify-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ x: "120%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "120%", opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
            className="panel pointer-events-auto flex w-full max-w-sm items-start gap-3 p-4"
          >
            <p className="text-sm leading-6 text-ink">
              {SIGNUPS_CLOSED_MESSAGE} If you already have an account, you can still sign in. See how the application works,{" "}
              <Link href="/demo" className="font-semibold text-accent underline">
                Watch the demo
              </Link>
              .
            </p>
            <button type="button" onClick={onClose} aria-label="Close this message" className="btn btn-secondary px-3">
              <X className="size-4" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
