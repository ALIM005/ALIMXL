import { connection, NextResponse } from "next/server";
import { readSession } from "../../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../../lib/auth-db";
import { draftInput } from "../../../../lib/email/schema";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

export async function GET() {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);

  const { data, error } = await getSupabaseAdmin()
    .from("email_messages")
    .select("id,to_addrs,subject,status,updated_at")
    .eq("user_id", session.id)
    .eq("status", "draft")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("[email] list failed:", error);
    return fail("Could not load drafts.", 500);
  }
  return NextResponse.json({ drafts: data ?? [] }, { headers: NO_STORE });
}

export async function POST(request: Request) {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }

  const parsed = draftInput.safeParse(json);
  if (!parsed.success) return fail("Invalid draft data.", 400);
  const d = parsed.data;

  const { data, error } = await getSupabaseAdmin()
    .from("email_messages")
    .insert({
      user_id: session.id,
      to_addrs: d.to,
      cc_addrs: d.cc ?? null,
      bcc_addrs: d.bcc ?? null,
      subject: d.subject,
      html: d.html,
      status: "draft",
    })
    .select("id,updated_at")
    .single();

  if (error) {
    console.error("[email] save failed:", error);
    return fail("Could not save the draft.", 500);
  }
  return NextResponse.json({ draft: data }, { status: 201, headers: NO_STORE });
}
