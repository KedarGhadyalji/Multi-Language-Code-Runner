"use client";

import Link from "next/link";
import { History } from "lucide-react";
import Brand from "@/components/Brand";
import HeaderProfileBtn from "./HeaderProfileBtn";

function Header() {
  return (
    <header className="border-b border-line">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Brand />
        <nav aria-label="Main" className="flex items-center gap-4">
          <Link href="/history" className="btn btn-secondary">
            <History className="size-4" aria-hidden="true" />
            History
          </Link>
          <HeaderProfileBtn />
        </nav>
      </div>
    </header>
  );
}

export default Header;
