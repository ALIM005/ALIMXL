"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import { HTML_STARTERS, buildDocument } from "../../lib/html-doc.mjs";

const MONO = 'Consolas, "Courier New", monospace';

export default function HtmlDocumentPage() {
  const [starterId, setStarterId] = useState("blank");
  const [title, setTitle] = useState("Untitled document");
  const [body, setBody] = useState<string>(HTML_STARTERS[0].body);
  const [css, setCss] = useState<string>(HTML_STARTERS[0].css);
  const [tab, setTab] = useState<"body" | "css">("body");
  const [preview, setPreview] = useState(true);
  const [notice, setNotice] = useState("");
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  const document_ = useMemo(
    () => buildDocument({ title, body, css }),
    [title, body, css],
  );

  function loadStarter(id: string) {
    const starter = HTML_STARTERS.find((s) => s.id === id);
    if (!starter) return;
    setStarterId(id);
    setTitle(starter.title);
    setBody(starter.body);
    setCss(starter.css);
    setNotice("");
  }

  function download() {
    const blob = new Blob([document_], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safe = (title || "document").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "document";
    link.href = url;
    link.download = `${safe}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setNotice("Saved as .html");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(document_);
      setNotice("HTML copied to clipboard");
    } catch {
      setNotice("Copy is blocked by the browser. Use Download instead.");
    }
  }

  function openPreview() {
    const win = window.open("", "_blank");
    if (!win) return setNotice("Allow pop-ups to open the preview.");
    win.document.open();
    win.document.write(document_);
    win.document.close();
    setNotice("");
  }

  return (
    <main style={{ minHeight: "100vh", background: "#F1F5F9", fontFamily: 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif', color: "#0F172A" }}>
      <header
        style={{
          display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
          padding: "12px 20px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0",
        }}
      >
        <Link href="/" style={{ textDecoration: "none", color: "#1687E8", fontWeight: 700, fontSize: 13 }}>ALIMXL</Link>
        <strong style={{ fontSize: 15 }}>HTML Document</strong>
        <select
          value={starterId}
          onChange={(e) => loadStarter(e.target.value)}
          style={{ padding: "6px 8px", borderRadius: 7, border: "1px solid #CBD5E1", fontSize: 12, background: "#FFFFFF" }}
        >
          {HTML_STARTERS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Page title"
          style={{ padding: "6px 9px", borderRadius: 7, border: "1px solid #CBD5E1", fontSize: 13, minWidth: 180 }}
        />
        <span style={{ flex: 1 }} />
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#475467" }}>
          <input type="checkbox" checked={preview} onChange={(e) => setPreview(e.target.checked)} />
          Preview
        </label>
        <button type="button" onClick={copy}
          style={{ padding: "7px 12px", borderRadius: 8, border: "1px solid #CBD5E1", background: "#FFFFFF", fontSize: 12, cursor: "pointer" }}>
          Copy
        </button>
        <button type="button" onClick={openPreview}
          style={{ padding: "7px 12px", borderRadius: 8, border: "1px solid #CBD5E1", background: "#FFFFFF", fontSize: 12, cursor: "pointer" }}>
          Open
        </button>
        <button type="button" onClick={download}
          style={{ padding: "7px 14px", borderRadius: 8, border: "none", background: "#1687E8", color: "#FFFFFF", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
          Download .html
        </button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: preview ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)", gap: 14, padding: 16 }}>
        <section style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, overflow: "hidden", display: "grid", gridTemplateRows: "auto 1fr" }}>
          <div style={{ display: "flex", borderBottom: "1px solid #E2E8F0" }}>
            {(["body", "css"] as const).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setTab(name)}
                style={{
                  padding: "9px 16px", border: "none", background: tab === name ? "#F1F5F9" : "#FFFFFF",
                  fontWeight: 700, fontSize: 12, color: tab === name ? "#0B5FA5" : "#64748B",
                  borderBottom: tab === name ? "2px solid #1687E8" : "2px solid transparent", cursor: "pointer",
                }}
              >
                {name === "body" ? "Content (HTML)" : "Styles (CSS)"}
              </button>
            ))}
            <span style={{ flex: 1 }} />
            <span style={{ padding: "9px 14px", fontSize: 11, color: "#94A3B8" }}>
              {tab === "body" ? `${body.split("\n").length} lines` : `${css.split("\n").length} lines`}
            </span>
          </div>
          <textarea
            value={tab === "body" ? body : css}
            onChange={(e) => (tab === "body" ? setBody(e.target.value) : setCss(e.target.value))}
            spellCheck={false}
            style={{
              width: "100%", height: "calc(100vh - 148px)", border: "none", outline: "none", resize: "none",
              padding: 14, fontFamily: MONO, fontSize: 13, lineHeight: 1.55, color: "#0F172A", background: "#FBFDFF",
            }}
          />
        </section>

        {preview && (
          <section style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, overflow: "hidden", display: "grid", gridTemplateRows: "auto 1fr" }}>
            <div style={{ display: "flex", alignItems: "center", padding: "9px 14px", borderBottom: "1px solid #E2E8F0", fontSize: 12, color: "#64748B" }}>
              Live preview
              <span style={{ flex: 1 }} />
              {notice && <span style={{ color: "#0B5FA5" }}>{notice}</span>}
            </div>
            <iframe
              ref={frameRef}
              title="HTML preview"
              srcDoc={document_}
              sandbox="allow-same-origin"
              style={{ width: "100%", height: "calc(100vh - 148px)", border: "none", background: "#FFFFFF" }}
            />
          </section>
        )}
      </div>

      {!preview && notice && (
        <p style={{ margin: "0 20px 16px", fontSize: 12, color: "#0B5FA5" }}>{notice}</p>
      )}

      <p style={{ margin: "0 20px 20px", fontSize: 11, color: "#94A3B8" }}>
        The preview runs sandboxed. Downloaded files open in any browser and can be printed to PDF.
      </p>
    </main>
  );
}
