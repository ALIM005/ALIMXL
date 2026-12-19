// ALIMXL Creative - Floor 1 (Foundation): units. Internal unit is always millimetres.
export const UNITS = Object.freeze({ mm: 1, cm: 10, m: 1000, in: 25.4, pt: 25.4 / 72, px: 25.4 / 96, ft: 304.8, pc: 25.4 / 6 });
export const UNIT_NAMES = Object.freeze(Object.keys(UNITS));
export function convert(value, from, to) {
  if (!(from in UNITS) || !(to in UNITS)) throw new Error(`Unknown unit: ${from} -> ${to}`);
  return Math.round(((value * UNITS[from]) / UNITS[to]) * 1e9) / 1e9;
}
export const toMm = (v, unit) => convert(v, unit, "mm");
export const fromMm = (v, unit) => convert(v, "mm", unit);
// "12.5 in", "3ft", "40" (default unit) -> mm. Returns null when it cannot be read.
export function parseLength(text, defaultUnit = "mm") {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*([a-z]*)\s*$/i.exec(String(text));
  if (!m) return null;
  const unit = m[2] ? m[2].toLowerCase() : defaultUnit;
  return unit in UNITS ? toMm(parseFloat(m[1]), unit) : null;
}
