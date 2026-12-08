import Link from "next/link";

export const metadata = { title: "ALIMXL Write" };

export default function WritePage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ textAlign: "center", maxWidth: 480 }}>
        <h1 style={{ fontSize: 32, fontWeight: 700 }}>ALIMXL Write</h1>
        <p style={{ marginTop: 12 }}>Document editor is coming soon.</p>
        <Link href="/" style={{ display: "inline-block", marginTop: 20, textDecoration: "underline" }}>
          Back to workspace
        </Link>
      </div>
    </main>
  );
}
