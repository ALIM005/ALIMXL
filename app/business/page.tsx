import Link from "next/link";
import { BUSINESS_MODULES } from "../../lib/business-modules";

export const metadata = { title: "ALIMXL Business" };

export default function BusinessPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#e9f4ec", color: "#04290f", fontFamily: "system-ui, sans-serif", padding: "24px 16px" }}>
      <style>{".biz-card{transition:transform .15s,box-shadow .15s}.biz-card:hover{transform:translateY(-3px);box-shadow:0 8px 20px rgba(0,80,20,.25)}"}</style>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <Link href="/" style={{ color: "#00872a", fontWeight: 600, textDecoration: "none" }}>← ALIMXL Home</Link>
        <h1 style={{ fontSize: 30, margin: "12px 0 4px" }}>ALIMXL Business</h1>
        <p style={{ margin: "0 0 20px", color: "#355a40" }}>আপনার ব্যবসার সব কাজ এক জায়গায়। একটি মডিউল বেছে নিন।</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 14 }}>
          {BUSINESS_MODULES.map((m) => (
            <Link key={m.slug} href={"/business/" + m.slug} className="biz-card" style={{ display: "block", background: "#fff", border: "1px solid #bfdcc7", borderRadius: 14, padding: 16, textDecoration: "none", color: "inherit" }}>
              <div style={{ fontSize: 30 }}>{m.icon}</div>
              <div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>{m.title}</div>
              <div style={{ fontSize: 13, color: "#355a40", marginTop: 4 }}>{m.desc}</div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
