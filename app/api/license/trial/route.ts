import { connection, NextResponse } from "next/server";
import { AuthConfigError, getSupabaseAdmin } from "../../../../lib/auth-db";
import { readSession } from "../../../../lib/auth-session";
import { issueLicense } from "../../../../lib/license-issue.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const TRIAL_DAYS = 30;
const DAY_MS = 86_400_000;

function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function readPrivateKey(): JsonWebKey | null {
  const raw = process.env.LICENSE_PRIVATE_JWK;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw.trim().replace(/^'+|'+$/g, ""));
    return parsed && typeof parsed === "object" ? (parsed as JsonWebKey) : null;
  } catch {
    return null;
  }
}

/**
 * Starts (or restores) the one-time free trial for the signed-in account.
 * - One trial per e-mail address. The row in `license_trials` is the record.
 * - If the trial is still running, the same license is signed again so the user can
 *   restore it after clearing browser data or on a second device.
 */
export async function POST() {
  await connection();

  const session = await readSession();
  if (!session) return reply({ ok: false, error: "sign-in-required" }, 401);

  const privateJwk = readPrivateKey();
  if (!privateJwk) return reply({ ok: false, error: "not-configured" }, 503);

  const email = session.email.trim().toLowerCase();

  try {
    const db = getSupabaseAdmin();
    const existing = await db
      .from("license_trials")
      .select("license_id, started_at, expires_at")
      .eq("email", email)
      .maybeSingle();

    if (existing.error) {
      console.error("[license/trial] lookup failed:", existing.error.code, existing.error.message);
      return reply({ ok: false, error: "storage-not-ready" }, 500);
    }

    if (existing.data) {
      const startedAt = new Date(existing.data.started_at).getTime();
      const expiresAt = new Date(existing.data.expires_at).getTime();
      if (expiresAt <= Date.now()) return reply({ ok: false, error: "trial-used" }, 409);
      const code = await issueLicense({
        email,
        days: TRIAL_DAYS,
        privateJwk,
        now: startedAt,
        id: existing.data.license_id,
        trial: true,
      });
      return reply({ ok: true, code, restored: true });
    }

    const now = Date.now();
    const id = crypto.randomUUID();
    const code = await issueLicense({ email, days: TRIAL_DAYS, privateJwk, now, id, trial: true });

    const saved = await db.from("license_trials").insert({
      email,
      user_id: session.id,
      license_id: id,
      started_at: new Date(now).toISOString(),
      expires_at: new Date(now + TRIAL_DAYS * DAY_MS).toISOString(),
    });

    if (saved.error) {
      if (saved.error.code === "23505") return reply({ ok: false, error: "trial-used" }, 409);
      console.error("[license/trial] save failed:", saved.error.code, saved.error.message);
      return reply({ ok: false, error: "storage-not-ready" }, 500);
    }

    return reply({ ok: true, code, restored: false });
  } catch (error) {
    if (error instanceof AuthConfigError) return reply({ ok: false, error: "not-configured" }, 503);
    console.error("[license/trial] failed:", error);
    return reply({ ok: false, error: "server-error" }, 500);
  }
}
