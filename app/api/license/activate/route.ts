import { NextResponse } from "next/server";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

/**
 * PLACEHOLDER - server-side activation is not built yet.
 *
 * Planned flow (see admin dashboard plan):
 *  1. Read the signed-in user (readSession from lib/auth-session).
 *  2. Look up an admin-approved row in the `licenses` table for that user.
 *  3. Set activated_at = now, expires_at = now + plan days (first activation only).
 *  4. Sign a license with the PRIVATE key (server env variable only, never in the repo)
 *     and return it so the app can store it with activateLicense().
 *
 * Until that exists, this route safely refuses every request.
 */
export async function POST() {
  return NextResponse.json(
    { ok: false, error: "not-configured", message: "Server-side license activation is not set up yet." },
    { status: 501, headers: NO_STORE },
  );
}
