import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "../../../lib/auth-db";
import { isValidShareToken, sanitizeShareSnapshot } from "../../../lib/share-snapshot.mjs";
import SharedWorkbookView from "../../../components/SharedWorkbookView";

export const metadata: Metadata = {
  title: "Shared workbook | ALIMXL",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function isExpired(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() <= Date.now();
}

async function SharedWorkbook({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  if (!isValidShareToken(token)) notFound();

  const { data, error } = await getSupabaseAdmin()
    .from("share_links")
    .select("snapshot,expires_at,revoked")
    .eq("token", token)
    .maybeSingle();

  if (error) {
    console.error("[share] view failed:", error);
    throw new Error("Could not load the shared workbook.");
  }
  if (!data || data.revoked) notFound();
  if (isExpired(data.expires_at)) notFound();

  const checked = sanitizeShareSnapshot(data.snapshot);
  if (!checked.ok) notFound();

  return <SharedWorkbookView snapshot={checked.snapshot} />;
}

function Loading() {
  return (
    <div
      className="flex min-h-screen items-center justify-center text-sm"
      style={{ color: "#323130", WebkitTextFillColor: "#323130" }}
    >
      Loading shared workbook…
    </div>
  );
}

export default function SharedWorkbookPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <SharedWorkbook params={params} />
    </Suspense>
  );
}
