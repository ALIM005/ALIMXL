import { connection, NextResponse } from "next/server";
import { readSession } from "../../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../../lib/auth-db";
import { requireCloudPro } from "../../../../lib/cloud-access";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
// Vercel rejects request bodies above 4.5 MB, so stay safely below that.
const MAX_FILE_BYTES = 3_500_000;
const MAX_REQUEST_BYTES = 4_000_000;
const MAX_FILES = 50;
const MAX_TOTAL_BYTES = 50_000_000;
const ID_RE = /^[^\s\/\\?#%]{1,100}$/;
const TOO_BIG = "This file is too large for cloud save (limit about 3.5 MB).";

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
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
  return NextResponse.json({ files: data ?? [] }, { headers: NO_STORE });
}

export async function PUT(request: Request) {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);
  const gate = await requireCloudPro(session.email);
  if (gate) return gate;

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_REQUEST_BYTES) return fail(TOO_BIG, 413);

  let text: string;
  try {
    text = await request.text();
  } catch {
    return fail("Could not read the request.", 400);
  }
  const size = new TextEncoder().encode(text).length;
  if (size > MAX_FILE_BYTES) return fail(TOO_BIG, 413);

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
  if (!ID_RE.test(id) || !name || data === null || typeof data !== "object") {
    return fail("A valid id, name and data are required.", 400);
  }

  const db = getSupabaseAdmin();
  const existing = await db.from("cloud_files").select("id,size_bytes").eq("user_id", session.id);
  if (existing.error) {
    console.error("[cloud] quota check failed:", existing.error);
    return fail("Could not save to the cloud.", 500);
  }
  const rows = existing.data ?? [];
  const isNew = !rows.some((row) => row.id === id);
  if (isNew && rows.length >= MAX_FILES) {
    return fail("Cloud limit reached (" + MAX_FILES + " files). Delete a file and try again.", 409);
  }
  const othersBytes = rows
    .filter((row) => row.id !== id)
    .reduce((sum, row) => sum + Number(row.size_bytes ?? 0), 0);
  if (othersBytes + size > MAX_TOTAL_BYTES) {
    return fail("Cloud storage is full (50 MB). Delete a file and try again.", 413);
  }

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
