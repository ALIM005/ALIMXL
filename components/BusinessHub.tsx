"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BUSINESS_MODULES } from "../lib/business-modules";

const CSS = [
  ".biz-card{transition:transform .15s,box-shadow .15s}",
  ".biz-card:hover{transform:translateY(-3px);box-shadow:0 8px 20px rgba(0,80,20,.25)}",
  ".biz-search:focus-within{border-color:#00872a;box-shadow:0 0 0 3px rgba(0,135,42,.2)}",
  ".biz-home:hover{background:rgba(255,255,255,.22)}",
].join("");

export default function BusinessHub() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return BUSINESS_MODULES;
    return BUSINESS_MODULES.filter((m) =>
      (m.title + " " + m.slug + " " + m.desc + " " + m.items.join(" ")).toLowerCase().includes(t)
    );
  }, [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main style={{ minHeight: "100vh", background: "#e9f4ec", color: "#04290f", fontFamily: "system-ui, sans-serif" }}>
      <style>{CSS}</style>

      <header style={{ position: "sticky", top: 0, zIndex: 50, background: "linear-gradient(135deg,#04290f 0%,#006b22 55%,#00872a 100%)", borderBottom: "3px solid #f5c518", boxShadow: "0 4px 14px rgba(0,0,0,.25)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Link href="/" className="biz-home" style={{ color: "#fff", textDecoration: "none", fontWeight: 600, fontSize: 14, padding: "8px 14px", borderRadius: 999, border: "1px solid rgba(255,255,255,.35)", background: "rgba(255,255,255,.1)" }}>← ALIMXL Home</Link>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginLeft: 4 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: "linear-gradient(135deg,#f5c518,#ffdf6b)", color: "#04290f", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 20 }}>A</div>
            <div>
              <div style={{ color: "#fff", fontSize: 20, fontWeight: 800, lineHeight: 1.1 }}>ALIMXL Business</div>
              <div style={{ color: "#f5c518", fontSize: 11, letterSpacing: 1.5 }}>ENTERPRISE WORKSPACE</div>
            </div>
          </div>
          <span style={{ marginLeft: "auto", background: "linear-gradient(135deg,#f5c518,#ffdf6b)", color: "#04290f", fontWeight: 800, fontSize: 12, letterSpacing: 1.5, padding: "6px 14px", borderRadius: 999, boxShadow: "0 2px 8px rgba(0,0,0,.3)" }}>★ VIP</span>
        </div>
      </header>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "20px 16px 32px" }}>
        <div className="biz-search" style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "2px solid #bfdcc7", borderRadius: 999, padding: "10px 16px" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00872a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQ("");
              if (e.key === "Enter" && list.length > 0) router.push("/business/" + list[0].slug);
            }}
            placeholder="মডিউল খুঁজুন… (Ctrl+K)"
            aria-label="Search business modules"
            style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: 16, color: "#04290f" }}
          />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Clear search" style={{ border: "none", background: "#e9f4ec", color: "#04290f", borderRadius: 999, width: 28, height: 28, cursor: "pointer", fontSize: 14 }}>✕</button>
          )}
        </div>
        <p style={{ margin: "10px 4px 14px", color: "#355a40", fontSize: 13 }}>
          {q.trim() ? list.length + "টি মডিউল পাওয়া গেছে" : "আপনার ব্যবসার সব কাজ এক জায়গায়। একটি মডিউল বেছে নিন।"}
        </p>

        {list.length === 0 ? (
          <div style={{ background: "#fff", border: "1px solid #bfdcc7", borderRadius: 14, padding: 28, textAlign: "center", color: "#355a40" }}>কিছু পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন।</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 14 }}>
            {list.map((m) => (
              <Link key={m.slug} href={"/business/" + m.slug} className="biz-card" style={{ display: "block", background: "#fff", border: "1px solid #bfdcc7", borderRadius: 14, padding: 16, textDecoration: "none", color: "inherit" }}>
                <div style={{ fontSize: 30 }}>{m.icon}</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>{m.title}</div>
                <div style={{ fontSize: 13, color: "#355a40", marginTop: 4 }}>{m.desc}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
