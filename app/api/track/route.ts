import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { AuthConfigError, getSupabaseAdmin } from "../../../lib/auth-db";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const Body = z.object({ vid: z.uuid(), kind: z.enum(["visit", "install"]) });

function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/** Records one visit or one install for an anonymous visitor id. */
export async function POST(request: Request) {
  await connection();

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return reply({ ok: false, error: "bad-json" }, 400);
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return reply({ ok: false, error: "bad-input" }, 400);

  try {
    const db = getSupabaseAdmin();
    const { error } = await db.rpc("track_event", {
      p_vid: parsed.data.vid,
      p_kind: parsed.data.kind,
    });
    if (error) {
      console.error("[track] failed:", error.code, error.message);
      return reply({ ok: false, error: "storage-not-ready" }, 500);
    }
    return reply({ ok: true });
  } catch (error) {
    if (error instanceof AuthConfigError) return reply({ ok: false, error: "not-configured" }, 503);
    console.error("[track] unexpected:", error);
    return reply({ ok: false, error: "server-error" }, 500);
  }
}
