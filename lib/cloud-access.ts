import "server-only";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "./auth-db";
import { pickActiveGrant } from "./license-grants.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

/** True when this e-mail has an active paid grant or a running free trial. Checked on the server. */
export async function hasCloudAccess(email: string): Promise<boolean> {
  const key = email.trim().toLowerCase();
  const db = getSupabaseAdmin();
  const now = Date.now();

  const grants = await db.from("license_grants").select("license_id, started_at, days, expires_at, status").eq("email", key);
  if (grants.error) throw grants.error;
  if (pickActiveGrant(grants.data ?? [], now)) return true;

  const trial = await db.from("license_trials").select("expires_at").eq("email", key).maybeSingle();
  if (trial.error) throw trial.error;
  return !!trial.data && new Date(trial.data.expires_at).getTime() > now;
}

/** Returns an error response when cloud saving is not allowed, or null when it is. */
export async function requireCloudPro(email: string): Promise<NextResponse | null> {
  try {
    if (await hasCloudAccess(email)) return null;
    return NextResponse.json(
      { error: "pro-required", message: "ক্লাউডে নতুন ফাইল সেভ করা Pro সংস্করণের ফিচার।" },
      { status: 403, headers: NO_STORE },
    );
  } catch (error) {
    console.error("[cloud] access check failed:", error);
    return NextResponse.json({ error: "লাইসেন্স যাচাই করা যায়নি।" }, { status: 500, headers: NO_STORE });
  }
}
