// ALIMXL Creative: print-ready PDF (vector). Uses pdf-lib (already a dependency).
// Page = trim + bleed. TrimBox/BleedBox are set so print shops' RIPs read them. 1 mm = 2.834645669 pt.
// Bangla text MUST be converted to outlines (HarfBuzz via lib/bn-shaping.ts) before drawing; see TODO below.
import { PDFDocument } from "pdf-lib";
import { pathToD } from "./creative-path.mjs";

export const MM = 72 / 25.4;
const rgb01 = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export async function artboardToPdf(doc, artboard, { bleed = true, textToPath = null } = {}) {
  const { rgb, PDFName } = await import("pdf-lib");
  const b = bleed ? artboard.bleed : 0;
  const W = (artboard.w + b * 2) * MM, H = (artboard.h + b * 2) * MM;
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([W, H]);
  page.setBleedBox(0, 0, W, H);
  page.setTrimBox(b * MM, b * MM, artboard.w * MM, artboard.h * MM);
  const ox = artboard.x - b, oy = artboard.y - b;
  // PDF y-axis points up; page.drawSvgPath flips with its own y, so we pass absolute coordinates and a scale.
  const place = (d, o) => {
    const fill = o.fill ? rgb(...rgb01(o.fill)) : undefined, stroke = o.stroke ? rgb(...rgb01(o.stroke)) : undefined;
    page.drawSvgPath(d, { x: -ox * MM, y: H + oy * MM, scale: MM, color: fill, borderColor: stroke, borderWidth: (o.strokeWidth || 0) * MM, opacity: o.opacity, borderOpacity: o.opacity });
  };
  for (const l of doc.layers) {
    if (!l.visible) continue;
    for (const o of l.objects) {
      if (o.type === "rect") place(`M${o.x} ${o.y}h${o.w}v${o.h}h${-o.w}Z`, o);
      else if (o.type === "ellipse") { const rx = o.w / 2, ry = o.h / 2; place(`M${o.x} ${o.y + ry}a${rx} ${ry} 0 1 0 ${o.w} 0a${rx} ${ry} 0 1 0 ${-o.w} 0Z`, o); }
      else if (o.type === "path") place(pathToD(o.nodes, o.closed), o);
      else if (o.type === "text" && textToPath) place(await textToPath(o), { ...o, stroke: null });
      // TODO: text without textToPath is skipped on purpose (no wrong-glyph Bangla in print).
    }
  }
  void PDFName;
  return pdf.save();
}
