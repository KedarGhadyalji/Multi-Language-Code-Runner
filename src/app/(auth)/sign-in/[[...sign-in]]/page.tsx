"use client";

import { SignIn } from "@clerk/nextjs";
import { motion } from "framer-motion";
import Image from "next/image";
import Brand from "@/components/Brand";
import { useRef } from "react";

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

export default function SignInPage() {
  const constraintsRef = useRef(null);

  return (
    <div
      ref={constraintsRef}
      className="lamp relative flex min-h-160 flex-1 flex-col items-center justify-center overflow-hidden p-4 sm:p-6"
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
          <div className="h-full w-full rounded border border-line bg-ink p-3">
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

      <div className="relative z-40 flex w-full max-w-md flex-col items-center">
        <div className="mb-6">
          <Brand />
        </div>

        <div className="w-full">
          <SignIn
            appearance={{
              variables: {
                colorPrimary: "#e6a23c",
                colorPrimaryForeground: "#1a1713",
                colorBackground: "#221e19",
                colorForeground: "#ebe6dc",
                colorMutedForeground: "#a8a094",
                colorInput: "#1a1713",
                colorInputForeground: "#ebe6dc",
                colorBorder: "#70685a",
                colorNeutral: "#ebe6dc",
                colorDanger: "#ef8a73",
                borderRadius: "0.25rem",
                fontFamily: "var(--font-archivo), system-ui, sans-serif",
              },
              elements: {
                rootBox: "w-full",
                card: "w-full border border-line shadow-none",
              },
            }}
          />
        </div>
      </div>
    </div>
  );
}
