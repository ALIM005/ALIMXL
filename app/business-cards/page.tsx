"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import { buildSheets, layoutSlots, presetFor } from "../../lib/labels-engine.mjs";
import { exportLabelsPdf } from "../../lib/labels-pdf";

const FONT_STACK =
  '"Noto Sans Bengali", "Hind Siliguri", system-ui, -apple-system, "Segoe UI", Arial, sans-serif';

const CARD_PRESETS = ["business-card-85x54", "business-card-90x50"] as const;

type CardFields = {
  name: string;
  title: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  address: string;
};

const INITIAL: CardFields = {
  name: "H M Alim Uddin",
  title: "Managing Director",
  company: "ALIMXL",
  phone: "+880 1700 000000",
  email: "hello@alimxl.app",
  website: "www.alimxl.app",
  address: "12 Kazi Nazrul Avenue, Dhaka 1205",
};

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

export default function BusinessCardsPage() {
  const [presetId, setPresetId] = useState<string>(CARD_PRESETS[0]);
  const [fields, setFields] = useState<CardFields>(INITIAL);
  const [copies, setCopies] = useState(20);
  const [theme, setTheme] = useState("#0F3D5C");
  const [accent, setAccent] = useState("#D4AF37");
  const [nameSizeMm, setNameSizeMm] = useState(4.2);
  const [detailSizeMm, setDetailSizeMm] = useState(2.5);
  const [logo, setLogo] = useState<string | null>(null);
  const [logoWidthMm, setLogoWidthMm] = useState(14);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const preset = useMemo(() => presetFor(presetId), [presetId]);
  const layout = useMemo(() => layoutSlots(preset), [preset]);

  const items = useMemo(() => {
    const rest = [fields.title, fields.company, fields.phone, fields.email, fields.website, fields.address].filter(Boolean);
    return Array.from({ length: Math.max(1, copies) }, () => [fields.name, ...rest]);
  }, [fields, copies]);

  const sheets = useMemo(() => buildSheets(items, preset), [items, preset]);

  function onLogoFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return setNotice("Use a PNG, JPEG or WebP image.");
    if (file.size > 2 * 1024 * 1024) return setNotice("Logo must be smaller than 2 MB.");
    const reader = new FileReader();
    reader.onload = () => {
      setLogo(String(reader.result || ""));
      setNotice("");
    };
    reader.readAsDataURL(file);
  }

  async function downloadPdf() {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await exportLabelsPdf(sheets, {
        nameSizeMm, detailSizeMm, align: "left", color: theme, accent,
        bold: true, guides: false, fontFamily: FONT_STACK,
      }, { logo: logo ? { dataUrl: logo, widthMm: logoWidthMm } : null });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "PDF export failed.");
    } finally {
      setBusy(false);
    }
  }

  const cardW = preset.widthMm;
  const cardH = preset.heightMm;

  return (
    <main style={{ minHeight: "100vh", background: "#F1F5F9", fontFamily: FONT_STACK, color: "#0F172A" }}>
      <style>{`
        @media print {
          .cards-toolbar { display: none !important; }
          .cards-sheet { box-shadow: none !important; margin: 0 !important; page-break-after: always; }
          @page { margin: 0; }
        }
      `}</style>

      <header
        className="cards-toolbar"
        style={{
          display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
          padding: "12px 20px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0",
          position: "sticky", top: 0, zIndex: 5,
        }}
      >
        <Link href="/" style={{ textDecoration: "none", color: "#1687E8", fontWeight: 700, fontSize: 13 }}>ALIMXL</Link>
        <strong style={{ fontSize: 15 }}>Business Cards</strong>
        <span style={{ fontSize: 12, color: "#64748B" }}>{copies} cards · {sheets.length} sheet{sheets.length === 1 ? "" : "s"}</span>
        <span style={{ flex: 1 }} />
        <button
          type="button" onClick={downloadPdf} disabled={busy}
          style={{
            padding: "8px 16px", borderRadius: 8, border: "none",
            background: busy ? "#94A3B8" : "#1687E8", color: "#FFFFFF",
            fontWeight: 700, fontSize: 13, cursor: busy ? "wait" : "pointer",
          }}
        >
          {busy ? "Making PDF..." : "Download PDF"}
        </button>
        <button
          type="button" onClick={() => window.print()}
          style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #1687E8", background: "#FFFFFF", color: "#0B5FA5", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
        >
          Print
        </button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "320px minmax(0, 1fr)", gap: 20, padding: 20, alignItems: "start" }}>
        <aside className="cards-toolbar" style={{ display: "grid", gap: 11, background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 16 }}>
          <Field label="Card size">
            <select style={inputStyle} value={presetId} onChange={(e) => setPresetId(e.target.value)}>
              {CARD_PRESETS.map((id) => {
                const p = presetFor(id);
                return <option key={id} value={id}>{p.label}</option>;
              })}
            </select>
          </Field>

          <Field label="Name">
            <input style={inputStyle} value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} />
          </Field>
          <Field label="Title">
            <input style={inputStyle} value={fields.title} onChange={(e) => setFields({ ...fields, title: e.target.value })} />
          </Field>
          <Field label="Company">
            <input style={inputStyle} value={fields.company} onChange={(e) => setFields({ ...fields, company: e.target.value })} />
          </Field>
          <Field label="Phone">
            <input style={inputStyle} value={fields.phone} onChange={(e) => setFields({ ...fields, phone: e.target.value })} />
          </Field>
          <Field label="Email">
            <input style={inputStyle} value={fields.email} onChange={(e) => setFields({ ...fields, email: e.target.value })} />
          </Field>
          <Field label="Website">
            <input style={inputStyle} value={fields.website} onChange={(e) => setFields({ ...fields, website: e.target.value })} />
          </Field>
          <Field label="Address">
            <input style={inputStyle} value={fields.address} onChange={(e) => setFields({ ...fields, address: e.target.value })} />
          </Field>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Name size (mm)">
              <input style={inputStyle} type="number" min={2} max={8} step={0.2} value={nameSizeMm}
                onChange={(e) => setNameSizeMm(Math.min(8, Math.max(2, Number(e.target.value) || 2)))} />
            </Field>
            <Field label="Detail size (mm)">
              <input style={inputStyle} type="number" min={1.4} max={5} step={0.1} value={detailSizeMm}
                onChange={(e) => setDetailSizeMm(Math.min(5, Math.max(1.4, Number(e.target.value) || 1.4)))} />
            </Field>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Main colour">
              <input style={{ ...inputStyle, padding: 2, height: 34 }} type="color" value={theme} onChange={(e) => setTheme(e.target.value)} />
            </Field>
            <Field label="Accent">
              <input style={{ ...inputStyle, padding: 2, height: 34 }} type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
            </Field>
          </div>

          <Field label="Copies">
            <input style={inputStyle} type="number" min={1} max={500} value={copies}
              onChange={(e) => setCopies(Math.min(500, Math.max(1, Math.floor(Number(e.target.value) || 1))))} />
          </Field>

          <Field label="Logo (optional)">
            <div style={{ display: "flex", gap: 6 }}>
              <button type="button" onClick={() => fileRef.current?.click()}
                style={{ flex: 1, padding: "7px 8px", borderRadius: 7, border: "1px solid #CBD5E1", background: "#FFFFFF", fontSize: 12, cursor: "pointer" }}>
                {logo ? "Change logo" : "Upload logo"}
              </button>
              {logo && (
                <button type="button" onClick={() => setLogo(null)}
                  style={{ padding: "7px 10px", borderRadius: 7, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", fontSize: 12, cursor: "pointer" }}>
                  Remove
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onLogoFile} style={{ display: "none" }} />
          </Field>

          {logo && (
            <Field label={`Logo width (${logoWidthMm} mm)`}>
              <input type="range" min={6} max={30} step={1} value={logoWidthMm} onChange={(e) => setLogoWidthMm(Number(e.target.value))} />
            </Field>
          )}

          {notice && <p style={{ margin: 0, fontSize: 12, color: "#B91C1C" }}>{notice}</p>}
          <p style={{ margin: 0, fontSize: 11, color: "#94A3B8", lineHeight: 1.5 }}>
            {layout.perPage} cards fit on one {preset.paper.toUpperCase()} sheet. PDF uses the same layout for cutting.
          </p>
        </aside>

        <section style={{ display: "grid", gap: 20, justifyItems: "center" }}>
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748B" }}>
            <span>Card front — {cardW} × {cardH} mm</span>
            <span>Preview</span>
          </div>

          <div
            style={{
              width: `${cardW}mm`, height: `${cardH}mm`, background: "#FFFFFF",
              boxShadow: "0 6px 24px rgba(15, 23, 42, 0.18)", borderRadius: "1.5mm",
              padding: "5mm 6mm", boxSizing: "border-box", position: "relative",
              display: "flex", flexDirection: "column", justifyContent: "center", gap: "0.8mm",
              borderTop: `2.2mm solid ${theme}`, overflow: "hidden",
            }}
          >
            <div style={{ position: "absolute", right: "5mm", top: "4mm", width: "18mm", height: "1mm", background: accent, opacity: 0.9 }} />
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" style={{ width: `${logoWidthMm}mm`, maxHeight: "30%", objectFit: "contain", objectPosition: "left", marginBottom: "1mm" }} />
            )}
            <div style={{ fontSize: `${nameSizeMm}mm`, fontWeight: 700, color: theme, lineHeight: 1.1 }}>{fields.name}</div>
            <div style={{ fontSize: `${detailSizeMm}mm`, color: accent, fontWeight: 600 }}>{fields.title}</div>
            <div style={{ height: "0.4mm" }} />
            <div style={{ fontSize: `${detailSizeMm}mm`, color: "#334155", lineHeight: 1.35 }}>
              {fields.phone && <div>{fields.phone}</div>}
              {fields.email && <div>{fields.email}</div>}
              {fields.website && <div style={{ color: theme }}>{fields.website}</div>}
            </div>
            <div style={{ fontSize: `${detailSizeMm * 0.92}mm`, color: "#64748B", marginTop: "1mm", lineHeight: 1.3 }}>
              {fields.company}{fields.company && fields.address ? " · " : ""}{fields.address}
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 12, color: "#94A3B8", textAlign: "center", maxWidth: 460 }}>
            The PDF below repeats this design on {layout.perPage} cards per sheet with {preset.gapXMm} mm gaps for cutting.
          </p>

          <div style={{ display: "grid", gap: 16, justifyItems: "center" }}>
            {sheets.slice(0, 2).map((sheet) => (
              <div key={sheet.number} className="cards-sheet"
                style={{
                  position: "relative",
                  width: `${sheet.paper.widthMm}mm`, height: `${sheet.paper.heightMm}mm`,
                  background: "#FFFFFF", boxShadow: "0 2px 14px rgba(15, 23, 42, 0.12)",
                  zoom: 0.55, flexShrink: 0,
                }}
              >
                {sheet.slots.map((slot) => (
                  <div key={slot.index}
                    style={{
                      position: "absolute", left: `${slot.xMm}mm`, top: `${slot.yMm}mm`,
                      width: `${slot.widthMm}mm`, height: `${slot.heightMm}mm`,
                      border: "0.15mm dashed #E2E8F0", boxSizing: "border-box",
                      display: "flex", flexDirection: "column", justifyContent: "center",
                      gap: "0.3mm", padding: "2mm 3mm", overflow: "hidden",
                      borderTop: `1mm solid ${theme}`,
                    }}
                  >
                    <div style={{ fontSize: "2.6mm", fontWeight: 700, color: theme, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{slot.item[0]}</div>
                    <div style={{ fontSize: "1.7mm", color: accent, whiteSpace: "nowrap", overflow: "hidden" }}>{slot.item[1]}</div>
                    <div style={{ fontSize: "1.5mm", color: "#475569", whiteSpace: "nowrap", overflow: "hidden" }}>{slot.item[3]}</div>
                  </div>
                ))}
              </div>
            ))}
            {sheets.length > 2 && (
              <div style={{ fontSize: 12, color: "#64748B" }}>+ {sheets.length - 2} more sheet{sheets.length - 2 === 1 ? "" : "s"} in the PDF</div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
