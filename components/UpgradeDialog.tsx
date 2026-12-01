"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { getProFeature } from "../lib/plans";
import { UPGRADE_URL } from "../lib/license-public-key";
import ProBadge from "./ProBadge";

interface UpgradeDialogProps {
  open: boolean;
  featureId: string;
  onClose: () => void;
}

export default function UpgradeDialog({ open, featureId, onClose }: UpgradeDialogProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const feature = getProFeature(featureId);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !feature) return null;

  const upgradeHref = `${UPGRADE_URL}?from=alimxl&feature=${encodeURIComponent(feature.id)}`;

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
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

        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={upgradeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            style={{ background: "linear-gradient(135deg, #0f766e 0%, #15803d 55%, #ca8a04 100%)" }}
          >
            <span aria-hidden="true">★</span>
            Upgrade to Pro
          </a>

          <Link
            href="/settings"
            onClick={onClose}
            className="inline-flex items-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            লাইসেন্স সেটিংস
          </Link>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex items-center rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
