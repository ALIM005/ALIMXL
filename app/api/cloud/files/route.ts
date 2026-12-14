import { connection, NextResponse } from "next/server";
import { readSession } from "../../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../../lib/auth-db";
import { requireCloudPro } from "../../../../lib/cloud-access";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const MAX_BYTES = 4 * 1024 * 1024;

export async function GET() {
  await connection();
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "লগইন করুন।" }, { status: 401, headers: NO_STORE });

  const { data, error } = await getSupabaseAdmin()
    .from("cloud_files")
    .select("id,kind,name,size_bytes,updated_at")
    .eq("user_id", session.id)
    .order("updated_at", { ascending: false });

  if (error) return NextResponse.json({ error: "তালিকা লোড করা যায়নি।" }, { status: 500, headers: NO_STORE });
  return NextResponse.json({ files: data ?? [] }, { headers: NO_STORE });
}

export async function PUT(request: Request) {
  await connection();
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "লগইন করুন।" }, { status: 401, headers: NO_STORE });
  const gate = await requireCloudPro(session.email);
  if (gate) return gate;

  let body: { id?: string; kind?: string; name?: string; data?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "অনুরোধ পড়া যায়নি।" }, { status: 400, headers: NO_STORE });
  }

  const id = String(body.id ?? "").trim();
  const name = String(body.name ?? "").trim().slice(0, 200);
  const kind = body.kind === "document" ? "document" : "workbook";
  if (!id || id.length > 100 || !name || body.data == null) {
    return NextResponse.json({ error: "id, name ও data দরকার।" }, { status: 400, headers: NO_STORE });
  }

  const size = JSON.stringify(body.data).length;
  if (size > MAX_BYTES) {
    return NextResponse.json({ error: "ফাইল ৪ MB-এর বেশি বড়।" }, { status: 413, headers: NO_STORE });
  }

  const updated_at = new Date().toISOString();
  const { error } = await getSupabaseAdmin().from("cloud_files").upsert(
    { user_id: session.id, id, kind, name, data: body.data, size_bytes: size, updated_at },
    { onConflict: "user_id,id" },
  );

  if (error) return NextResponse.json({ error: "সেভ করা যায়নি।" }, { status: 500, headers: NO_STORE });
  return NextResponse.json({ ok: true, id, updated_at }, { headers: NO_STORE });
}
