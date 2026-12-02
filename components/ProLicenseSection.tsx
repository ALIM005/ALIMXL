"use client";

import { useEffect, useState } from "react";
import { activateLicense, removeLicense, readLicenseState } from "../lib/license";
import { UPGRADE_URL } from "../lib/license-public-key";
import { useLicense } from "../lib/use-license";
import { syncLicense } from "../lib/license-sync";
import { EXPIRY_WARNING_DAYS } from "../lib/use-plan";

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

export default function ProLicenseSection({ fieldClass }: ProLicenseSectionProps) {
  const { state, ready, setState } = useLicense();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const notConfigured = state.status === "not-configured";
  const isPro = state.status === "valid";
  const expired = state.status === "expired";
  const isTrial = state.trial === true;
  const endingSoon = isPro && typeof state.daysLeft === "number" && state.daysLeft <= EXPIRY_WARNING_DAYS;

  async function onActivate(incoming?: string) {
    const value = (incoming ?? code).trim();
    if (!value || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await activateLicense(value);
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
    if (!window.confirm("Remove the Pro license from this device?")) return;
    removeLicense();
    setState(await readLicenseState());
    setMessage({ type: "success", text: "License removed. This device is back on the Free edition." });
  }

  async function onSync() {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const outcome = await syncLicense();
      if (outcome === "activated") {
        setState(await readLicenseState());
        setMessage({ type: "success", text: "Your paid Pro license was found and activated on this device." });
      } else if (outcome === "revoked") {
        setState(await readLicenseState());
        setMessage({ type: "error", text: "This account's Pro license has been stopped. Contact us if this is a mistake." });
      } else if (outcome === "none") {
        setMessage({ type: "error", text: "No paid Pro license was found for this account yet. If you have paid, please wait for our confirmation." });
      } else if (outcome === "sign-in-required") {
        setMessage({ type: "error", text: "Please sign in with the e-mail you used for payment, then try again." });
      } else if (outcome === "not-configured") {
        setMessage({ type: "error", text: "License service is not set up on this server yet." });
      } else {
        setMessage({ type: "error", text: "Could not check your license. Check your internet connection and try again." });
      }
    } finally {
      setBusy(false);
    }
  }

  // One-click activation: the company website opens /settings#license=<code>.
  // The code stays in the URL fragment (never sent to a server) and is removed right away.
  useEffect(() => {
    const match = window.location.hash.match(/^#license=(.+)$/);
    if (!match) return;
    let incoming = "";
    try {
      incoming = decodeURIComponent(match[1]).trim();
    } catch {
      incoming = match[1].trim();
    }
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (incoming) queueMicrotask(() => { void onActivate(incoming); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
            <p className="mt-2 text-lg font-semibold">{isTrial ? "Pro (free trial)" : "Pro"}</p>
            <p className="ax-settings-muted mt-1 text-sm leading-6">
              Active until {formatDate(state.expiresAt)}
              {typeof state.daysLeft === "number" ? ` (${state.daysLeft} day${state.daysLeft === 1 ? "" : "s"} left)` : ""}.
              {state.payload ? ` Licensed to ${state.payload.email}.` : ""}
            </p>
            {endingSoon && (
              <p className="mt-2 text-sm font-medium" role="alert">
                {isTrial
                  ? "Your free trial is ending soon. Your files and everyday spreadsheet features stay free; only the advanced Pro tools will lock."
                  : "Your Pro license is ending soon. Renew on the company website to keep the advanced Pro tools."}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="mt-2 text-lg font-semibold">Free Local Edition</p>
            <p className="ax-settings-muted mt-1 text-sm leading-6">
              {expired && state.expiresAt
                ? `Your ${isTrial ? "free trial" : "Pro license"} ended on ${formatDate(state.expiresAt)}. Your files and everyday spreadsheet features are untouched; upgrade to unlock the advanced Pro tools again.`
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
        <h3 className="text-sm font-semibold">Get or activate Pro</h3>
        <p className="ax-settings-muted mt-2 text-xs leading-6">
          Tap the button below to open our website, choose a plan and send your request using the same e-mail you
          sign in with here. We will message you on WhatsApp with the payment details. After we confirm your
          payment, come back to this page and tap &quot;I have paid: activate my Pro&quot;. Pro turns on
          automatically. You do not need to copy anything.
        </p>

        <div className="mt-3 flex flex-wrap gap-3">
          <a
            href={`${UPGRADE_URL}?from=alimxl`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            style={{ background: "linear-gradient(135deg, #0f766e 0%, #15803d 55%, #ca8a04 100%)" }}
          >
            <span aria-hidden="true">★</span>
            {(isPro && !isTrial) || (expired && !isTrial) ? "Renew Pro" : "Upgrade to Pro"}
            <span aria-hidden="true">→</span>
          </a>

          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0"
            style={{ background: "linear-gradient(135deg, #0369a1 0%, #0d9488 100%)" }}
            onClick={onSync}
            disabled={busy || notConfigured}
          >
            <span aria-hidden="true">⟳</span>
            {busy ? "Checking…" : "I have paid: activate my Pro"}
          </button>

          {state.hasCode && (
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
              style={{ background: "linear-gradient(135deg, #be123c 0%, #e11d48 55%, #f97316 100%)" }}
              onClick={onRemove}
            >
              <span aria-hidden="true">✕</span>
              Remove license from this device
            </button>
          )}
        </div>

        {message && (
          <p
            role={message.type === "error" ? "alert" : "status"}
            className="mt-3 text-sm font-medium"
          >
            {message.text}
          </p>
        )}
      </div>

      <details className="rounded-xl border p-4" style={{ borderColor: "var(--ax-border)" }}>
        <summary className="cursor-pointer text-sm font-semibold">Have a license code? Paste it manually</summary>
        <p className="ax-settings-muted mt-2 text-xs leading-6">
          Use this only if the automatic button does not work. The code is checked on this device without internet.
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

        <div className="mt-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0"
            style={{ background: "linear-gradient(135deg, #1d4ed8 0%, #4f46e5 55%, #7c3aed 100%)" }}
            onClick={() => onActivate()}
            disabled={busy || notConfigured || !code.trim()}
          >
            <span aria-hidden="true">🔑</span>
            {busy ? "Checking…" : "Activate license"}
          </button>
        </div>
      </details>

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