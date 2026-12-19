// ALIMXL Creative - Floor 1 (Foundation): colour. Document colours are stored as #rrggbb.
// CMYK here is the simple device conversion (good for display and shop-floor values).
// ICC profile based conversion (e.g. FOGRA/SWOP) is a later, separate module: see features.mjs "color-icc".
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export function hexToRgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
export const rgbToHex = ({ r, g, b }) => "#" + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
export function rgbToCmyk({ r, g, b }) {
  const R = r / 255, G = g / 255, B = b / 255, k = 1 - Math.max(R, G, B);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  const f = (v) => Math.round(((1 - v - k) / (1 - k)) * 100);
  return { c: f(R), m: f(G), y: f(B), k: Math.round(k * 100) };
}
export function cmykToRgb({ c, m, y, k }) {
  const K = 1 - clamp(k / 100);
  return { r: Math.round(255 * (1 - clamp(c / 100)) * K), g: Math.round(255 * (1 - clamp(m / 100)) * K), b: Math.round(255 * (1 - clamp(y / 100)) * K) };
}
export const hexToCmyk = (hex) => { const rgb = hexToRgb(hex); return rgb ? rgbToCmyk(rgb) : null; };
export const cmykLabel = (hex) => { const c = hexToCmyk(hex); return c ? `C${c.c} M${c.m} Y${c.y} K${c.k}` : "-"; };

// Default swatches (print-shop friendly + the ALIMXL brand blues/reds).
export const DEFAULT_SWATCHES = Object.freeze([
  { name: "White", hex: "#ffffff" }, { name: "Black", hex: "#111827" }, { name: "Brand Blue", hex: "#1d4ed8" },
  { name: "Cyan", hex: "#06b6d4" }, { name: "Sky", hex: "#0ea5e9" }, { name: "Magenta", hex: "#ec4899" },
  { name: "Red", hex: "#e11d48" }, { name: "Orange", hex: "#f59e0b" }, { name: "Green", hex: "#16a34a" }, { name: "Grey", hex: "#6b7280" },
]);
