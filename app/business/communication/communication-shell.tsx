"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";

const subscribe = () => () => {};
const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

export default function CommunicationShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const isHub = !pathname || pathname === "/business/communication";

  return (
    <div className="min-h-dvh" style={{ background: "#EAF6EE" }}>
      <header
        style={{
          background: "linear-gradient(90deg,#003A14 0%,#006228 55%,#00842B 100%)",
          borderBottom: "3px solid #F5B800",
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2.5">
          <Link
            href={isHub ? "/business" : "/business/communication"}
            className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-semibold hover:bg-white/20"
            style={tone("#FFFFFF")}
          >
            {isHub ? "← ALIMXL Business" : "← যোগাযোগ"}
          </Link>
          <div
            className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-black"
            style={{ background: "#FFD23F", ...tone("#1A3A00") }}
          >
            CM
          </div>
          <div>
            <div className="text-lg font-extrabold leading-tight" style={tone("#FFFFFF")}>
              ALIMXL Communication
            </div>
            <div className="text-[11px] font-semibold tracking-[0.18em]" style={tone("#BFE8CC")}>
              SMS, WHATSAPP &amp; EMAIL HAND-OFF
            </div>
          </div>
        </div>
      </header>
      {mounted ? children : null}
    </div>
  );
}
