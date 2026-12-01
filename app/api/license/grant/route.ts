import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { connection, NextResponse } from "next/server";
import { AuthConfigError, getSupabaseAdmin } from "../../../../lib/auth-db";
import { grantTerms, parseGrantRequest } from "../../../../lib/license-grants.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function sameSecret(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * Admin-only. Called by the company website (or curl) with the shared secret in the
 * `x-license-admin-secret` header. It never returns a license code: the code is signed
 * later, on the customer's own sign-in (see /api/license/sync).
 *   { action: "grant",  email, days, note? }  -> adds (or extends) a paid license
 *   { action: "revoke", email }               -> stops every active license for that e-mail
 *   { action: "status", email }               -> lists that e-mail's licenses
 */
export async function POST(request: Request) {
  await connection();

  const secret = (process.env.LICENSE_ADMIN_SECRET ?? "").trim().replace(/^["']+|["']+$/g, "");
  if (secret.length < 24) return reply({ ok: false, error: "not-configured" }, 503);

  const given = request.headers.get("x-license-admin-secret") ?? "";
  if (!given || !sameSecret(given, secret)) return reply({ ok: false, error: "forbidden" }, 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply({ ok: false, error: "invalid-body" }, 400);
  }
  const parsed = parseGrantRequest(body);
  if (!parsed.ok) return reply({ ok: false, error: parsed.error }, 400);
  const request_ = parsed.value;

  try {
    const db = getSupabaseAdmin();
    const found = await db
      .from("license_grants")
      .select("license_id, started_at, days, expires_at, status, plan, note")
      .eq("email", request_.email)
      .order("expires_at", { ascending: false });
    if (found.error) {
      console.error("[license/grant] lookup failed:", found.error.code, found.error.message);
      return reply({ ok: false, error: "storage-not-ready" }, 500);
    }
    const grants = found.data ?? [];

    if (request_.action === "status") return reply({ ok: true, grants });

    if (request_.action === "revoke") {
      const updated = await db
        .from("license_grants")
        .update({ status: "revoked" })
        .eq("email", request_.email)
        .eq("status", "active")
        .select("license_id");
      if (updated.error) {
        console.error("[license/grant] revoke failed:", updated.error.code, updated.error.message);
        return reply({ ok: false, error: "storage-not-ready" }, 500);
      }
      return reply({ ok: true, revoked: updated.data?.length ?? 0 });
    }

    const terms = grantTerms(grants, request_.days, Date.now());
    const licenseId = randomUUID();
    const saved = await db.from("license_grants").insert({
      license_id: licenseId,
      email: request_.email,
      plan: request_.plan,
      started_at: new Date(terms.startedAt).toISOString(),
      days: terms.days,
      expires_at: new Date(terms.expiresAt).toISOString(),
      status: "active",
      note: request_.note,
    });
    if (saved.error) {
      console.error("[license/grant] save failed:", saved.error.code, saved.error.message);
      return reply({ ok: false, error: "storage-not-ready" }, 500);
    }
    return reply({
      ok: true,
      licenseId,
      email: request_.email,
      days: terms.days,
      expiresAt: new Date(terms.expiresAt).toISOString(),
    });
  } catch (error) {
    if (error instanceof AuthConfigError) return reply({ ok: false, error: "not-configured" }, 503);
    console.error("[license/grant] failed:", error);
    return reply({ ok: false, error: "server-error" }, 500);
  }
}
