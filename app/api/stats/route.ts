import { connection, NextResponse } from "next/server";
import { AuthConfigError, getSupabaseAdmin } from "../../../lib/auth-db";

const HEADERS = { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" };

export async function GET() {
  await connection();
  try {
    const db = getSupabaseAdmin();
    const counters = await db.from("stat_counters").select("key, value");
    const summary = await db.rpc("review_summary");

    if (counters.error || summary.error) {
      console.error("[stats] failed:", counters.error?.message ?? summary.error?.message);
      return NextResponse.json({ ok: false, error: "storage-not-ready" }, { status: 500 });
    }

    const map: Record<string, number> = {};
    for (const row of counters.data ?? []) map[row.key] = Number(row.value);
    const s = Array.isArray(summary.data) ? summary.data[0] : summary.data;

    return NextResponse.json(
      {
        ok: true,
        totalVisits: map.total_visits ?? 0,
        uniqueVisitors: map.unique_visitors ?? 0,
        installs: map.installs ?? 0,
        reviewCount: Number(s?.review_count ?? 0),
        avgRating: Number(s?.avg_rating ?? 0),
      },
      { headers: HEADERS },
    );
  } catch (error) {
    if (error instanceof AuthConfigError) {
      return NextResponse.json({ ok: false, error: "not-configured" }, { status: 503 });
    }
    console.error("[stats] unexpected:", error);
    return NextResponse.json({ ok: false, error: "server-error" }, { status: 500 });
  }
}
