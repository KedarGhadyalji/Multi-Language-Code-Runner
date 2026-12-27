"use client";

import { SignIn } from "@clerk/nextjs";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import Brand from "@/components/Brand";
import { useRef, useState } from "react";
import { useColorMode } from "@/hooks/useColorMode";
import SignupsClosedToast from "@/components/SignupsClosedToast";
import { SIGNUPS_OPEN } from "@/lib/signups";

// The ten language logos, scattered around the form. Each one can be dragged.
const ALL_STICKERS = [
  {
    src: "/typescript.png",
    alt: "TypeScript",
    className: "top-[8%] left-[4%] size-20 md:size-24",
    rotate: "-15deg",
  },
  {
    src: "/javascript.png",
    alt: "JavaScript",
    className: "top-[32%] left-[18%] size-18 md:size-22",
    rotate: "12deg",
  },
  {
    src: "/python.png",
    alt: "Python",
    className: "top-[16%] right-[8%] size-22 md:size-26",
    rotate: "18deg",
  },
  {
    src: "/go.png",
    alt: "Go",
    className: "bottom-[10%] left-[17%] size-24 md:size-28",
    rotate: "-8deg",
  },
  {
    src: "/rust.png",
    alt: "Rust",
    className: "bottom-[16%] right-[8%] size-22 md:size-26",
    rotate: "-12deg",
  },
  {
    src: "/cpp.png",
    alt: "C++",
    className: "bottom-[42%] right-[22%] size-18 md:size-22",
    rotate: "14deg",
  },
  {
    src: "/java.png",
    alt: "Java",
    className: "top-[6%] left-[25%] size-18 md:size-22",
    rotate: "-10deg",
  },
  {
    src: "/csharp.png",
    alt: "C#",
    className: "top-[6%] right-[26%] size-18 md:size-22",
    rotate: "6deg",
  },
  {
    src: "/swift.png",
    alt: "Swift",
    className: "bottom-[6%] right-[28%] size-18 md:size-22",
    rotate: "11deg",
  },
  {
    src: "/ruby.png",
    alt: "Ruby Accent",
    className: "top-[58%] left-[9%] size-16 md:size-18",
    rotate: "25deg",
  },
];

// Clerk needs real color values, so the two palettes from globals.css are repeated here.
const CLERK_COLORS = {
  light: {
    colorPrimary: "#c4301b",
    colorPrimaryForeground: "#fffdf8",
    colorBackground: "#fffdf8",
    colorForeground: "#1b1a17",
    colorMutedForeground: "#5a5346",
    colorInput: "#fffdf8",
    colorInputForeground: "#1b1a17",
    colorBorder: "#857b69",
    colorNeutral: "#1b1a17",
    colorDanger: "#b3261e",
  },
  dark: {
    colorPrimary: "#ff6a52",
    colorPrimaryForeground: "#141311",
    colorBackground: "#1d1b18",
    colorForeground: "#f1ebdd",
    colorMutedForeground: "#b0a898",
    colorInput: "#141311",
    colorInputForeground: "#f1ebdd",
    colorBorder: "#7d7568",
    colorNeutral: "#f1ebdd",
    colorDanger: "#ff8f7e",
  },
} as const;

export default function SignInPage() {
  const constraintsRef = useRef(null);
  const [showClosed, setShowClosed] = useState(false);
  const mode = useColorMode();

  return (
    <div
      ref={constraintsRef}
      className="halftone relative flex min-h-160 flex-1 flex-col items-center justify-center overflow-hidden p-4 sm:p-6"
    >
      {ALL_STICKERS.map((sticker) => (
        <motion.div
          key={sticker.alt}
          className={`absolute z-20 hidden cursor-grab active:cursor-grabbing sm:block ${sticker.className}`}
          style={{ rotate: sticker.rotate }}
          drag
          dragConstraints={constraintsRef}
          dragElastic={0.2}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="h-full w-full rounded border-[1.5px] border-ink bg-[#fffdf8] p-3 shadow-[4px_4px_0_var(--c-shadow)]">
            <Image
              src={sticker.src}
              alt={sticker.alt}
              width={96}
              height={96}
              className="pointer-events-none h-full w-full select-none object-contain"
              priority
            />
          </div>
        </motion.div>
      ))}

      {/* The same width as Clerk's box (25rem), so the title, the box and the notes under it share one centre line. */}
      <div className="relative z-40 flex w-full max-w-100 flex-col items-center">
        <div className="mb-6 flex justify-center text-center">
          <Brand />
        </div>

        <SignIn
          withSignUp={SIGNUPS_OPEN ? undefined : false}
          appearance={{
            variables: {
              ...CLERK_COLORS[mode],
              borderRadius: "0.375rem",
              fontFamily: "var(--font-archivo), system-ui, sans-serif",
            },
            // Style objects, not class names: Clerk's own styles win over Tailwind's classes.
            elements: {
              rootBox: { width: "100%", display: "flex", justifyContent: "center" },
              cardBox: {
                width: "100%",
                maxWidth: "100%",
                border: "1.5px solid var(--c-ink)",
                boxShadow: "6px 6px 0 var(--c-shadow)",
              },
              headerTitle: { textWrap: "balance" },
              // While sign-ups are closed, the "Sign up" line below takes the place of Clerk's.
              ...(SIGNUPS_OPEN ? {} : { footerAction: { display: "none" } }),
            },
          }}
        />

        {!SIGNUPS_OPEN && (
          <p className="mt-5 w-full rounded bg-surface px-3 py-2 text-center text-sm text-ink">
            Don&apos;t have an account?{" "}
            <button type="button" onClick={() => setShowClosed(true)} className="cursor-pointer font-semibold text-accent underline">
              Sign up
            </button>
          </p>
        )}

        <p className="mt-2 w-full rounded bg-surface px-3 py-2 text-center text-sm text-muted">
          {SIGNUPS_OPEN ? "By signing up you agree to the" : "By using the app you agree to the"}{" "}
          <Link href="/terms" className="text-accent underline">
            Terms
          </Link>
          {SIGNUPS_OPEN && " and confirm that you are 18 or older"}. The{" "}
          <Link href="/privacy" className="text-accent underline">
            Privacy page
          </Link>{" "}
          explains how your data is used.
        </p>
      </div>

      <SignupsClosedToast open={showClosed} onClose={() => setShowClosed(false)} />
    </div>
  );
}
