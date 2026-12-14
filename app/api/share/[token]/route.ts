import { connection, NextResponse } from "next/server";
import { readSession } from "../../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../../lib/auth-db";
import { isValidShareToken } from "../../../../lib/share-snapshot.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
type Ctx = { params: Promise<{ token: string }> };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

/** Revokes one of your own share links. */
export async function DELETE(_req: Request, { params }: Ctx) {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);
  const { token } = await params;
  if (!isValidShareToken(token)) return fail("Link not found.", 404);

  const { data, error } = await getSupabaseAdmin()
    .from("share_links")
    .update({ revoked: true })
    .eq("user_id", session.id)
    .eq("token", token)
    .select("token");

  if (error) {
    console.error("[share] revoke failed:", error);
    return fail("Could not revoke the link.", 500);
  }
  if (!data || data.length === 0) return fail("Link not found.", 404);
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
