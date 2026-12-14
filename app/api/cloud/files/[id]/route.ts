import { connection, NextResponse } from "next/server";
import { readSession } from "../../../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../../../lib/auth-db";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
type Ctx = { params: Promise<{ id: string }> };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

export async function GET(_req: Request, { params }: Ctx) {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);
  const { id } = await params;

  const { data, error } = await getSupabaseAdmin()
    .from("cloud_files")
    .select("id,kind,name,data,updated_at")
    .eq("user_id", session.id)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[cloud] load failed:", error);
    return fail("Could not load the file.", 500);
  }
  if (!data) return fail("File not found.", 404);
  return NextResponse.json({ file: data }, { headers: NO_STORE });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);
  const { id } = await params;

  const { error } = await getSupabaseAdmin()
    .from("cloud_files")
    .delete()
    .eq("user_id", session.id)
    .eq("id", id);

  if (error) {
    console.error("[cloud] delete failed:", error);
    return fail("Could not delete the file.", 500);
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
