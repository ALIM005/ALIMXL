"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";

const subscribe = () => () => {};

export default function HrShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const isHub = !pathname || pathname === "/business/hr";

  return (
    <>
      {!isHub && (
        <div className="border-b border-[#D9E6DC] bg-white px-4 py-2">
          <Link
            href="/business/hr"
            className="text-sm font-semibold hover:underline"
            style={{ color: "#006B2D", WebkitTextFillColor: "#006B2D" }}
          >
            ← HR ম্যানেজমেন্ট
          </Link>
        </div>
      )}
      {isHub || mounted ? children : null}
    </>
  );
}
