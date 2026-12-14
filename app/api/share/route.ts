import { connection, NextResponse } from "next/server";
import { readSession } from "../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../lib/auth-db";
import { resolveCloudTier } from "../../../lib/cloud-access";
import { limitsForTier } from "../../../lib/cloud-limits.mjs";
import {
  SHARE_EXPIRY_DAYS,
  SHARE_MAX_BYTES,
  SHARE_MAX_LINKS_PER_USER,
  newShareToken,
  sanitizeShareSnapshot,
} from "../../../lib/share-snapshot.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const TOO_BIG = "This workbook is too large for a share link (limit about 3 MB).";

function fail(error: string, status: number, code?: string) {
  return NextResponse.json(code ? { error, code } : { error }, { status, headers: NO_STORE });
}

export async function GET() {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);

  const { data, error } = await getSupabaseAdmin()
    .from("share_links")
    .select("token,name,size_bytes,created_at,expires_at,revoked")
    .eq("user_id", session.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[share] list failed:", error);
    return fail("Could not load your share links.", 500);
  }
  return NextResponse.json({ links: data ?? [] }, { headers: NO_STORE });
}

export async function POST(request: Request) {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);

  const resolved = await resolveCloudTier(session.email);
  if ("error" in resolved) return resolved.error;
  if (!limitsForTier(resolved.tier)) return fail("Share links are a Pro feature.", 403, "pro-required");

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > SHARE_MAX_BYTES + 100_000) return fail(TOO_BIG, 413);

  let text: string;
  try {
    text = await request.text();
  } catch {
    return fail("Could not read the request.", 400);
  }
  if (new TextEncoder().encode(text).length > SHARE_MAX_BYTES) return fail(TOO_BIG, 413);

  let body: { snapshot?: unknown } | null;
  try {
    body = JSON.parse(text);
  } catch {
    return fail("Could not read the request.", 400);
  }

  const checked = sanitizeShareSnapshot(body?.snapshot);
  if (!checked.ok) return fail(checked.message, 400);
  const snapshot = checked.snapshot;

  const db = getSupabaseAdmin();
  const active = await db
    .from("share_links")
    .select("token", { count: "exact", head: true })
    .eq("user_id", session.id)
    .eq("revoked", false)
    .gt("expires_at", new Date().toISOString());
  if (active.error) {
    console.error("[share] count failed:", active.error);
    return fail("Could not create the share link.", 500);
  }
  if ((active.count ?? 0) >= SHARE_MAX_LINKS_PER_USER) {
    return fail(
      `You already have ${SHARE_MAX_LINKS_PER_USER} active share links. Revoke one or wait for it to expire.`,
      409,
      "quota-links",
    );
  }

  const token = newShareToken();
  const size = new TextEncoder().encode(JSON.stringify(snapshot)).length;
  const expires_at = new Date(Date.now() + SHARE_EXPIRY_DAYS * 86_400_000).toISOString();

  const { error } = await db.from("share_links").insert({
    token,
    user_id: session.id,
    name: snapshot.name,
    snapshot,
    size_bytes: size,
    expires_at,
  });
  if (error) {
    console.error("[share] save failed:", error);
    return fail("Could not create the share link.", 500);
  }

  const origin = (process.env.APP_URL?.trim() || new URL(request.url).origin).replace(/\/+$/, "");
  return NextResponse.json({ ok: true, token, url: `${origin}/s/${token}`, expires_at }, { headers: NO_STORE });
}
