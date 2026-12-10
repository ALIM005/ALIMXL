"use client";

import { useEffect, useState } from "react";
import { Badge, PageHead, btnGhost, btnPrimary } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { LAST_BACKUP_KEY } from "../lib";

interface Check {
  id: string;
  title: string;
  kind: Kind;
  detail: string;
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");

export default function ChecklistPage() {
  const [checks, setChecks] = useState<Check[]>([]);
  const [tick, setTick] = useState(0);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    let on = true;
    (async () => {
      const out: Check[] = [];
      const secure = window.location.protocol === "https:" || window.location.hostname === "localhost";
      out.push({ id: "https", title: "Secure connection (HTTPS)", kind: secure ? "ok" : "bad", detail: secure ? "This page is served over an encrypted connection." : "This page is not on HTTPS. Do not enter business data." });

      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.ok) {
          const json = (await res.json()) as Record<string, unknown>;
          const u = (json.user && typeof json.user === "object" ? json.user : json) as Record<string, unknown>;
          const who = [str(u.name), str(u.email), str(u.role)].filter(Boolean).join(" - ");
          out.push({ id: "session", title: "Signed-in session", kind: "ok", detail: who ? `Signed in as ${who}.` : "A valid session was found." });
        } else {
          out.push({ id: "session", title: "Signed-in session", kind: "warn", detail: "No active session was found. Sign in again if pages ask for it." });
        }
      } catch {
        out.push({ id: "session", title: "Signed-in session", kind: "warn", detail: "The session check could not be completed." });
      }

      let isPersisted: boolean | null = null;
      try {
        isPersisted = navigator.storage?.persisted ? await navigator.storage.persisted() : null;
      } catch {
        isPersisted = null;
      }
      out.push({
        id: "persist",
        title: "Protected browser storage",
        kind: isPersisted ? "ok" : "warn",
        detail: isPersisted ? "The browser will not clear your business data automatically." : "The browser may clear stored data when disk space is low. Request protection below and keep backups.",
      });

      try {
        const est = await navigator.storage?.estimate?.();
        if (est && est.usage !== undefined && est.quota) {
          const pct = (est.usage / est.quota) * 100;
          out.push({ id: "usage", title: "Browser storage in use", kind: pct > 80 ? "bad" : pct > 50 ? "warn" : "ok", detail: `${(est.usage / 1048576).toFixed(1)} MB used of ${(est.quota / 1048576).toFixed(0)} MB (${pct.toFixed(1)}%).` });
        }
      } catch {
        /* estimate unavailable */
      }

      const last = localStorage.getItem(LAST_BACKUP_KEY);
      const days = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86400000) : null;
      out.push({
        id: "backup",
        title: "Recent backup",
        kind: days === null ? "bad" : days > 7 ? "warn" : "ok",
        detail: days === null ? "No backup has been taken from this browser. Open Backup & Restore." : days === 0 ? "Last backup: today." : `Last backup: ${days} day${days === 1 ? "" : "s"} ago.`,
      });

      if (on) {
        setChecks(out);
        setPersisted(isPersisted);
      }
    })();
    return () => {
      on = false;
    };
  }, [tick]);

  const request = async () => {
    try {
      const granted = await navigator.storage.persist();
      window.alert(granted ? "Storage is now protected." : "The browser declined. Installing the app or bookmarking the site can help.");
    } catch {
      window.alert("This browser does not support the request.");
    }
    setTick((t) => t + 1);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <PageHead title="Security Checklist" desc="Live checks of this browser and session. Re-run after you fix something." right={<button className={btnGhost} onClick={() => setTick((t) => t + 1)}>Re-check</button>} />
      <div className="space-y-3">
        {checks.map((c) => (
          <div key={c.id} className="flex items-start gap-3 rounded-2xl border border-[#CFE5D5] bg-white p-4">
            <Badge kind={c.kind}>{c.kind === "ok" ? "OK" : c.kind === "warn" ? "Check" : "Fix"}</Badge>
            <div>
              <p className="font-bold text-[#0B2E17]">{c.title}</p>
              <p className="text-sm text-[#4B6355]">{c.detail}</p>
            </div>
          </div>
        ))}
        {checks.length === 0 && <p className="text-sm text-[#4B6355]">Checking...</p>}
      </div>
      {persisted === false && <div className="mt-4"><button className={btnPrimary} onClick={request}>Protect browser storage</button></div>}
    </main>
  );
}
