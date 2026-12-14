import { connection, NextResponse } from "next/server";
import { readSession } from "../../../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../../../lib/auth-db";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  await connection();
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "লগইন করুন।" }, { status: 401, headers: NO_STORE });
  const { id } = await params;

  const { data, error } = await getSupabaseAdmin()
    .from("cloud_files")
    .select("id,kind,name,data,updated_at")
    .eq("user_id", session.id)
    .eq("id", id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: "ফাইল লোড করা যায়নি।" }, { status: 500, headers: NO_STORE });
  if (!data) return NextResponse.json({ error: "ফাইল পাওয়া যায়নি।" }, { status: 404, headers: NO_STORE });
  return NextResponse.json({ file: data }, { headers: NO_STORE });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  await connection();
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "লগইন করুন।" }, { status: 401, headers: NO_STORE });
  const { id } = await params;

  const { error } = await getSupabaseAdmin()
    .from("cloud_files")
    .delete()
    .eq("user_id", session.id)
    .eq("id", id);

  if (error) return NextResponse.json({ error: "মোছা যায়নি।" }, { status: 500, headers: NO_STORE });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
