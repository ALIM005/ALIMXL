// ALIMXL Draw: SVG export. Output is built only from validated numbers, hex colours and fixed
// enums; the single free-text input (text objects) is XML-escaped.
import { POINT_TYPES } from "./draw-model.mjs";

const FONTS = {
  sans: "Inter, Arial, Helvetica, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "'Courier New', Consolas, monospace",
};
const ANCHOR = { left: "start", center: "middle", right: "end" };

const n = (v) => String(Math.round(v * 100) / 100);

export function escapeXml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
}

function paint(style, fillDefault) {
  const fill = fillDefault === undefined ? style.fill : fillDefault;
  const dash = style.dash === "dashed" ? ' stroke-dasharray="' + n(style.strokeWidth * 4) + " " + n(style.strokeWidth * 2) + '"' : style.dash === "dotted" ? ' stroke-dasharray="' + n(style.strokeWidth) + " " + n(style.strokeWidth * 2) + '" stroke-linecap="round"' : "";
  const stroke = style.stroke === "none" || style.strokeWidth === 0 ? ' stroke="none"' : ' stroke="' + style.stroke + '" stroke-width="' + n(style.strokeWidth) + '"' + dash;
  const opacity = style.opacity < 1 ? ' opacity="' + n(style.opacity) + '"' : "";
  return ' fill="' + fill + '"' + stroke + opacity;
}

function rotate(o) {
  return o.rotation ? ' transform="rotate(' + n(o.rotation) + " " + n(o.x + o.w / 2) + " " + n(o.y + o.h / 2) + ')"' : "";
}

function textObject(o) {
  const s = o.style;
  const lines = o.text.split(/\r\n|\r|\n/);
  const x = s.align === "center" ? o.x + o.w / 2 : s.align === "right" ? o.x + o.w : o.x;
  const first = o.y + s.fontSize;
  const tspans = lines.map((line, i) => '<tspan x="' + n(x) + '" y="' + n(first + i * s.fontSize * 1.25) + '">' + escapeXml(line) + "</tspan>").join("");
  const weight = s.bold ? ' font-weight="700"' : "";
  const slant = s.italic ? ' font-style="italic"' : "";
  const fill = s.fill === "none" ? s.stroke : s.fill;
  const opacity = s.opacity < 1 ? ' opacity="' + n(s.opacity) + '"' : "";
  return '<text font-family="' + FONTS[s.fontFamily] + '" font-size="' + n(s.fontSize) + '" text-anchor="' + ANCHOR[s.align] + '" fill="' + fill + '"' + weight + slant + opacity + rotate(o) + ">" + tspans + "</text>";
}

// Freehand strokes: curve through the midpoints of the recorded points so quick mouse moves do not look jagged.
function smoothPath(points) {
  const pt = (p) => n(p[0]) + " " + n(p[1]);
  if (points.length < 3) return "M" + pt(points[0]) + " L" + pt(points[points.length - 1]);
  let d = "M" + pt(points[0]);
  for (let i = 1; i < points.length - 1; i += 1) {
    const mid = [(points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2];
    d += " Q" + pt(points[i]) + " " + pt(mid);
  }
  return d + " L" + pt(points[points.length - 1]);
}

export function documentToSvg(doc, options = {}) {
  const layers = new Map(doc.layers.map((l) => [l.id, l]));
  const markers = new Set();
  const body = [];
  for (const o of doc.objects) {
    const layer = layers.get(o.layer);
    if (o.hidden || (layer && !layer.visible)) continue;
    const s = o.style;
    if (o.type === "rect") {
      body.push('<rect x="' + n(o.x) + '" y="' + n(o.y) + '" width="' + n(o.w) + '" height="' + n(o.h) + '"' + paint(s) + rotate(o) + "/>");
    } else if (o.type === "ellipse") {
      body.push('<ellipse cx="' + n(o.x + o.w / 2) + '" cy="' + n(o.y + o.h / 2) + '" rx="' + n(o.w / 2) + '" ry="' + n(o.h / 2) + '"' + paint(s) + rotate(o) + "/>");
    } else if (o.type === "text") {
      body.push(textObject(o));
    } else if (o.type === "line") {
      const [a, b] = o.points;
      let ends = "";
      if (s.stroke !== "none" && (o.arrowStart || o.arrowEnd)) {
        const id = "arrow-" + s.stroke.slice(1);
        markers.add(s.stroke);
        if (o.arrowStart) ends += ' marker-start="url(#' + id + 's)"';
        if (o.arrowEnd) ends += ' marker-end="url(#' + id + ')"';
      }
      body.push('<line x1="' + n(a[0]) + '" y1="' + n(a[1]) + '" x2="' + n(b[0]) + '" y2="' + n(b[1]) + '"' + paint(s, "none") + ends + "/>");
    } else if (POINT_TYPES.includes(o.type)) {
      body.push('<path d="' + smoothPath(o.points) + '"' + paint(s, "none") + ' stroke-linejoin="round" stroke-linecap="round"/>');
    }
  }
  const defs = [...markers]
    .map((c) => {
      const id = "arrow-" + c.slice(1);
      return (
        '<marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="' + c + '"/></marker>' +
        '<marker id="' + id + 's" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M10 0 L0 5 L10 10 z" fill="' + c + '"/></marker>'
      );
    })
    .join("");
  const w = n(doc.page.width), h = n(doc.page.height);
  const bg = options.background ? '<rect width="' + w + '" height="' + h + '" fill="' + options.background + '"/>' : "";
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">' + (defs ? "<defs>" + defs + "</defs>" : "") + bg + body.join("") + "</svg>";
}
