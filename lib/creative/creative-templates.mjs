// ALIMXL Creative: print presets (mm). Single source of truth, like lib/document-types.mjs.
// Never type a size inside a component. Add a preset here and it appears in New > Template.
const RAW = [
  { id: "visiting-card", label: "ভিজিটিং কার্ড / Visiting Card", w: 90, h: 55, bleed: 3, safe: 3, group: "card" },
  { id: "visiting-card-us", label: "Visiting Card (3.5x2 in)", w: 88.9, h: 50.8, bleed: 3, safe: 3, group: "card" },
  { id: "id-card", label: "আইডি কার্ড / ID Card (CR80)", w: 54, h: 85.6, bleed: 3, safe: 3, group: "card" },
  { id: "cash-memo-a5", label: "ক্যাশ মেমো / Cash Memo A5", w: 148, h: 210, bleed: 3, safe: 5, group: "form" },
  { id: "cash-memo-a6", label: "ক্যাশ মেমো / Cash Memo A6", w: 105, h: 148, bleed: 3, safe: 4, group: "form" },
  { id: "letterhead-a4", label: "লেটারহেড / Letterhead A4", w: 210, h: 297, bleed: 3, safe: 10, group: "form" },
  { id: "flyer-a5", label: "লিফলেট / Flyer A5", w: 148, h: 210, bleed: 3, safe: 5, group: "flyer" },
  { id: "flyer-a4", label: "লিফলেট / Flyer A4", w: 210, h: 297, bleed: 3, safe: 5, group: "flyer" },
  { id: "flyer-dl", label: "লিফলেট / Flyer DL", w: 99, h: 210, bleed: 3, safe: 5, group: "flyer" },
  { id: "poster-a3", label: "পোস্টার / Poster A3", w: 297, h: 420, bleed: 3, safe: 8, group: "poster" },
  { id: "poster-a2", label: "পোস্টার / Poster A2", w: 420, h: 594, bleed: 3, safe: 8, group: "poster" },
  { id: "poster-18x24", label: "পোস্টার / Poster 18x24 in", w: 457.2, h: 609.6, bleed: 3, safe: 10, group: "poster" },
  { id: "banner-3x2", label: "ব্যানার / Banner 3x2 ft", w: 914.4, h: 609.6, bleed: 10, safe: 25, group: "banner" },
  { id: "banner-6x3", label: "ব্যানার / Banner 6x3 ft", w: 1828.8, h: 914.4, bleed: 10, safe: 25, group: "banner" },
  { id: "banner-8x4", label: "ব্যানার / Banner 8x4 ft", w: 2438.4, h: 1219.2, bleed: 10, safe: 30, group: "banner" },
];
export const PRINT_TEMPLATES = Object.freeze(RAW.map((t) => Object.freeze({ ...t })));
export const getTemplate = (id) => PRINT_TEMPLATES.find((t) => t.id === id) || null;
export const FT = 304.8;
export const mmToPx = (mm, dpi = 96) => (mm / 25.4) * dpi;
export const inchToMm = (i) => i * 25.4;
export function artboardFromTemplate(id) {
  const t = getTemplate(id);
  return t ? { name: t.label, x: 0, y: 0, w: t.w, h: t.h, bleed: t.bleed, safe: t.safe } : null;
}
