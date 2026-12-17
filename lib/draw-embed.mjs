// ALIMXL Draw: helpers for putting a drawing inside another document (Write, Spreadsheet, Present).
// The drawing is cropped to what is on the page, so a small sketch does not arrive as a huge empty picture.
import { getBounds } from "./draw-ops.mjs";

export const EMBED_MAX_SIDE = 1600;
export const EMBED_PADDING = 16;

// Pixel size for the picture: sharper than the page (up to 2x), never larger than maxSide.
export function rasterSize(width, height, maxSide = EMBED_MAX_SIDE) {
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  const scale = Math.min(2, maxSide / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

// The part of the page that holds visible objects, plus padding, clamped to the page.
export function contentBox(doc, padding = EMBED_PADDING) {
  const hiddenLayers = new Set(doc.layers.filter((l) => !l.visible).map((l) => l.id));
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const o of doc.objects) {
    if (o.hidden || hiddenLayers.has(o.layer)) continue;
    const b = getBounds(o);
    const half = o.style.stroke === "none" ? 0 : o.style.strokeWidth / 2;
    minX = Math.min(minX, b.x - half);
    minY = Math.min(minY, b.y - half);
    maxX = Math.max(maxX, b.x + b.w + half);
    maxY = Math.max(maxY, b.y + b.h + half);
  }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, w: doc.page.width, h: doc.page.height };
  const x = Math.max(0, minX - padding);
  const y = Math.max(0, minY - padding);
  const right = Math.min(doc.page.width, maxX + padding);
  const bottom = Math.min(doc.page.height, maxY + padding);
  if (right - x < 1 || bottom - y < 1) return { x: 0, y: 0, w: doc.page.width, h: doc.page.height };
  return { x, y, w: right - x, h: bottom - y };
}

const round = (v) => Math.round(v * 100) / 100;

// Re-frame an SVG made by documentToSvg: show only `box`, drawn at `size` pixels.
export function cropSvg(svg, box, size) {
  return svg.replace(
    /^<svg ([^>]*?)width="[^"]*" height="[^"]*" viewBox="[^"]*">/,
    '<svg $1width="' + size.width + '" height="' + size.height + '" viewBox="' + round(box.x) + " " + round(box.y) + " " + round(box.w) + " " + round(box.h) + '">',
  );
}

export function embedAltText(doc) {
  return doc.name && doc.name.trim() ? doc.name.trim() : "Drawing";
}
