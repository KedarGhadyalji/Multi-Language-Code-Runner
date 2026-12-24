"use client";

import { MotionConfig, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import React from "react";

// A short fade when the page changes. MotionConfig makes every animation in the app respect
// the visitor's "reduce motion" setting.
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
        className="w-full flex-1 flex flex-col"
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
