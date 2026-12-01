import { connection, NextResponse } from "next/server";
import { AuthConfigError, getSupabaseAdmin } from "../../../../lib/auth-db";
import { readSession } from "../../../../lib/auth-session";
import { syncDecision } from "../../../../lib/license-grants.mjs";
import { issueLicense } from "../../../../lib/license-issue.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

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
 * Called by the app for the signed-in account. If the admin has granted this e-mail a paid
 * license, it is signed here (the private key never leaves the server) and returned.
 * The same stored terms always produce the same license, so restoring is safe.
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
    const found = await db
      .from("license_grants")
      .select("license_id, started_at, days, expires_at, status")
      .eq("email", email);
    if (found.error) {
      console.error("[license/sync] lookup failed:", found.error.code, found.error.message);
      return reply({ ok: false, error: "storage-not-ready" }, 500);
    }

    const decision = syncDecision(found.data ?? [], Date.now());
    if (decision.state !== "active") return reply({ ok: true, state: decision.state });

    const grant = decision.grant;
    const code = await issueLicense({
      email,
      days: grant.days,
      privateJwk,
      now: new Date(grant.started_at).getTime(),
      id: grant.license_id,
    });
    return reply({ ok: true, state: "active", code });
  } catch (error) {
    if (error instanceof AuthConfigError) return reply({ ok: false, error: "not-configured" }, 503);
    console.error("[license/sync] failed:", error);
    return reply({ ok: false, error: "server-error" }, 500);
  }
}
