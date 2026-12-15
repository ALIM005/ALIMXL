import { getShape } from "./present-shapes.mjs";

const shape = (kind) => (x, y, w, h, fill, opacity = 1) => ({ shape: kind, x, y, w, h, fill, opacity });
const rect = shape("rect");
const oval = shape("ellipse");
const diamond = shape("diamond");
const tri = shape("triangle");
const rtri = shape("rtriangle");

export const DESIGNED_MASTERS = [
  {
    id: "aurora", name: "Aurora", group: "Designs", background: "#062E3F", title: "#FFFFFF", text: "#D9F1F5", accent: "#22D3EE",
    decor: [rect(0, 0, 0.02, 1, "accent"), oval(0.86, 0, 0.14, 0.25, "accent", 0.25), oval(0.78, 0.78, 0.22, 0.22, "accent", 0.12)],
  },
  {
    id: "ocean", name: "Ocean Wave", group: "Designs", background: "#0A2540", title: "#FFFFFF", text: "#CFE3F7", accent: "#38BDF8",
    decor: [rect(0, 0.9, 1, 0.04, "accent", 0.35), rect(0, 0.94, 1, 0.06, "accent")],
  },
  {
    id: "coral", name: "Coral Pop", group: "Designs", background: "#FFF1EC", title: "#B42318", text: "#3B1E17", accent: "#FF6B4A",
    decor: [rect(0, 0, 1, 0.035, "accent"), rtri(0, 0.82, 0.12, 0.18, "accent", 0.9)],
  },
  {
    id: "corporate", name: "Corporate Blue", group: "Designs", background: "#FFFFFF", title: "#0B3B8F", text: "#1F2937", accent: "#2563EB",
    decor: [rect(0, 0, 0.035, 1, "title"), rect(0.035, 0.955, 0.965, 0.012, "accent")],
  },
  {
    id: "charcoal-lime", name: "Charcoal & Lime", group: "Designs", background: "#1F2328", title: "#D7F34B", text: "#E5E7EB", accent: "#A3E635",
    decor: [rect(0, 0, 1, 0.03, "accent"), rect(0.06, 0.94, 0.12, 0.012, "accent")],
  },
  {
    id: "rose-gold", name: "Rose Gold", group: "Designs", background: "#FDF2F4", title: "#7A1F3D", text: "#3F2A30", accent: "#D4A5A5",
    decor: [oval(0.82, 0, 0.18, 0.32, "accent", 0.35), oval(0, 0.787, 0.12, 0.213, "accent", 0.25)],
  },
  {
    id: "emerald", name: "Emerald Bands", group: "Designs", background: "#0B3D2E", title: "#FDE68A", text: "#E6F4EE", accent: "#34D399",
    decor: [rect(0, 0.9, 1, 0.1, "accent", 0.2), rect(0, 0.9, 1, 0.012, "accent")],
  },
  {
    id: "sand-dune", name: "Sand Dune", group: "Designs", background: "#F5EBDD", title: "#5B3A1A", text: "#3A2A18", accent: "#C2822F",
    decor: [diamond(0.92, 0.04, 0.05, 0.09, "accent", 0.6), diamond(0.86, 0.05, 0.04, 0.07, "accent", 0.35)],
  },
  {
    id: "ink-red", name: "Ink & Red", group: "Designs", background: "#111111", title: "#FFFFFF", text: "#E5E5E5", accent: "#EF4444",
    decor: [rect(0, 0, 0.012, 1, "accent"), rect(0, 0.97, 1, 0.03, "accent", 0.9)],
  },
  {
    id: "lavender", name: "Lavender Mist", group: "Designs", background: "#F3EEFF", title: "#3B1F7A", text: "#2E2447", accent: "#8B5CF6",
    decor: [oval(0.88, 0.78, 0.12, 0.213, "accent", 0.3), oval(0.8, 0.88, 0.08, 0.12, "accent", 0.2)],
  },
  {
    id: "teal-minimal", name: "Teal Minimal", group: "Designs", background: "#FFFFFF", title: "#0F766E", text: "#134E4A", accent: "#14B8A6",
    decor: [rect(0, 0, 0.5, 0.012, "accent"), rect(0.5, 0, 0.5, 0.012, "title")],
  },
  {
    id: "sunrise", name: "Sunrise Band", group: "Designs", background: "#FFF8E1", title: "#B45309", text: "#422006", accent: "#F59E0B",
    decor: [rect(0, 0, 1, 0.05, "accent"), rect(0, 0.05, 1, 0.012, "title", 0.6)],
  },
  {
    id: "navy-gold", name: "Navy & Gold", group: "Designs", background: "#0F1B3D", title: "#F6C453", text: "#E8ECF8", accent: "#F6C453",
    decor: [rect(0.04, 0.92, 0.92, 0.008, "accent"), diamond(0.49, 0.9, 0.02, 0.036, "accent")],
  },
  {
    id: "fresh-leaf", name: "Fresh Leaf", group: "Designs", background: "#F0FDF4", title: "#14532D", text: "#1F3D2B", accent: "#22C55E",
    decor: [tri(0.9, 0.84, 0.1, 0.16, "accent", 0.9), tri(0.82, 0.9, 0.07, 0.1, "accent", 0.5)],
  },
  {
    id: "cloud-dancer", name: "Cloud Dancer", group: "Designs", background: "#FFFFFF", title: "#1F2937", text: "#374151", accent: "#7C93AB",
    decor: [oval(0.84, 0, 0.16, 0.28, "accent", 0.2), oval(0, 0.82, 0.1, 0.18, "accent", 0.12), rect(0.06, 0.95, 0.88, 0.004, "accent", 0.4)],
  },
  {
    id: "transformative-teal", name: "Transformative Teal", group: "Designs", background: "#FFFFFF", title: "#0B4F5C", text: "#1E3A40", accent: "#0E7C86",
    decor: [rect(0, 0, 1, 0.025, "accent"), oval(0.9, 0.8, 0.1, 0.2, "accent", 0.25), oval(0.84, 0.9, 0.08, 0.1, "accent", 0.15)],
  },
  {
    id: "warm-mocha", name: "Warm Mocha", group: "Designs", background: "#FFFFFF", title: "#4A2F27", text: "#3B2A24", accent: "#A47864",
    decor: [rect(0, 0, 0.02, 1, "accent"), rect(0.02, 0.94, 0.98, 0.006, "accent", 0.5), oval(0.9, 0, 0.1, 0.18, "accent", 0.2)],
  },
  {
    id: "soft-violet", name: "Soft Violet", group: "Designs", background: "#FFFFFF", title: "#2E1A5E", text: "#2A2147", accent: "#6D4AFF",
    decor: [oval(0.78, 0, 0.22, 0.4, "accent", 0.1), oval(0, 0.7, 0.18, 0.3, "accent", 0.08), rect(0.06, 0.9, 0.1, 0.01, "title")],
  },
];

const r2 = (v) => Math.round(v * 100) / 100;
const r4 = (v) => Math.round(v * 10000) / 10000;

const FONT_CSS = {
  sans: "Inter, 'Segoe UI', system-ui, Arial, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "Consolas, 'Courier New', monospace",
};
const FONT_PPTX = { sans: "Arial", serif: "Georgia", mono: "Consolas" };
const CHAR_W = { sans: 0.64, serif: 0.66, mono: 0.62 };

function esc(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function decorColor(token, theme) {
  if (token === "accent" || token === "title" || token === "text" || token === "background") return theme[token];
  if (token === "sub") return theme.sub ?? theme.text;
  return /^#[0-9a-f]{6}$/i.test(String(token)) ? token : theme.accent;
}

function paint(token, theme) {
  return token === undefined || token === null || token === "none" ? "none" : decorColor(token, theme);
}

function visible(d, layout) {
  return !d.only || d.only === layout;
}

export function textWidth(d) {
  const k = CHAR_W[d.font ?? "sans"] ?? 0.64;
  return String(d.text).length * (d.size * k + (d.ls ?? 0));
}

export function chipSize(d) {
  return { w: textWidth(d) + 2 * d.padx, h: d.hu };
}

function rectSvg(x, y, w, h, rx, fill, opacity, stroke, sw) {
  return (
    '<rect x="' + r2(x) + '" y="' + r2(y) + '" width="' + r2(w) + '" height="' + r2(h) + '"' +
    (rx ? ' rx="' + r2(rx) + '"' : "") +
    ' fill="' + fill + '" fill-opacity="' + opacity + '"' +
    (stroke !== "none" ? ' stroke="' + stroke + '" stroke-width="' + r2(sw) + '"' : "") +
    "/>"
  );
}

function textSvg(text, x, y, size, font, weight, ls, anchor, fill, opacity) {
  return (
    '<text x="' + r2(x) + '" y="' + r2(y) + '" font-family="' + FONT_CSS[font] + '" font-size="' + r2(size) + '" font-weight="' + weight + '"' +
    (ls ? ' letter-spacing="' + r2(ls) + '"' : "") +
    ' text-anchor="' + anchor + '" fill="' + fill + '"' +
    (opacity !== 1 ? ' fill-opacity="' + opacity + '"' : "") +
    ">" + esc(text) + "</text>"
  );
}

function itemSvg(d, theme, H) {
  const kind = d.type ?? "shape";
  const opacity = d.opacity ?? 1;
  if (kind === "shape") {
    const def = getShape(d.shape);
    return (
      '<g transform="translate(' + r2(d.x * 100) + " " + r2(d.y * H) + ") scale(" + r4(d.w) + " " + r4((d.h * H) / 100) + ')">' +
      '<path d="' + def.path + '" fill="' + paint(d.fill, theme) + '" fill-opacity="' + opacity + '" fill-rule="' + (def.evenodd ? "evenodd" : "nonzero") + '"/></g>'
    );
  }
  if (kind === "box") return rectSvg(d.x * 100, d.y * H, d.w * 100, d.hu, d.r ?? 0, paint(d.fill, theme), opacity, paint(d.stroke, theme), d.sw ?? 0.1);
  if (kind === "hline") return rectSvg(d.x * 100, d.y * H, d.w * 100, d.sw ?? 0.1, 0, paint(d.fill, theme), opacity, "none", 0);
  if (kind === "chip") {
    const { w, h } = chipSize(d);
    const x = d.x * 100;
    const y = d.y * H;
    return (
      rectSvg(x, y, w, h, d.r ?? 0.8, paint(d.fill, theme), opacity, paint(d.stroke, theme), d.sw ?? 0.1) +
      textSvg(d.text, x + d.padx, y + h * 0.66, d.size, d.font ?? "sans", d.weight ?? 600, d.ls ?? 0, "start", paint(d.textFill ?? "text", theme), 1)
    );
  }
  return textSvg(d.text, d.x * 100, d.y * H, d.size, d.font ?? "sans", d.weight ?? 600, d.ls ?? 0, d.anchor ?? "start", paint(d.fill ?? "text", theme), opacity);
}

export function masterBackdrop(theme, size, layout) {
  const decor = (theme?.decor ?? []).filter((d) => visible(d, layout));
  if (!decor.length) return null;
  const H = size && size.w ? (100 * size.h) / size.w : 56.25;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ' + r2(H) + '" preserveAspectRatio="none">' +
    decor.map((d) => itemSvg(d, theme, H)).join("") +
    "</svg>";
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}

export function masterBackgroundStyle(theme, size, override, layout) {
  const layers = [];
  const sizes = [];
  const positions = [];
  const svg = masterBackdrop(theme, size, layout);
  if (svg) {
    layers.push(svg);
    sizes.push("100% 100%");
    positions.push("0 0");
  }
  const art = theme?.art;
  if (art && layout === "title") {
    const ratio = size && size.h ? size.w / size.h : 16 / 9;
    const hFrac = art.w * art.ar * ratio;
    const px = art.w < 1 ? (art.x / (1 - art.w)) * 100 : 0;
    const py = hFrac < 1 ? (art.y / (1 - hFrac)) * 100 : 0;
    layers.push('url("' + art.src + '")');
    sizes.push(r2(art.w * 100) + "% auto");
    positions.push(r2(px) + "% " + r2(py) + "%");
  }
  if (!override && theme?.gradient) {
    layers.push(theme.gradient);
    sizes.push("100% 100%");
    positions.push("0 0");
  }
  const style = { backgroundColor: override ?? theme.background };
  if (layers.length) {
    style.backgroundImage = layers.join(", ");
    style.backgroundSize = sizes.join(", ");
    style.backgroundPosition = positions.join(", ");
    style.backgroundRepeat = "no-repeat";
  }
  return style;
}

function textElement(text, size, font, weight, anchor, fillHex, xIn, baselineIn, u, widthUnits) {
  const em = size * u;
  const w = widthUnits * u + 0.6;
  const x = anchor === "end" ? xIn - w : anchor === "middle" ? xIn - w / 2 : xIn;
  return {
    kind: "text",
    role: "decor",
    x: r2(Math.max(0, x)),
    y: r2(baselineIn - 0.92 * em),
    w: r2(w),
    h: r2(em * 1.5),
    lines: [text],
    fontSize: Math.max(6, r2(size * 7.2)),
    bold: weight >= 600,
    color: fillHex,
    align: anchor === "end" ? "right" : anchor === "middle" ? "center" : "left",
    valign: "top",
    bullet: false,
    fontFace: FONT_PPTX[font],
  };
}

export function planDecor(theme, layout, W, H) {
  const out = [];
  const u = W / 100;
  const none = (token) => token === undefined || token === null || token === "none";
  const hx = (token) => decorColor(token, theme).replace("#", "").toUpperCase();
  const rectEl = (d, x, y, w, h, radius) => {
    const clear = none(d.fill);
    return {
      kind: "shape",
      shape: radius ? "roundrect" : "rect",
      x: r2(x),
      y: r2(y),
      w: r2(w),
      h: r2(h),
      fill: clear ? "FFFFFF" : hx(d.fill),
      opacity: clear ? 0 : d.opacity ?? 1,
      ...(!none(d.stroke) ? { stroke: hx(d.stroke), strokeWidth: r2((d.sw ?? 0.1) * 7.2) } : {}),
      ...(radius ? { radius: r2(radius) } : {}),
    };
  };
  for (const d of theme?.decor ?? []) {
    if (!visible(d, layout)) continue;
    const kind = d.type ?? "shape";
    if (kind === "shape") {
      out.push({ kind: "shape", shape: d.shape, x: r2(d.x * W), y: r2(d.y * H), w: r2(d.w * W), h: r2(d.h * H), fill: hx(d.fill), opacity: d.opacity ?? 1 });
    } else if (kind === "box") {
      out.push(rectEl(d, d.x * W, d.y * H, d.w * W, Math.min(d.hu * u, H - d.y * H), d.r ? d.r * u : 0));
    } else if (kind === "hline") {
      out.push(rectEl(d, d.x * W, d.y * H, d.w * W, (d.sw ?? 0.1) * u, 0));
    } else if (kind === "chip") {
      const { w, h } = chipSize(d);
      out.push(rectEl(d, d.x * W, d.y * H, w * u, h * u, (d.r ?? 0.8) * u));
      out.push(textElement(d.text, d.size, d.font ?? "sans", d.weight ?? 600, "start", hx(d.textFill ?? "text"), d.x * W + d.padx * u, d.y * H + h * 0.66 * u, u, textWidth(d)));
    } else if (kind === "text") {
      out.push(textElement(d.text, d.size, d.font ?? "sans", d.weight ?? 600, d.anchor ?? "start", hx(d.fill ?? "text"), d.x * W, d.y * H, u, textWidth(d)));
    }
  }
  return out;
}

export function planArt(theme, layout, W, H) {
  const art = theme?.art;
  if (!art || layout !== "title") return [];
  const w = art.w * W;
  return [{ kind: "image", x: r2(art.x * W), y: r2(art.y * H), w: r2(w), h: r2(w * art.ar), data: "", src: art.src, alt: "" }];
}
