"use client";

import { MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import React from "react";

// A short fade when the page changes, done in CSS so server-rendered pages are visible straight away. MotionConfig makes every animation in the app respect
// the visitor's "reduce motion" setting.
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <MotionConfig reducedMotion="user">
      <div key={pathname} className="fade-in w-full flex-1 flex flex-col">
        {children}
      </div>
    </MotionConfig>
  );
}
