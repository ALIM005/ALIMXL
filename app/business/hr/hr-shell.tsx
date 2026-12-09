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
        <div
          className="px-4 py-2"
          style={{
            background: "linear-gradient(90deg,#003A14 0%,#006228 55%,#00842B 100%)",
            borderBottom: "3px solid #F5B800",
          }}
        >
          <Link
            href="/business/hr"
            className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-semibold hover:bg-white/20"
            style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" }}
          >
            ← HR ম্যানেজমেন্ট
          </Link>
        </div>
      )}
      {isHub || mounted ? children : null}
    </>
  );
}
