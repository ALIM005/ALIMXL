"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import {
  LABEL_PRESETS,
  buildSheets,
  layoutSlots,
  presetFor,
} from "../../lib/labels-engine.mjs";
import { exportLabelsPdf } from "../../lib/labels-pdf";

type Align = "left" | "center" | "right";

const FONT_STACK =
  '"Noto Sans Bengali", "Hind Siliguri", system-ui, -apple-system, "Segoe UI", Arial, sans-serif';

const DEFAULT_LINES = [
  "H M Alim Uddin|Managing Director|ALIMXL",
  "Rahima Khatun|Accounts Officer|ALIMXL",
  "Office: 12 Kazi Nazrul Avenue, Dhaka 1205",
].join("\n");

function parseRows(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split("|").map((part) => part.trim()));
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#475467" }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      {children}
    </label>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "7px 9px",
  border: "1px solid #CBD5E1",
  borderRadius: 7,
  fontSize: 13,
  background: "#FFFFFF",
  color: "#0F172A",
};

export default function LabelsPage() {
  const [presetId, setPresetId] = useState(LABEL_PRESETS[0].id);
  const [lines, setLines] = useState(DEFAULT_LINES);
  const [nameSizeMm, setNameSizeMm] = useState(3.4);
  const [detailSizeMm, setDetailSizeMm] = useState(2.4);
  const [align, setAlign] = useState<Align>("left");
  const [color, setColor] = useState("#0F172A");
  const [accent, setAccent] = useState("#1687E8");
  const [bold, setBold] = useState(true);
  const [guides, setGuides] = useState(true);
  const [startSlot, setStartSlot] = useState(0);
  const [copies, setCopies] = useState(1);
  const [logo, setLogo] = useState<string | null>(null);
  const [logoWidthMm, setLogoWidthMm] = useState(12);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  function onLogoFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setNotice("Use a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setNotice("Logo must be smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogo(String(reader.result || ""));
      setNotice("");
    };
    reader.onerror = () => setNotice("Logo could not be read.");
    reader.readAsDataURL(file);
  }

  async function downloadPdf() {
    if (sheets.length === 0 || busy) return;
    setBusy(true);
    setNotice("");
    try {
      await exportLabelsPdf(sheets, {
        nameSizeMm, detailSizeMm, align, color, accent, bold, guides,
        fontFamily: FONT_STACK,
      }, { logo: logo ? { dataUrl: logo, widthMm: logoWidthMm } : null });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "PDF export failed.");
    } finally {
      setBusy(false);
    }
  }

  const preset = useMemo(() => presetFor(presetId), [presetId]);
  const layout = useMemo(() => layoutSlots(preset), [preset]);

  const rows = useMemo(() => {
    const base = parseRows(lines);
    if (copies <= 1) return base;
    const repeated: string[][] = [];
    for (let i = 0; i < copies; i += 1) repeated.push(...base);
    return repeated;
  }, [lines, copies]);

  const perPage = layout.perPage;
  // React Compiler is not enabled in this project; the manual memo is intentional.
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const sheets = useMemo(
    () => buildSheets(rows, preset, { startSlot: Math.min(startSlot, perPage - 1) }),
    [rows, preset, startSlot, perPage],
  );

  return (
    <main style={{ minHeight: "100vh", background: "#F1F5F9", fontFamily: FONT_STACK, color: "#0F172A" }}>
      <style>{`
        @media print {
          body { background: #FFFFFF !important; }
          .labels-toolbar, .labels-preview-head { display: none !important; }
          .labels-sheet { box-shadow: none !important; margin: 0 !important; page-break-after: always; }
          .labels-sheet:last-child { page-break-after: auto; }
          @page { margin: 0; }
        }
      `}</style>

      <header
        className="labels-toolbar"
        style={{
          display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
          padding: "12px 20px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0",
          position: "sticky", top: 0, zIndex: 5,
        }}
      >
        <Link href="/" style={{ textDecoration: "none", color: "#1687E8", fontWeight: 700, fontSize: 13 }}>
          ALIMXL
        </Link>
        <strong style={{ fontSize: 15 }}>Labels</strong>
        <span style={{ fontSize: 12, color: "#64748B" }}>
          {layout.perPage} per sheet · {sheets.length} sheet{sheets.length === 1 ? "" : "s"}
        </span>
        <span style={{ flex: 1 }} />
        <button
          type="button"
          onClick={downloadPdf}
          disabled={sheets.length === 0 || busy}
          style={{
            padding: "8px 16px", borderRadius: 8, border: "1px solid #1687E8",
            background: "#FFFFFF", color: "#0B5FA5",
            fontWeight: 700, fontSize: 13,
            cursor: sheets.length && !busy ? "pointer" : "not-allowed",
          }}
        >
          {busy ? "Making PDF..." : "Download PDF"}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={sheets.length === 0}
          style={{
            padding: "8px 16px", borderRadius: 8, border: "none",
            background: sheets.length ? "#1687E8" : "#94A3B8", color: "#FFFFFF",
            fontWeight: 700, fontSize: 13, cursor: sheets.length ? "pointer" : "not-allowed",
          }}
        >
          Print / PDF
        </button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "300px minmax(0, 1fr)", gap: 20, padding: 20, alignItems: "start" }}>
        <aside
          className="labels-toolbar"
          style={{
            display: "grid", gap: 12, background: "#FFFFFF", border: "1px solid #E2E8F0",
            borderRadius: 12, padding: 16,
          }}
        >
          <Field label="Label sheet">
            <select style={inputStyle} value={presetId} onChange={(e) => setPresetId(e.target.value)}>
              {LABEL_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </Field>

          <Field label={`Label size ${preset.widthMm} × ${preset.heightMm} mm`}>
            <span style={{ fontSize: 12, color: "#64748B" }}>
              {layout.slots.length} labels per page ({preset.columns} × {preset.rows})
            </span>
          </Field>

          <Field label="Text (one label per line, use | to split lines)">
            <textarea
              style={{ ...inputStyle, minHeight: 128, resize: "vertical", fontFamily: "inherit" }}
              value={lines}
              onChange={(e) => setLines(e.target.value)}
              spellCheck={false}
            />
          </Field>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Name size (mm)">
              <input
                style={inputStyle} type="number" min={1.5} max={10} step={0.2}
                value={nameSizeMm}
                onChange={(e) => setNameSizeMm(Math.min(10, Math.max(1.5, Number(e.target.value) || 1.5)))}
              />
            </Field>
            <Field label="Detail size (mm)">
              <input
                style={inputStyle} type="number" min={1.2} max={8} step={0.2}
                value={detailSizeMm}
                onChange={(e) => setDetailSizeMm(Math.min(8, Math.max(1.2, Number(e.target.value) || 1.2)))}
              />
            </Field>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Text colour">
              <input style={{ ...inputStyle, padding: 2, height: 34 }} type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </Field>
            <Field label="Accent">
              <input style={{ ...inputStyle, padding: 2, height: 34 }} type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
            </Field>
          </div>

          <Field label="Alignment">
            <div style={{ display: "flex", gap: 6 }}>
              {(["left", "center", "right"] as Align[]).map((a) => (
                <button
                  key={a} type="button" onClick={() => setAlign(a)}
                  style={{
                    flex: 1, padding: "6px 0", borderRadius: 6, fontSize: 12, cursor: "pointer",
                    border: `1px solid ${align === a ? "#1687E8" : "#CBD5E1"}`,
                    background: align === a ? "#E8F2FD" : "#FFFFFF",
                    color: align === a ? "#0B5FA5" : "#334155", fontWeight: 600,
                  }}
                >
                  {a[0].toUpperCase() + a.slice(1)}
                </button>
              ))}
            </div>
          </Field>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Start slot">
              <input
                style={inputStyle} type="number" min={0} max={layout.perPage - 1}
                value={startSlot}
                onChange={(e) => setStartSlot(Math.min(layout.perPage - 1, Math.max(0, Math.floor(Number(e.target.value) || 0))))}
              />
            </Field>
            <Field label="Copies each">
              <input
                style={inputStyle} type="number" min={1} max={200}
                value={copies}
                onChange={(e) => setCopies(Math.min(200, Math.max(1, Math.floor(Number(e.target.value) || 1))))}
              />
            </Field>
          </div>

          <Field label="Logo (optional)">
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                style={{ flex: 1, padding: "7px 8px", borderRadius: 7, border: "1px solid #CBD5E1", background: "#FFFFFF", fontSize: 12, cursor: "pointer" }}
              >
                {logo ? "Change logo" : "Upload logo"}
              </button>
              {logo && (
                <button
                  type="button"
                  onClick={() => setLogo(null)}
                  style={{ padding: "7px 10px", borderRadius: 7, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", fontSize: 12, cursor: "pointer" }}
                >
                  Remove
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onLogoFile} style={{ display: "none" }} />
          </Field>

          {logo && (
            <Field label={`Logo width (${logoWidthMm} mm)`}>
              <input
                type="range" min={6} max={30} step={1} value={logoWidthMm}
                onChange={(e) => setLogoWidthMm(Number(e.target.value))}
              />
            </Field>
          )}

          {notice && (
            <p style={{ margin: 0, fontSize: 12, color: "#B91C1C" }}>{notice}</p>
          )}

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#334155" }}>
            <input type="checkbox" checked={bold} onChange={(e) => setBold(e.target.checked)} />
            Bold name
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#334155" }}>
            <input type="checkbox" checked={guides} onChange={(e) => setGuides(e.target.checked)} />
            Cutting guides
          </label>

          <p style={{ margin: 0, fontSize: 11, color: "#94A3B8", lineHeight: 1.5 }}>
            Start slot lets a partly used sheet continue where the previous run stopped.
          </p>
        </aside>

        <section style={{ display: "grid", gap: 18, justifyItems: "center" }}>
          <div className="labels-preview-head" style={{ width: "100%", display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748B" }}>
            <span>Preview — {preset.label}</span>
            <span>{sheets.length === 0 ? "No labels yet" : `${rows.length} label${rows.length === 1 ? "" : "s"}`}</span>
          </div>

          {sheets.map((sheet) => (
            <div
              key={sheet.number}
              className="labels-sheet"
              style={{
                position: "relative",
                width: `${sheet.paper.widthMm}mm`,
                height: `${sheet.paper.heightMm}mm`,
                background: "#FFFFFF",
                boxShadow: "0 2px 14px rgba(15, 23, 42, 0.12)",
                zoom: 0.72,
                flexShrink: 0,
              }}
            >
              {sheet.slots.map((slot) => {
                const [name, ...rest] = slot.item;
                return (
                  <div
                    key={slot.index}
                    style={{
                      position: "absolute",
                      left: `${slot.xMm}mm`,
                      top: `${slot.yMm}mm`,
                      width: `${slot.widthMm}mm`,
                      height: `${slot.heightMm}mm`,
                      boxSizing: "border-box",
                      padding: "2.2mm 3mm",
                      overflow: "hidden",
                      border: guides ? "0.2mm dashed #CBD5E1" : "none",
                      borderRadius: 1.2,
                      display: "flex",
                      alignItems: "center",
                      gap: "1.6mm",
                      textAlign: align,
                      color,
                    }}
                  >
                    {logo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logo}
                        alt=""
                        style={{ width: `${logoWidthMm}mm`, maxHeight: "80%", objectFit: "contain", flexShrink: 0 }}
                      />
                    )}
                    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: "0.6mm", minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: `${nameSizeMm}mm`,
                        lineHeight: 1.15,
                        fontWeight: bold ? 700 : 500,
                        color,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {name}
                    </div>
                    {rest.map((line, i) => (
                      <div
                        key={i}
                        style={{
                          fontSize: `${detailSizeMm}mm`,
                          lineHeight: 1.2,
                          color: i === rest.length - 1 ? accent : "#475569",
                          overflow: "hidden",
                          whiteSpace: "nowrap",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {line}
                      </div>
                    ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

          {sheets.length === 0 && (
            <div style={{ padding: 40, color: "#94A3B8", fontSize: 13 }}>
              Type one label per line on the left to see the sheet.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
