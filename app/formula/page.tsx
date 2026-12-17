"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { jsPDF } from "jspdf";

import { FORMULA_CSS, parseFormula, renderHtml } from "../../lib/formula-parse.mjs";

const FONT_STACK = '"Noto Sans Bengali", system-ui, -apple-system, "Segoe UI", Arial, sans-serif';

const PALETTE: { label: string; insert: string; hint: string }[] = [
  { label: "a/b", insert: "\\frac{}{}", hint: "Fraction" },
  { label: "√", insert: "\\sqrt{}", hint: "Square root" },
  { label: "x²", insert: "^{}", hint: "Power" },
  { label: "x₂", insert: "_{}", hint: "Subscript" },
  { label: "∑", insert: "\\sum_{}^{}", hint: "Sum" },
  { label: "∏", insert: "\\prod_{}^{}", hint: "Product" },
  { label: "∫", insert: "\\int_{}^{}", hint: "Integral" },
  { label: "π", insert: "\\pi", hint: "Pi" },
  { label: "θ", insert: "\\theta", hint: "Theta" },
  { label: "α", insert: "\\alpha", hint: "Alpha" },
  { label: "±", insert: "\\pm", hint: "Plus-minus" },
  { label: "×", insert: "\\times", hint: "Times" },
  { label: "÷", insert: "\\div", hint: "Divide" },
  { label: "≤", insert: "\\leq", hint: "Less or equal" },
  { label: "≥", insert: "\\geq", hint: "Greater or equal" },
  { label: "≠", insert: "\\neq", hint: "Not equal" },
  { label: "∞", insert: "\\infty", hint: "Infinity" },
  { label: "→", insert: "\\rightarrow", hint: "Arrow" },
  { label: "text", insert: "\\text{}", hint: "Upright words" },
];

const SAMPLES: { label: string; value: string }[] = [
  { label: "Quadratic", value: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" },
  { label: "Pythagoras", value: "a^2 + b^2 = c^2" },
  { label: "Sum", value: "\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}" },
  { label: "Integral", value: "\\int_{0}^{\\infty} e^{-x} dx = 1" },
  { label: "Area", value: "A = \\pi r^2" },
];

export default function FormulaPage() {
  const [source, setSource] = useState("x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}");
  const [size, setSize] = useState(34);
  const [color, setColor] = useState("#0F172A");
  const [background, setBackground] = useState("#FFFFFF");
  const [transparent, setTransparent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const html = useMemo(() => renderHtml(parseFormula(source)), [source]);

  function insert(snippet: string) {
    const el = textRef.current;
    if (!el) {
      setSource((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? source.length;
    const end = el.selectionEnd ?? start;
    const next = source.slice(0, start) + snippet + source.slice(end);
    setSource(next);
    const caret = start + snippet.indexOf("{}") + 1;
    requestAnimationFrame(() => {
      el.focus();
      const at = snippet.includes("{}") ? caret : start + snippet.length;
      el.setSelectionRange(at, at);
    });
  }

  function formulaSvg() {
    const box = stageRef.current;
    const pad = 24;
    const width = Math.max(120, Math.ceil((box?.offsetWidth || 400) + pad * 2));
    const height = Math.max(80, Math.ceil((box?.offsetHeight || 120) + pad * 2));
    const bg = transparent ? "" : `<rect width="100%" height="100%" fill="${background}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <foreignObject width="100%" height="100%">
        <div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${transparent ? "transparent" : background};">
          <style>${FORMULA_CSS}</style>
          <div style="font-size:${size}px;color:${color};">${html}</div>
        </div>
      </foreignObject>
      ${bg}
    </svg>`;
  }

  async function raster(scale = 3) {
    const svg = formulaSvg();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Formula could not be drawn"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is not available");
      if (!transparent) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function downloadPng() {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      const canvas = await raster(3);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `formula-${new Date().toISOString().slice(0, 10)}.png`;
      link.click();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "PNG export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf() {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      const canvas = await raster(3);
      const widthMm = canvas.width / 12;
      const heightMm = canvas.height / 12;
      const doc = new jsPDF({
        unit: "mm",
        format: [widthMm, heightMm],
        orientation: widthMm > heightMm ? "landscape" : "portrait",
      });
      doc.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, widthMm, heightMm);
      doc.save(`formula-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "PDF export failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", background: "#F1F5F9", fontFamily: FONT_STACK, color: "#0F172A" }}>
      <style>{`
        ${FORMULA_CSS}
        @media print { .fx-toolbar { display: none !important; } }
      `}</style>

      <header
        className="fx-toolbar"
        style={{
          display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
          padding: "12px 20px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0",
        }}
      >
        <Link href="/" style={{ textDecoration: "none", color: "#1687E8", fontWeight: 700, fontSize: 13 }}>ALIMXL</Link>
        <strong style={{ fontSize: 15 }}>Formula</strong>
        <span style={{ fontSize: 12, color: "#64748B" }}>Write maths, export PNG or PDF</span>
        <span style={{ flex: 1 }} />
        <button
          type="button" onClick={downloadPng} disabled={busy}
          style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #1687E8", background: "#FFFFFF", color: "#0B5FA5", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
        >
          PNG
        </button>
        <button
          type="button" onClick={downloadPdf} disabled={busy}
          style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: busy ? "#94A3B8" : "#1687E8", color: "#FFFFFF", fontWeight: 700, fontSize: 13, cursor: busy ? "wait" : "pointer" }}
        >
          {busy ? "Working..." : "PDF"}
        </button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 280px", gap: 20, padding: 20, alignItems: "start" }}>
        <section style={{ display: "grid", gap: 14 }}>
          <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 16 }}>
            <textarea
              ref={textRef}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              spellCheck={false}
              rows={3}
              placeholder="Type a formula, e.g. \frac{a}{b}"
              style={{
                width: "100%", boxSizing: "border-box", resize: "vertical", padding: "10px 12px",
                border: "1px solid #CBD5E1", borderRadius: 8, fontFamily: "Consolas, monospace",
                fontSize: 14, color: "#0F172A", background: "#F8FAFC",
              }}
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
              {PALETTE.map((item) => (
                <button
                  key={item.label + item.hint}
                  type="button"
                  title={item.hint}
                  onClick={() => insert(item.insert)}
                  style={{
                    minWidth: 38, padding: "6px 9px", borderRadius: 7, border: "1px solid #E2E8F0",
                    background: "#FFFFFF", color: "#0F172A", fontSize: 13, cursor: "pointer",
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              background: transparent ? "repeating-conic-gradient(#EDF1F6 0% 25%, #FFFFFF 0% 50%) 50% / 18px 18px" : background,
              border: "1px solid #E2E8F0", borderRadius: 12, minHeight: 220,
              display: "flex", alignItems: "center", justifyContent: "center", padding: 28,
              overflow: "auto",
            }}
          >
            <div ref={stageRef} style={{ fontSize: size, color }} dangerouslySetInnerHTML={{ __html: html }} />
          </div>

          {notice && <p style={{ margin: 0, fontSize: 12, color: "#B91C1C" }}>{notice}</p>}
        </section>

        <aside style={{ display: "grid", gap: 12, background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 16 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#475467" }}>
            <span style={{ fontWeight: 600 }}>Font size ({size}px)</span>
            <input type="range" min={16} max={72} step={2} value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </label>

          <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#475467" }}>
            <span style={{ fontWeight: 600 }}>Text colour</span>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ height: 34, padding: 2, border: "1px solid #CBD5E1", borderRadius: 7, background: "#FFFFFF" }} />
          </label>

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#334155" }}>
            <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} />
            Transparent background
          </label>

          {!transparent && (
            <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#475467" }}>
              <span style={{ fontWeight: 600 }}>Background</span>
              <input type="color" value={background} onChange={(e) => setBackground(e.target.value)} style={{ height: 34, padding: 2, border: "1px solid #CBD5E1", borderRadius: 7, background: "#FFFFFF" }} />
            </label>
          )}

          <div style={{ borderTop: "1px solid #E2E8F0", paddingTop: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#475467", marginBottom: 6 }}>Examples</div>
            <div style={{ display: "grid", gap: 6 }}>
              {SAMPLES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setSource(sample.value)}
                  style={{
                    textAlign: "left", padding: "7px 10px", borderRadius: 7, border: "1px solid #E2E8F0",
                    background: "#F8FAFC", fontSize: 12, color: "#0F172A", cursor: "pointer",
                  }}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 11, color: "#94A3B8", lineHeight: 1.5 }}>
            Supports \frac, \sqrt, powers, subscripts, sums, integrals, Greek letters and \text. Exports keep the background you see.
          </p>
        </aside>
      </div>
    </main>
  );
}
