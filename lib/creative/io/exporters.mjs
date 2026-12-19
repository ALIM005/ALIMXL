// ALIMXL Creative - Floor 5 (Production): import/export pipeline registry. One place that says what can go in and out.
// "ready" formats have a working function; others are listed so the UI and docs never lie.
export const EXPORTERS = Object.freeze([
  { id: "json", label: "ALIMXL Creative (.alimxl-creative.json)", direction: "both", status: "ready" },
  { id: "svg", label: "SVG (mm, bleed, crop marks)", direction: "export", status: "ready" },
  { id: "png", label: "PNG (300 dpi, canvas)", direction: "export", status: "ready" },
  { id: "pdf", label: "Print PDF (TrimBox/BleedBox, vector)", direction: "export", status: "partial", note: "Shapes OK. Bangla text needs outlines (HarfBuzz) first." },
  { id: "pdfx", label: "PDF/X-1a (CMYK, embedded profile)", direction: "export", status: "planned" },
  { id: "svg-import", label: "SVG import", direction: "import", status: "planned" },
  { id: "image-place", label: "Place PNG/JPG", direction: "import", status: "planned" },
  { id: "ai-import", label: "AI / PDF import", direction: "import", status: "planned" },
  { id: "cdr", label: "CorelDRAW import (via SVG/PDF)", direction: "import", status: "planned" },
]);
export const exportersReady = () => EXPORTERS.filter((e) => e.status === "ready");
