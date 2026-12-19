// ALIMXL Creative: SVG export for one artboard. Text is XML-escaped; every other value is a validated number, hex colour or fixed word.
import { pathToD } from "./creative-path.mjs";

const n = (v) => (Number.isFinite(v) ? +v.toFixed(3) : 0);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
const paint = (o) => `fill="${o.fill || "none"}" stroke="${o.stroke || "none"}" stroke-width="${n(o.strokeWidth)}" opacity="${n(o.opacity)}"`;
const rot = (o) => (o.rotation ? ` transform="rotate(${n(o.rotation)} ${n(o.x + o.w / 2)} ${n(o.y + o.h / 2)})"` : "");

function shapeSvg(o) {
  if (o.type === "rect") return `<rect x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}" ${paint(o)}${rot(o)}/>`;
  if (o.type === "ellipse") return `<ellipse cx="${n(o.x + o.w / 2)}" cy="${n(o.y + o.h / 2)}" rx="${n(o.w / 2)}" ry="${n(o.h / 2)}" ${paint(o)}${rot(o)}/>`;
  if (o.type === "path") return `<path d="${pathToD(o.nodes, o.closed)}" ${paint(o)}${rot(o)}/>`;
  if (o.type === "text") {
    const anchor = { left: "start", center: "middle", right: "end" }[o.align];
    const ax = o.align === "center" ? o.x + o.w / 2 : o.align === "right" ? o.x + o.w : o.x;
    const lines = o.text.split(/\r\n|\r|\n/).map((t, i) => `<tspan x="${n(ax)}" dy="${i === 0 ? 0 : n(o.fontSize * o.lineHeight)}">${esc(t)}</tspan>`).join("");
    return `<text x="${n(ax)}" y="${n(o.y + o.fontSize)}" font-family="${esc(o.fontFamily)}" font-size="${n(o.fontSize)}" font-weight="${o.fontWeight}" text-anchor="${anchor}" letter-spacing="${n(o.letterSpacing)}" fill="${o.fill}" opacity="${n(o.opacity)}"${rot(o)}>${lines}</text>`;
  }
  return "";
}

// opts: { bleed: bool (include bleed area), cropMarks: bool }. Output units are mm so 1 user unit = 1 mm.
export function artboardToSvg(doc, artboard, opts = {}) {
  const b = opts.bleed ? artboard.bleed : 0, m = opts.cropMarks ? 8 : 0, pad = b + m;
  const x = artboard.x - pad, y = artboard.y - pad, w = artboard.w + pad * 2, h = artboard.h + pad * 2;
  const body = doc.layers.filter((l) => l.visible).map((l) => `<g id="${esc(l.id)}">${l.objects.map(shapeSvg).join("")}</g>`).join("");
  const crop = m ? cropMarks(artboard) : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}mm" height="${n(h)}mm" viewBox="${n(x)} ${n(y)} ${n(w)} ${n(h)}">` +
    `<defs><clipPath id="area"><rect x="${n(artboard.x - b)}" y="${n(artboard.y - b)}" width="${n(artboard.w + b * 2)}" height="${n(artboard.h + b * 2)}"/></clipPath></defs>` +
    `<g clip-path="url(#area)">${body}</g>${crop}</svg>`;
}
function cropMarks(a) {
  const L = 5, g = a.bleed + 1, x1 = a.x, x2 = a.x + a.w, y1 = a.y, y2 = a.y + a.h, p = [];
  for (const x of [x1, x2]) for (const [ya, yb] of [[y1 - g - L, y1 - g], [y2 + g, y2 + g + L]]) p.push(`M${n(x)} ${n(ya)}L${n(x)} ${n(yb)}`);
  for (const y of [y1, y2]) for (const [xa, xb] of [[x1 - g - L, x1 - g], [x2 + g, x2 + g + L]]) p.push(`M${n(xa)} ${n(y)}L${n(xb)} ${n(y)}`);
  return `<path d="${p.join("")}" stroke="#000000" stroke-width="0.1" fill="none"/>`;
}
