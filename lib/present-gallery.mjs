import { SLIDE_WIDTH } from "./present-model.mjs";

export const GALLERY_GROUPS = [
  { id: "dividers", label: "Dividers" },
  { id: "badges", label: "Badges" },
  { id: "buttons", label: "Buttons and Labels" },
  { id: "backgrounds", label: "Cards and Bands" },
];

function item(group, id, label, kind, fill, w, h, extra = {}) {
  return { group, id, label, kind, fill, w, h, ...extra };
}

export const GALLERY_ITEMS = [
  item("dividers", "line-green", "Green line", "line", "#107C41", 640, 24),
  item("dividers", "line-dash", "Dashed line", "dashline", "#5F6368", 640, 24),
  item("dividers", "line-dot", "Dotted line", "dotline", "#5F6368", 640, 24),
  item("dividers", "line-arrow", "Arrow line", "linearrow", "#1A73E8", 640, 24),
  item("dividers", "bar-accent", "Accent bar", "rect", "#107C41", 240, 24, { yf: 0.3 }),
  item("badges", "badge-green", "Green circle", "ellipse", "#107C41", 160, 160),
  item("badges", "badge-gold", "Gold star", "star", "#F5B301", 200, 200),
  item("badges", "badge-red", "Red heart", "heart", "#D93025", 200, 180),
  item("badges", "badge-blue", "Blue hexagon", "hexagon", "#1A73E8", 200, 200),
  item("badges", "badge-purple", "Purple octagon", "octagon", "#7B1FA2", 200, 200),
  item("badges", "badge-plus", "Green plus", "plus", "#34A853", 160, 160),
  item("buttons", "btn-blue", "Blue button", "roundrect", "#1A73E8", 280, 80, { yf: 0.78 }),
  item("buttons", "btn-green", "Green button", "roundrect", "#107C41", 280, 80, { yf: 0.78 }),
  item("buttons", "btn-arrow", "Arrow", "arrow", "#1A73E8", 320, 90),
  item("buttons", "btn-chevron", "Chevron", "chevron", "#F5B301", 120, 120),
  item("buttons", "note-yellow", "Yellow note", "callout", "#FFE680", 360, 200),
  item("buttons", "note-blue", "Blue note", "callout", "#BBD7FB", 360, 200),
  item("backgrounds", "card-light", "Light card", "roundrect", "#F1F3F4", 760, 400),
  item("backgrounds", "card-green", "Soft green card", "roundrect", "#CDEBD9", 760, 400),
  item("backgrounds", "band-dark", "Dark band", "rect", "#202124", SLIDE_WIDTH, 120, { full: true, yf: 0.1 }),
  item("backgrounds", "band-green", "Green band", "rect", "#107C41", SLIDE_WIDTH, 120, { full: true, yf: 0.92 }),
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
