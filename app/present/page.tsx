import Link from "next/link";

export const metadata = { title: "ALIMXL Present" };

export default function PresentPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#e9f4ec",
        color: "#04290f",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div style={{ textAlign: "center", padding: 24 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>ALIMXL Present</h1>
        <p style={{ fontSize: 16, margin: "12px 0 24px" }}>
          The presentation editor is coming soon.
        </p>
        <Link
          href="/"
          style={{
            display: "inline-block",
            padding: "10px 18px",
            borderRadius: 8,
            background: "#107c41",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          Back to workspace
        </Link>
      </div>
    </main>
  );
}
