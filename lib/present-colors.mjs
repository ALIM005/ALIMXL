export function normalizeHex(value) {
  if (typeof value !== "string") return null;
  const s = value.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(s)) return "#" + s.split("").map((c) => c + c).join("").toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(s)) return "#" + s.toUpperCase();
  return null;
}

export function hslToHex(h, s, l) {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return ("#" + to(f(0)) + to(f(8)) + to(f(4))).toUpperCase();
}

export const PALETTE_HUES = [48, 38, 26, 10, 350, 322, 285, 258, 218, 180, 142, 86];
const LIGHTNESS = [92, 82, 70, 58, 47, 37, 27, 17];

export function buildPalette() {
  const grays = Array.from({ length: 12 }, (_, i) => hslToHex(0, 0, Math.round((i / 11) * 100)));
  const rows = LIGHTNESS.map((l) => PALETTE_HUES.map((h) => hslToHex(h, l >= 80 ? 70 : l >= 60 ? 78 : 85, l)));
  return [grays, ...rows];
}

export const PALETTE = buildPalette();

export function pushRecent(list, color, max = 8) {
  const valid = (Array.isArray(list) ? list : []).map(normalizeHex).filter(Boolean);
  const c = normalizeHex(color);
  if (!c) return valid.slice(0, max);
  return [c, ...valid.filter((x) => x !== c)].slice(0, max);
}
