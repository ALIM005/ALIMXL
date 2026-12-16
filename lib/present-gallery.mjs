import { SHAPES } from "./present-shapes.mjs";
import { SHAPE_KINDS, SLIDE_WIDTH } from "./present-model.mjs";

const HEX = /^#[0-9A-Fa-f]{6}$/;
const BLUE = "#1A73E8";
const GREEN = "#107C41";
const RED = "#D93025";
const GOLD = "#F5B301";

export const GALLERY_GROUPS = [
  { id: "arrows", label: "Arrows" },
  { id: "backgrounds", label: "Backgrounds" },
  { id: "badges", label: "Badges" },
  { id: "bullets", label: "Bullets" },
  { id: "buttons", label: "Buttons and Labels" },
  { id: "callouts", label: "Callouts" },
  { id: "cards", label: "Cards and Bands" },
  { id: "dividers", label: "Dividers" },
  { id: "flow", label: "Flow chart" },
  { id: "symbols", label: "Symbols" },
];

function item(group, id, label, kind, fill, w, h, extra = {}) {
  return { group, id, label, kind, fill, w, h, ...extra };
}

const COLORS = [
  { id: "blue", name: "Blue", fill: BLUE },
  { id: "green", name: "Green", fill: GREEN },
  { id: "red", name: "Red", fill: RED },
  { id: "gold", name: "Gold", fill: GOLD },
];

function shapeDef(kind) {
  return SHAPES.find((s) => s.id === kind);
}

function fitSize(kind, maxDim) {
  const def = shapeDef(kind);
  const [w, h] = def ? def.size : [200, 200];
  const scale = Math.min(1, maxDim / Math.max(w, h));
  return { w: Math.max(24, Math.round(w * scale)), h: Math.max(24, Math.round(h * scale)) };
}

function themed(group, kinds, colors, maxDim) {
  const out = [];
  for (const kind of kinds) {
    const def = shapeDef(kind);
    if (!def) continue;
    const { w, h } = fitSize(kind, maxDim);
    for (const color of colors) out.push(item(group, group + "-" + kind + "-" + color.id, def.label + " " + color.name.toLowerCase(), kind, color.fill, w, h));
  }
  return out;
}

const ARROW_KINDS = SHAPES.filter((s) => s.cat === "arrows").map((s) => s.id).concat(["linearrow", "linearrow2"]);
const SYMBOL_KINDS = SHAPES.filter((s) => s.cat === "symbols" || s.cat === "stars").map((s) => s.id);
const FLOW_KINDS = SHAPES.filter((s) => s.cat === "flow").map((s) => s.id);
const CALLOUT_KINDS = SHAPES.filter((s) => s.cat === "callouts").map((s) => s.id);
const BULLET_KINDS = ["ellipse", "star", "heart", "diamond", "plus", "chevron", "hexagon", "triangle"];

const BACKGROUNDS = [
  ["bg-white", "White", "#FFFFFF"],
  ["bg-paper", "Paper", "#FAF7F0"],
  ["bg-mint", "Mint", "#E6F4EA"],
  ["bg-sky", "Sky", "#E8F0FE"],
  ["bg-sand", "Sand", "#FFF4E6"],
  ["bg-rose", "Rose", "#FCE8E6"],
  ["bg-lavender", "Lavender", "#F3E8FD"],
  ["bg-grey", "Light grey", "#F1F3F4"],
  ["bg-green", "Forest", "#04290F"],
  ["bg-navy", "Midnight", "#0B1020"],
  ["bg-purple", "Royal purple", "#2A1458"],
  ["bg-charcoal", "Charcoal", "#202124"],
  ["bg-blue", "Blue", "#1A73E8"],
  ["bg-emerald", "Emerald", "#107C41"],
  ["bg-red", "Red", "#D93025"],
  ["bg-gold", "Gold", "#F5B301"],
].map(([id, label, fill]) => item("backgrounds", id, label + " background", "rect", fill, 240, 135, { background: true }));

export const GALLERY_ITEMS = [
  item("dividers", "line-green", "Green line", "line", GREEN, 640, 24),
  item("dividers", "line-dash", "Dashed line", "dashline", "#5F6368", 640, 24),
  item("dividers", "line-dot", "Dotted line", "dotline", "#5F6368", 640, 24),
  item("dividers", "line-arrow", "Arrow line", "linearrow", BLUE, 640, 24),
  item("dividers", "bar-accent", "Accent bar", "rect", GREEN, 240, 24, { yf: 0.3 }),
  item("badges", "badge-green", "Green circle", "ellipse", GREEN, 160, 160),
  item("badges", "badge-gold", "Gold star", "star", GOLD, 200, 200),
  item("badges", "badge-red", "Red heart", "heart", RED, 200, 180),
  item("badges", "badge-blue", "Blue hexagon", "hexagon", BLUE, 200, 200),
  item("badges", "badge-purple", "Purple octagon", "octagon", "#7B1FA2", 200, 200),
  item("badges", "badge-plus", "Green plus", "plus", "#34A853", 160, 160),
  item("buttons", "btn-blue", "Blue button", "roundrect", BLUE, 280, 80, { yf: 0.78 }),
  item("buttons", "btn-green", "Green button", "roundrect", GREEN, 280, 80, { yf: 0.78 }),
  item("buttons", "btn-arrow", "Arrow", "arrow", BLUE, 320, 90),
  item("buttons", "btn-chevron", "Chevron", "chevron", GOLD, 120, 120),
  item("buttons", "note-yellow", "Yellow note", "callout", "#FFE680", 360, 200),
  item("buttons", "note-blue", "Blue note", "callout", "#BBD7FB", 360, 200),
  item("cards", "card-light", "Light card", "roundrect", "#F1F3F4", 760, 400),
  item("cards", "card-green", "Soft green card", "roundrect", "#CDEBD9", 760, 400),
  item("cards", "band-dark", "Dark band", "rect", "#202124", SLIDE_WIDTH, 120, { full: true, yf: 0.1 }),
  item("cards", "band-green", "Green band", "rect", GREEN, SLIDE_WIDTH, 120, { full: true, yf: 0.92 }),
  ...themed("arrows", ARROW_KINDS, COLORS, 300),
  ...BACKGROUNDS,
  ...themed("bullets", BULLET_KINDS, COLORS.slice(0, 3), 48).map((e) => ({ ...e, w: 48, h: 48, yf: 0.5 })),
  ...themed("callouts", CALLOUT_KINDS, [
    { id: "yellow", name: "Yellow", fill: "#FFE680" },
    { id: "blue", name: "Blue", fill: "#BBD7FB" },
    { id: "green", name: "Green", fill: "#CDEBD9" },
    { id: "pink", name: "Pink", fill: "#FAD2CF" },
  ], 340),
  ...themed("flow", FLOW_KINDS, COLORS.slice(0, 2), 220),
  ...themed("symbols", SYMBOL_KINDS, [COLORS[3], COLORS[2], COLORS[0]], 200),
];

const round1 = (n) => Math.round(n * 10) / 10;

export function galleryGeometry(entry, size) {
  const slideH = size && Number.isFinite(size.h) ? size.h : 720;
  const w = Math.min(entry.w, SLIDE_WIDTH);
  const h = Math.min(entry.h, slideH);
  const yf = typeof entry.yf === "number" ? entry.yf : 0.5;
  const x = entry.full ? 0 : (SLIDE_WIDTH - w) / 2;
  const y = Math.min(Math.max(0, slideH * yf - h / 2), slideH - h);
  return { x: round1(x), y: round1(y), w: round1(w), h: round1(h) };
}

export function filterGallery(items, options = {}) {
  const { theme, query = "" } = options;
  const q = String(query).trim().toLowerCase();
  if (q) return items.filter((i) => i.label.toLowerCase().includes(q));
  return items.filter((i) => i.group === theme);
}

export function captureGalleryItem(element, label, id, theme) {
  if (!element || element.type !== "shape" || !SHAPE_KINDS.includes(element.kind)) return null;
  const entry = {
    group: theme,
    id,
    label,
    kind: element.kind,
    fill: element.fill && HEX.test(element.fill) ? element.fill : BLUE,
    w: Math.min(SLIDE_WIDTH, Math.max(24, element.w)),
    h: Math.min(SLIDE_WIDTH, Math.max(24, element.h)),
  };
  if (element.stroke && HEX.test(element.stroke)) {
    entry.stroke = element.stroke;
    entry.strokeWidth = element.strokeWidth ?? 3;
  }
  return entry;
}

export const MAX_CUSTOM_THEMES = 20;
export const MAX_THEME_ITEMS = 60;

export function cleanCustomThemes(raw) {
  if (!Array.isArray(raw)) return [];
  const seenThemes = new Set();
  const seenItems = new Set();
  const out = [];
  for (const t of raw) {
    if (out.length >= MAX_CUSTOM_THEMES) break;
    if (!t || typeof t !== "object") continue;
    const id = typeof t.id === "string" && /^t-[\w-]{1,30}$/.test(t.id) ? t.id : "";
    const label = typeof t.label === "string" ? t.label.trim().slice(0, 40) : "";
    if (!id || !label || seenThemes.has(id)) continue;
    seenThemes.add(id);
    const items = [];
    for (const r of Array.isArray(t.items) ? t.items : []) {
      if (items.length >= MAX_THEME_ITEMS) break;
      if (!r || typeof r !== "object" || typeof r.id !== "string" || !/^[\w-]{1,60}$/.test(r.id) || seenItems.has(r.id)) continue;
      const itemLabel = typeof r.label === "string" ? r.label.trim().slice(0, 40) : "";
      if (!itemLabel || !SHAPE_KINDS.includes(r.kind) || typeof r.fill !== "string" || !HEX.test(r.fill)) continue;
      if (!Number.isFinite(r.w) || !Number.isFinite(r.h)) continue;
      seenItems.add(r.id);
      const entry = {
        group: id,
        id: r.id,
        label: itemLabel,
        kind: r.kind,
        fill: r.fill.toUpperCase(),
        w: Math.min(SLIDE_WIDTH, Math.max(24, r.w)),
        h: Math.min(SLIDE_WIDTH, Math.max(24, r.h)),
      };
      if (typeof r.stroke === "string" && HEX.test(r.stroke)) {
        entry.stroke = r.stroke.toUpperCase();
        entry.strokeWidth = Number.isFinite(r.strokeWidth) ? Math.min(40, Math.max(1, r.strokeWidth)) : 3;
      }
      items.push(entry);
    }
    out.push({ id, label, items });
  }
  return out;
}
