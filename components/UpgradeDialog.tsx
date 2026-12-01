"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getProFeature } from "../lib/plans";
import { activateLicense } from "../lib/license";
import { UPGRADE_URL } from "../lib/license-public-key";
import { useSessionUser } from "../lib/use-session";
import ProBadge from "./ProBadge";

interface UpgradeDialogProps {
  open: boolean;
  featureId: string;
  onClose: () => void;
}

const TRIAL_ERRORS: Record<string, string> = {
  "trial-used": "Your free month has already been used on this account. Upgrade to Pro to continue.",
  "sign-in-required": "Please sign in again, then retry.",
  "not-configured": "The free trial is not available yet. Please try again later.",
  "storage-not-ready": "The free trial is not available yet. Please try again later.",
};

export default function UpgradeDialog({ open, featureId, onClose }: UpgradeDialogProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const feature = getProFeature(featureId);
  const user = useSessionUser(open);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const close = useCallback(() => {
    setNotice(null);
    setBusy(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open || !feature) return null;

  const upgradeHref = `${UPGRADE_URL}?from=alimxl&feature=${encodeURIComponent(feature.id)}`;
  const signInHref = `/login?next=${encodeURIComponent(pathname || "/")}`;
  const started = notice?.ok === true;

  async function startTrial() {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/license/trial", { method: "POST", cache: "no-store" });
      const data: { ok?: boolean; code?: string; error?: string } = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok || !data.code) {
        setNotice({ ok: false, text: TRIAL_ERRORS[data.error ?? ""] ?? "Could not start the free trial. Check your internet connection and try again." });
        return;
      }
      const result = await activateLicense(data.code);
      if (result.status === "valid") {
        setNotice({ ok: true, text: "Your free month has started. All Pro tools are unlocked on this device." });
      } else {
        setNotice({ ok: false, text: "The trial code could not be saved on this device. Please try again." });
      }
    } catch {
      setNotice({ ok: false, text: "Could not reach the server. Check your internet connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  const gradient = { background: "linear-gradient(135deg, #0f766e 0%, #15803d 55%, #ca8a04 100%)" };
  const primaryClass =
    "inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-60";
  const secondaryClass =
    "inline-flex items-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50";

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="alimxl-upgrade-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-2xl"
      >
        <div className="flex items-center gap-2">
          <ProBadge />
          <h2 id="alimxl-upgrade-title" className="text-lg font-semibold">
            {feature.lockTitle}
          </h2>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-600">{feature.description}</p>
        <p className="mt-2 text-sm leading-6">{feature.lockMessage}</p>

        {notice && (
          <p role={notice.ok ? "status" : "alert"} className={`mt-3 text-sm font-medium ${notice.ok ? "text-emerald-700" : "text-rose-700"}`}>
            {notice.text}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          {started ? null : user === undefined ? (
            <button type="button" disabled className={primaryClass} style={gradient}>
              Checking account…
            </button>
          ) : user === null ? (
            <Link href={signInHref} onClick={close} className={primaryClass} style={gradient}>
              <span aria-hidden="true">★</span>
              Sign in to start your free month
            </Link>
          ) : (
            <button type="button" onClick={() => void startTrial()} disabled={busy} className={primaryClass} style={gradient}>
              <span aria-hidden="true">★</span>
              {busy ? "Starting…" : "Start 30-day free trial"}
            </button>
          )}

          {!started && (
            <a href={upgradeHref} target="_blank" rel="noopener noreferrer" className={secondaryClass}>
              Upgrade to Pro
            </a>
          )}

          <Link href="/settings" onClick={close} className={secondaryClass}>
            লাইসেন্স সেটিংস
          </Link>

          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="inline-flex items-center rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            {started ? "Done" : "বন্ধ করুন"}
          </button>
        </div>
      </div>
    </div>
  );
}
