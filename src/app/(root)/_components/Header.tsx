"use client";

import Link from "next/link";
import { History } from "lucide-react";
import Brand from "@/components/Brand";
import ModeToggle from "@/components/ModeToggle";
import HeaderProfileBtn from "./HeaderProfileBtn";

function Header() {
  return (
    <header>
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Brand />
        <nav aria-label="Main" className="flex items-center gap-3 sm:gap-4">
          <ModeToggle />
          <Link href="/history" className="btn btn-secondary">
            <History className="size-4" aria-hidden="true" />
            History
          </Link>
          <HeaderProfileBtn />
        </nav>
      </div>
      <div className="header-rule" aria-hidden="true" />
    </header>
  );
}

export default Header;
