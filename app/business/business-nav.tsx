"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const pill =
  "flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur transition-colors hover:bg-slate-800";

export default function BusinessNav() {
  const pathname = usePathname();
  const isHub = pathname === "/business";
  return (
    <nav aria-label="Business navigation" className="fixed bottom-4 left-4 z-30 flex items-center gap-2 print:hidden">
      <Link href="/" className={pill}>
        <span>🏠</span>
        <span>হোম</span>
      </Link>
      {!isHub && (
        <Link href="/business" className={pill}>
          <span>←</span>
          <span>Business</span>
        </Link>
      )}
    </nav>
  );
}
