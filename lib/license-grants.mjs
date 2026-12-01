// Pure helpers for admin-granted (paid) licenses. No I/O, so they are easy to test.
export const DAY_MS = 86_400_000;
export const MAX_DAYS = 3660;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

/** Validates the body sent by the admin tool. Returns { ok, value } or { ok:false, error }. */
export function parseGrantRequest(body) {
  if (!body || typeof body !== "object") return { ok: false, error: "invalid-body" };
  const action = body.action;
  if (action !== "grant" && action !== "revoke" && action !== "status") return { ok: false, error: "invalid-action" };
  const email = normalizeEmail(body.email);
  if (!EMAIL_RE.test(email) || email.length > 254) return { ok: false, error: "invalid-email" };
  if (action !== "grant") return { ok: true, value: { action, email } };
  const days = Number(body.days);
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) return { ok: false, error: "invalid-days" };
  const note = String(body.note ?? "").trim().slice(0, 500);
  const plan = String(body.plan ?? "pro").trim().slice(0, 40) || "pro";
  return { ok: true, value: { action, email, days, note, plan } };
}

const ms = (value) => (typeof value === "number" ? value : new Date(value).getTime());

/** The active grant that lasts longest, or null. */
export function pickActiveGrant(grants, now) {
  let best = null;
  for (const grant of grants) {
    if (grant.status !== "active") continue;
    if (!(ms(grant.expires_at) > now)) continue;
    if (!best || ms(grant.expires_at) > ms(best.expires_at)) best = grant;
  }
  return best;
}

/** Renewals stack: unused days of the current license are added to the new term. */
export function grantTerms(grants, requestedDays, now) {
  const current = pickActiveGrant(grants, now);
  const remainingDays = current ? Math.ceil((ms(current.expires_at) - now) / DAY_MS) : 0;
  const days = Math.min(MAX_DAYS, requestedDays + remainingDays);
  return { startedAt: now, days, expiresAt: now + days * DAY_MS };
}

/** What the app should do when it asks "do I have a paid license?" */
export function syncDecision(grants, now) {
  const active = pickActiveGrant(grants, now);
  if (active) return { state: "active", grant: active };
  if (grants.some((grant) => grant.status === "revoked")) return { state: "revoked" };
  return { state: "none" };
}
