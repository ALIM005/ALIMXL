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
];

export function decorColor(token, theme) {
  if (token === "accent" || token === "title" || token === "text" || token === "background") return theme[token];
  return /^#[0-9a-f]{6}$/i.test(String(token)) ? token : theme.accent;
}

export function masterBackdrop(theme) {
  const decor = theme?.decor;
  if (!decor || !decor.length) return null;
  const parts = decor.map((d) => {
    const def = getShape(d.shape);
    const fill = decorColor(d.fill, theme);
    const opacity = d.opacity ?? 1;
    return (
      '<g transform="translate(' + d.x * 100 + " " + d.y * 100 + ") scale(" + d.w + " " + d.h + ')">' +
      '<path d="' + def.path + '" fill="' + fill + '" fill-opacity="' + opacity + '" fill-rule="' + (def.evenodd ? "evenodd" : "nonzero") + '"/></g>'
    );
  });
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">' + parts.join("") + "</svg>";
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}
