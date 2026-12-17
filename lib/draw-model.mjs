// ALIMXL Draw: document model. Pure data, no React, no DOM. Everything the editor,
// the SVG exporter and the importer agree on lives here. Bump DRAW_VERSION when the shape changes.

export const DRAW_VERSION = 1;
export const MAX_OBJECTS = 5000;
export const MAX_LAYERS = 50;
export const MAX_POINTS = 5000;
export const MAX_TEXT = 5000;
export const MAX_NAME = 100;
export const MAX_COORD = 100000;
export const MIN_PAGE = 100;
export const MAX_PAGE = 20000;

export const OBJECT_TYPES = ["rect", "ellipse", "line", "text", "pencil"];
export const POINT_TYPES = ["line", "pencil"];
export const DASHES = ["solid", "dashed", "dotted"];
export const FONT_FAMILIES = ["sans", "serif", "mono"];
export const TEXT_ALIGNS = ["left", "center", "right"];

export const PAGE_PRESETS = [
  { id: "a4-landscape", label: "A4 landscape", width: 1123, height: 794 },
  { id: "a4-portrait", label: "A4 portrait", width: 794, height: 1123 },
  { id: "widescreen", label: "Widescreen 16:9", width: 1280, height: 720 },
  { id: "square", label: "Square", width: 1000, height: 1000 },
];

export const DEFAULT_STYLE = Object.freeze({
  fill: "#FFFFFF",
  stroke: "#1B1450",
  strokeWidth: 2,
  dash: "solid",
  opacity: 1,
  fontSize: 24,
  fontFamily: "sans",
  bold: false,
  italic: false,
  align: "left",
});

export function makeId(prefix = "o") {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  const body =
    c && typeof c.randomUUID === "function"
      ? c.randomUUID().replace(/-/g, "").slice(0, 16)
      : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return prefix + "_" + body;
}

function num(value, min, max, fallback) {
  const n = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function color(value, fallback) {
  if (value === "none") return "none";
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : fallback;
}

function oneOf(value, list, fallback) {
  return list.includes(value) ? value : fallback;
}

function cleanText(value, max) {
  return typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").slice(0, max) : "";
}

export function normalizeStyle(raw, base = DEFAULT_STYLE) {
  const s = raw && typeof raw === "object" ? raw : {};
  return {
    fill: color(s.fill, base.fill),
    stroke: color(s.stroke, base.stroke),
    strokeWidth: num(s.strokeWidth, 0, 200, base.strokeWidth),
    dash: oneOf(s.dash, DASHES, base.dash),
    opacity: num(s.opacity, 0, 1, base.opacity),
    fontSize: num(s.fontSize, 6, 400, base.fontSize),
    fontFamily: oneOf(s.fontFamily, FONT_FAMILIES, base.fontFamily),
    bold: typeof s.bold === "boolean" ? s.bold : base.bold,
    italic: typeof s.italic === "boolean" ? s.italic : base.italic,
    align: oneOf(s.align, TEXT_ALIGNS, base.align),
  };
}

function cleanPoints(raw, min) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  for (const p of raw.slice(0, MAX_POINTS)) {
    if (!Array.isArray(p) || p.length < 2) return null;
    const x = num(p[0], -MAX_COORD, MAX_COORD, Number.NaN);
    const y = num(p[1], -MAX_COORD, MAX_COORD, Number.NaN);
    if (Number.isNaN(x) || Number.isNaN(y)) return null;
    out.push([x, y]);
  }
  return out.length >= min ? out : null;
}

// Returns a clean object, or null when the input cannot be repaired.
export function normalizeObject(raw, layerIds) {
  if (!raw || typeof raw !== "object" || !OBJECT_TYPES.includes(raw.type)) return null;
  const id = typeof raw.id === "string" && raw.id.length > 0 && raw.id.length <= 100 ? raw.id : makeId("o");
  const layer = layerIds && layerIds.includes(raw.layer) ? raw.layer : layerIds ? layerIds[0] : "layer_1";
  const common = {
    id,
    type: raw.type,
    layer,
    name: cleanText(raw.name, MAX_NAME),
    hidden: raw.hidden === true,
    locked: raw.locked === true,
    style: normalizeStyle(raw.style),
  };
  if (typeof raw.groupId === "string" && raw.groupId.length > 0 && raw.groupId.length <= 100) common.groupId = raw.groupId;
  if (POINT_TYPES.includes(raw.type)) {
    const points = cleanPoints(raw.points, 2);
    if (!points) return null;
    const pts = raw.type === "line" ? points.slice(0, 2) : points;
    const obj = { ...common, points: pts };
    if (raw.type === "line") {
      obj.arrowStart = raw.arrowStart === true;
      obj.arrowEnd = raw.arrowEnd === true;
    }
    return obj;
  }
  const obj = {
    ...common,
    x: num(raw.x, -MAX_COORD, MAX_COORD, 0),
    y: num(raw.y, -MAX_COORD, MAX_COORD, 0),
    w: num(raw.w, 0, MAX_COORD, 100),
    h: num(raw.h, 0, MAX_COORD, 100),
    rotation: ((num(raw.rotation, -100000, 100000, 0) % 360) + 360) % 360,
  };
  if (raw.type === "text") obj.text = cleanText(raw.text, MAX_TEXT);
  return obj;
}

export function createObject(type, props = {}) {
  const base = { id: makeId("o"), type, ...props };
  if (!("style" in base)) base.style = {};
  const obj = normalizeObject(base, null);
  if (obj && type === "text" && typeof props.text !== "string") obj.text = "Text";
  return obj;
}

export function createDocument(options = {}) {
  const preset = PAGE_PRESETS.find((p) => p.id === options.preset) ?? PAGE_PRESETS[0];
  return {
    version: DRAW_VERSION,
    id: makeId("d"),
    name: cleanText(options.name, MAX_NAME) || "Untitled drawing",
    page: {
      width: num(options.width, MIN_PAGE, MAX_PAGE, preset.width),
      height: num(options.height, MIN_PAGE, MAX_PAGE, preset.height),
    },
    layers: [{ id: "layer_1", name: "Layer 1", visible: true, locked: false }],
    objects: [],
    updatedAt: Date.now(),
  };
}

// Import/repair. Returns { doc, dropped } or { doc: null } when the file cannot be used at all.
export function normalizeDocument(raw) {
  if (!raw || typeof raw !== "object") return { doc: null, dropped: 0 };
  if (typeof raw.version !== "number" || raw.version < 1 || raw.version > DRAW_VERSION) return { doc: null, dropped: 0 };
  const layers = [];
  const seen = new Set();
  for (const l of Array.isArray(raw.layers) ? raw.layers.slice(0, MAX_LAYERS) : []) {
    if (!l || typeof l !== "object" || typeof l.id !== "string" || l.id.length === 0 || l.id.length > 100 || seen.has(l.id)) continue;
    seen.add(l.id);
    layers.push({ id: l.id, name: cleanText(l.name, MAX_NAME) || "Layer", visible: l.visible !== false, locked: l.locked === true });
  }
  if (layers.length === 0) layers.push({ id: "layer_1", name: "Layer 1", visible: true, locked: false });
  const layerIds = layers.map((l) => l.id);
  const objects = [];
  const ids = new Set();
  let dropped = 0;
  const source = Array.isArray(raw.objects) ? raw.objects : [];
  for (const item of source) {
    if (objects.length >= MAX_OBJECTS) {
      dropped += 1;
      continue;
    }
    const obj = normalizeObject(item, layerIds);
    if (!obj || ids.has(obj.id)) {
      dropped += 1;
      continue;
    }
    ids.add(obj.id);
    objects.push(obj);
  }
  const page = raw.page && typeof raw.page === "object" ? raw.page : {};
  return {
    doc: {
      version: DRAW_VERSION,
      id: typeof raw.id === "string" && raw.id.length > 0 && raw.id.length <= 100 ? raw.id : makeId("d"),
      name: cleanText(raw.name, MAX_NAME) || "Untitled drawing",
      page: {
        width: num(page.width, MIN_PAGE, MAX_PAGE, PAGE_PRESETS[0].width),
        height: num(page.height, MIN_PAGE, MAX_PAGE, PAGE_PRESETS[0].height),
      },
      layers,
      objects,
      updatedAt: num(raw.updatedAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
    },
    dropped,
  };
}
