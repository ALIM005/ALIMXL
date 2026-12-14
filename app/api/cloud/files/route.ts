import { connection, NextResponse } from "next/server";
import { readSession } from "../../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../../lib/auth-db";
import { resolveCloudTier } from "../../../../lib/cloud-access";
import {
  CLOUD_MAX_FILE_BYTES,
  CLOUD_MAX_REQUEST_BYTES,
  checkCloudQuota,
  limitsForTier,
  summarizeCloudUsage,
} from "../../../../lib/cloud-limits.mjs";
import { CLOUD_FORMAT, isPackedCloudData } from "../../../../lib/cloud-codec.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const ID_RE = /^[^\s\/\\?#%]{1,100}$/;
const BASE64_RE = /^[A-Za-z0-9+/]*={0,2}$/;
const TOO_BIG = "This file is too large for cloud save (limit about 3.5 MB after compression).";

function fail(error: string, status: number, code?: string) {
  return NextResponse.json(code ? { error, code } : { error }, { status, headers: NO_STORE });
}

export async function GET() {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);

  const { data, error } = await getSupabaseAdmin()
    .from("cloud_files")
    .select("id,kind,name,size_bytes,updated_at")
    .eq("user_id", session.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("[cloud] list failed:", error);
    return fail("Could not load the cloud list.", 500);
  }

  const files = data ?? [];
  const resolved = await resolveCloudTier(session.email);
  const quota = "tier" in resolved ? summarizeCloudUsage(resolved.tier, files) : null;
  return NextResponse.json({ files, quota }, { headers: NO_STORE });
}

export async function PUT(request: Request) {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);

  const resolved = await resolveCloudTier(session.email);
  if ("error" in resolved) return resolved.error;
  const tier = resolved.tier;
  if (!limitsForTier(tier)) {
    return fail("Saving new files to the cloud is a Pro feature.", 403, "pro-required");
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > CLOUD_MAX_REQUEST_BYTES) return fail(TOO_BIG, 413);

  let text: string;
  try {
    text = await request.text();
  } catch {
    return fail("Could not read the request.", 400);
  }
  const size = new TextEncoder().encode(text).length;
  if (size > CLOUD_MAX_FILE_BYTES) return fail(TOO_BIG, 413);

  let body: { id?: unknown; kind?: unknown; name?: unknown; data?: unknown } | null;
  try {
    body = JSON.parse(text);
  } catch {
    return fail("Could not read the request.", 400);
  }

  const id = typeof body?.id === "string" ? body.id.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 200) : "";
  const kind = body?.kind === "document" ? "document" : "workbook";
  const data = body?.data;
  if (!ID_RE.test(id) || !name || data === null || typeof data !== "object" || Array.isArray(data)) {
    return fail("A valid id, name and data are required.", 400);
  }
  if ((data as { format?: unknown }).format === CLOUD_FORMAT) {
    if (!isPackedCloudData(data) || !BASE64_RE.test(data.payload)) {
      return fail("The file data is not valid.", 400);
    }
  }

  const db = getSupabaseAdmin();
  const existing = await db.from("cloud_files").select("id,size_bytes").eq("user_id", session.id);
  if (existing.error) {
    console.error("[cloud] quota check failed:", existing.error);
    return fail("Could not save to the cloud.", 500);
  }
  const quota = checkCloudQuota({ tier, rows: existing.data ?? [], id, size });
  if (!quota.ok) return fail(quota.message, quota.status, quota.code);

  const updated_at = new Date().toISOString();
  const { error } = await db.from("cloud_files").upsert(
    { user_id: session.id, id, kind, name, data, size_bytes: size, updated_at },
    { onConflict: "user_id,id" },
  );

  if (error) {
    console.error("[cloud] save failed:", error);
    return fail("Could not save to the cloud.", 500);
  }
  return NextResponse.json({ ok: true, id, updated_at }, { headers: NO_STORE });
}
