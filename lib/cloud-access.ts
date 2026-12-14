import "server-only";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "./auth-db";
import { pickActiveGrant } from "./license-grants.mjs";
import type { CloudTierName } from "./cloud-limits.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export type CloudTier = CloudTierName;

/**
 * "pro"   = an active paid grant.
 * "trial" = a running free trial.
 * "free"  = neither (existing cloud files can still be viewed, downloaded and deleted).
 * Checked on the server, so it follows the license automatically when a trial becomes Pro.
 */
export async function getCloudTier(email: string): Promise<CloudTier> {
  const key = email.trim().toLowerCase();
  const db = getSupabaseAdmin();
  const now = Date.now();

  const grants = await db
    .from("license_grants")
    .select("license_id, started_at, days, expires_at, status")
    .eq("email", key);
  if (grants.error) throw grants.error;
  if (pickActiveGrant(grants.data ?? [], now)) return "pro";

  const trial = await db.from("license_trials").select("expires_at").eq("email", key).maybeSingle();
  if (trial.error) throw trial.error;
  if (trial.data && new Date(trial.data.expires_at).getTime() > now) return "trial";
  return "free";
}

/** True when this e-mail may save new files to the cloud (paid or running trial). */
export async function hasCloudAccess(email: string): Promise<boolean> {
  return (await getCloudTier(email)) !== "free";
}

/** Looks up the tier, or returns a ready-made error response when the license check fails. */
export async function resolveCloudTier(
  email: string,
): Promise<{ tier: CloudTier } | { error: NextResponse }> {
  try {
    return { tier: await getCloudTier(email) };
  } catch (error) {
    console.error("[cloud] access check failed:", error);
    return {
      error: NextResponse.json({ error: "Could not verify your license." }, { status: 500, headers: NO_STORE }),
    };
  }
}

/** Returns an error response when cloud saving is not allowed, or null when it is. */
export async function requireCloudPro(email: string): Promise<NextResponse | null> {
  const resolved = await resolveCloudTier(email);
  if ("error" in resolved) return resolved.error;
  if (resolved.tier !== "free") return null;
  return NextResponse.json(
    { error: "Saving new files to the cloud is a Pro feature.", code: "pro-required" },
    { status: 403, headers: NO_STORE },
  );
}
