"use client";

import { useState } from "react";
import { activateLicense, removeLicense, readLicenseState } from "../lib/license";
import { UPGRADE_URL } from "../lib/license-public-key";
import { useLicense } from "../lib/use-license";

interface ProLicenseSectionProps {
  fieldClass: string;
  buttonClass: string;
}

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function ProLicenseSection({ fieldClass, buttonClass }: ProLicenseSectionProps) {
  const { state, ready, setState } = useLicense();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const notConfigured = state.status === "not-configured";
  const isPro = state.status === "valid";
  const expired = state.status === "expired";

  async function onActivate() {
    if (!code.trim() || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await activateLicense(code);
      if (result.status === "valid") {
        setState(result);
        setCode("");
        setMessage({ type: "success", text: "Pro license activated on this device." });
      } else if (result.status === "expired") {
        setMessage({ type: "error", text: "This license has already expired. Please renew on the company website." });
      } else if (result.status === "not-configured") {
        setMessage({ type: "error", text: "License verification is not configured in this build." });
      } else {
        setMessage({ type: "error", text: "This license code is not valid. Check that you pasted the whole code." });
      }
    } finally {
      setBusy(false);
    }
  }

  async function onRemove() {
    removeLicense();
    setState(await readLicenseState());
    setMessage({ type: "success", text: "License removed. This device is back on the Free edition." });
  }

  return (
    <div className="space-y-6">
      <div
        className="rounded-xl border p-4"
        style={{ borderColor: "var(--ax-border)" }}
        role="status"
        aria-live="polite"
      >
        <p className="text-xs font-semibold uppercase tracking-wide">Current edition</p>

        {!ready ? (
          <p className="ax-settings-muted mt-2 text-sm">Checking license…</p>
        ) : isPro && state.expiresAt ? (
          <>
            <p className="mt-2 text-lg font-semibold">Pro</p>
            <p className="ax-settings-muted mt-1 text-sm leading-6">
              Active until {formatDate(state.expiresAt)}
              {typeof state.daysLeft === "number" ? ` (${state.daysLeft} day${state.daysLeft === 1 ? "" : "s"} left)` : ""}.
              {state.payload ? ` Licensed to ${state.payload.email}.` : ""}
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-lg font-semibold">Free Local Edition</p>
            <p className="ax-settings-muted mt-1 text-sm leading-6">
              {expired && state.expiresAt
                ? `Your Pro license expired on ${formatDate(state.expiresAt)}. Your files are untouched; renew to unlock Pro again.`
                : "No account is needed for the Free edition."}
            </p>
          </>
        )}
      </div>

      {notConfigured && (
        <p className="ax-settings-muted text-sm leading-6">
          License verification is not configured in this build yet, so Pro codes cannot be activated.
        </p>
      )}

      <div>
        <h3 className="text-sm font-semibold">Activate a Pro license</h3>
        <p className="ax-settings-muted mt-2 text-xs leading-6">
          After your payment is approved on the company website you receive a license code. Paste it here.
          It is checked on this device without internet.
        </p>

        <textarea
          aria-label="Pro license code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          rows={4}
          spellCheck={false}
          autoComplete="off"
          placeholder="ALX1.…"
          className={`${fieldClass} mt-3 font-mono`}
          disabled={busy || notConfigured}
        />

        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            className={buttonClass}
            onClick={onActivate}
            disabled={busy || notConfigured || !code.trim()}
          >
            {busy ? "Checking…" : "Activate license"}
          </button>

          <a
            href={`${UPGRADE_URL}?from=alimxl`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            style={{ background: "linear-gradient(135deg, #0f766e 0%, #15803d 55%, #ca8a04 100%)" }}
          >
            <span aria-hidden="true">★</span>
            {isPro || expired ? "Renew Pro" : "Upgrade to Pro"}
            <span aria-hidden="true">→</span>
          </a>

          {state.hasCode && (
            <button type="button" className={buttonClass} onClick={onRemove}>
              Remove license from this device
            </button>
          )}
        </div>
        <p className="ax-settings-muted mt-3 text-xs leading-6">
          Opens our website in your browser. Choose a plan, talk to us, and after we confirm your payment you
          will get a license code to paste above.
        </p>
        {message && (
          <p
            role={message.type === "error" ? "alert" : "status"}
            className="mt-3 text-sm font-medium"
          >
            {message.text}
          </p>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold">How the license works</h3>
        <p className="ax-settings-muted mt-2 text-xs leading-6">
          A Pro license lasts for its full term and then ends automatically; the Free edition continues to
          work. Your workbooks and photo projects stay on this device and are never deleted when a license
          ends. Buying and renewing happen on the company website, which needs an internet connection.
        </p>
        <p className="ax-settings-muted mt-2 text-xs leading-6">
          The license code is stored in this browser only. This app does not send it anywhere.
        </p>
      </div>
    </div>
  );
}
