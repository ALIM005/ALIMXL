import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { AuthConfigError, getSupabaseAdmin } from "../../../lib/auth-db";
import { readSession } from "../../../lib/auth-session";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const Body = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).default(""),
  name: z.string().trim().max(60).optional(),
});

function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function maskedName(email: string): string {
  const local = email.split("@")[0] ?? "user";
  return `${local.slice(0, 2)}***`;
}

export async function GET() {
  await connection();
  try {
    const db = getSupabaseAdmin();
    const list = await db
      .from("reviews")
      .select("display_name, rating, comment, created_at")
      .eq("approved", true)
      .order("created_at", { ascending: false })
      .limit(30);
    if (list.error) {
      console.error("[reviews] list failed:", list.error.code, list.error.message);
      return reply({ ok: false, error: "storage-not-ready" }, 500);
    }

    let mine: { rating: number; comment: string } | null = null;
    const session = await readSession();
    if (session) {
      const own = await db
        .from("reviews")
        .select("rating, comment")
        .eq("user_id", session.id)
        .maybeSingle();
      if (own.data) mine = own.data;
    }
    return reply({ ok: true, reviews: list.data ?? [], mine });
  } catch (error) {
    if (error instanceof AuthConfigError) return reply({ ok: false, error: "not-configured" }, 503);
    console.error("[reviews] unexpected:", error);
    return reply({ ok: false, error: "server-error" }, 500);
  }
}

/** One review per signed-in account; sending again updates it. */
export async function POST(request: Request) {
  await connection();

  const session = await readSession();
  if (!session) return reply({ ok: false, error: "sign-in-required" }, 401);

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
    const saved = await db.from("reviews").upsert(
      {
        user_id: session.id,
        display_name: parsed.data.name || session.name || maskedName(session.email),
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (saved.error) {
      console.error("[reviews] save failed:", saved.error.code, saved.error.message);
      return reply({ ok: false, error: "storage-not-ready" }, 500);
    }
    return reply({ ok: true });
  } catch (error) {
    if (error instanceof AuthConfigError) return reply({ ok: false, error: "not-configured" }, 503);
    console.error("[reviews] unexpected:", error);
    return reply({ ok: false, error: "server-error" }, 500);
  }
}
