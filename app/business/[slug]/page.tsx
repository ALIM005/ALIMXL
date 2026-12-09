import Link from "next/link";
import { notFound } from "next/navigation";
import { BUSINESS_MODULES, findBusinessModule } from "../../../lib/business-modules";

export function generateStaticParams() {
  return BUSINESS_MODULES.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = findBusinessModule(slug);
  return { title: m ? "ALIMXL Business · " + m.title : "ALIMXL Business" };
}

export default async function BusinessModulePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = findBusinessModule(slug);
  if (!m) notFound();
  return (
    <main style={{ minHeight: "100vh", background: "#e9f4ec", color: "#04290f", fontFamily: "system-ui, sans-serif", padding: "24px 16px" }}>
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <Link href="/business" style={{ color: "#00872a", fontWeight: 600, textDecoration: "none" }}>← Business-এ ফিরুন</Link>
        <div style={{ fontSize: 44, marginTop: 14 }}>{m.icon}</div>
        <h1 style={{ fontSize: 28, margin: "4px 0" }}>{m.title}</h1>
        <p style={{ color: "#355a40", margin: "0 0 18px" }}>{m.desc}</p>
        <div style={{ background: "#fff", border: "1px solid #bfdcc7", borderRadius: 14, padding: 18 }}>
          <strong>আসছে এই ফিচারগুলো</strong>
          <ul style={{ margin: "10px 0 0", paddingLeft: 20, lineHeight: 1.9 }}>
            {m.items.map((it) => (<li key={it}>{it}</li>))}
          </ul>
          <p style={{ margin: "14px 0 0", fontSize: 13, color: "#6b7f72" }}>এই মডিউলটি এখনো তৈরি হচ্ছে।</p>
        </div>
      </div>
    </main>
  );
}
