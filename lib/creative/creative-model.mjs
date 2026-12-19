// ALIMXL Creative: document model. Plain JS, no React, no DOM. Units: millimetres (mm) everywhere.
// Bump CREATIVE_VERSION when the shape changes.
export const CREATIVE_VERSION = 1;
export const LIMITS = Object.freeze({ artboards: 50, layers: 100, objects: 20000, nodes: 5000, text: 20000, coord: 100000 });
export const OBJECT_TYPES = Object.freeze(["rect", "ellipse", "path", "text"]);

let counter = 0;
export function uid(prefix = "o") {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
}

const num = (v, d = 0) => (Number.isFinite(v) ? Math.max(-LIMITS.coord, Math.min(LIMITS.coord, v)) : d);
const hex = (v, d) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);

export function createArtboard(p = {}) {
  return {
    id: p.id || uid("ab"), name: String(p.name || "Artboard 1").slice(0, 80),
    x: num(p.x), y: num(p.y), w: Math.max(1, num(p.w, 210)), h: Math.max(1, num(p.h, 297)),
    bleed: Math.max(0, num(p.bleed, 3)), safe: Math.max(0, num(p.safe, 3)),
  };
}

export function createLayer(name = "Layer 1") {
  return { id: uid("ly"), name: String(name).slice(0, 80), visible: true, locked: false, objects: [] };
}

// Path node: anchor (x,y) + optional handles (hix,hiy = in, hox,hoy = out), absolute mm coordinates.
export function createNode(x, y, handles = null) {
  const n = { x: num(x), y: num(y) };
  if (handles) Object.assign(n, { hix: num(handles.hix), hiy: num(handles.hiy), hox: num(handles.hox), hoy: num(handles.hoy) });
  return n;
}

export function createObject(type, p = {}) {
  if (!OBJECT_TYPES.includes(type)) throw new Error(`Unknown object type: ${type}`);
  const base = {
    id: p.id || uid(), type, name: String(p.name || type).slice(0, 80),
    x: num(p.x), y: num(p.y), w: Math.max(0, num(p.w, 10)), h: Math.max(0, num(p.h, 10)), rotation: num(p.rotation),
    fill: p.fill === null ? null : hex(p.fill, "#ffffff"), stroke: p.stroke === null ? null : hex(p.stroke, "#000000"),
    strokeWidth: Math.max(0, num(p.strokeWidth, 0.25)), opacity: Math.min(1, Math.max(0, num(p.opacity, 1))),
  };
  if (type === "path") {
    base.nodes = (p.nodes || []).slice(0, LIMITS.nodes).map((n) => createNode(n.x, n.y, "hix" in n ? n : null));
    base.closed = !!p.closed;
  }
  if (type === "text") {
    Object.assign(base, {
      text: String(p.text ?? "").slice(0, LIMITS.text), fontFamily: String(p.fontFamily || "Noto Sans Bengali").slice(0, 60),
      fontSize: Math.max(1, num(p.fontSize, 12)), fontWeight: p.fontWeight === 700 ? 700 : 400, align: ["left", "center", "right"].includes(p.align) ? p.align : "left",
      lineHeight: Math.max(0.8, num(p.lineHeight, 1.3)), letterSpacing: num(p.letterSpacing), fill: hex(p.fill, "#000000"), stroke: null, lang: p.lang === "en" ? "en" : "bn",
    });
  }
  return base;
}

export function createDocument(p = {}) {
  return { version: CREATIVE_VERSION, name: String(p.name || "Untitled").slice(0, 120), artboards: [createArtboard(p.artboard)], layers: [createLayer("Layer 1")], activeLayerId: null, printMode: "CMYK", unit: "mm" };
}

// Print shop starting point: the four layers of the ALIMXL Creative design.
export const PRINT_LAYER_NAMES = Object.freeze(["Background", "Vector Shapes", "Bangla Typography", "Branding"]);
export function createPrintDocument(p = {}) {
  const doc = createDocument(p);
  doc.layers = PRINT_LAYER_NAMES.map((n) => createLayer(n));
  doc.activeLayerId = doc.layers[1].id;
  return doc;
}

// Import never throws: bad objects are dropped and counted.
export function normalizeDocument(raw) {
  const out = { version: CREATIVE_VERSION, name: "Untitled", artboards: [], layers: [], activeLayerId: null, dropped: 0, printMode: "CMYK", unit: "mm" };
  if (!raw || typeof raw !== "object") return { ...createDocument(), dropped: 0 };
  out.printMode = raw.printMode === "RGB" ? "RGB" : "CMYK";
  out.name = String(raw.name || "Untitled").slice(0, 120);
  for (const a of (raw.artboards || []).slice(0, LIMITS.artboards)) out.artboards.push(createArtboard(a));
  if (!out.artboards.length) out.artboards.push(createArtboard());
  let total = 0;
  for (const l of (raw.layers || []).slice(0, LIMITS.layers)) {
    const layer = { ...createLayer(l.name), id: l.id || uid("ly"), visible: l.visible !== false, locked: !!l.locked };
    for (const o of l.objects || []) {
      if (total >= LIMITS.objects) { out.dropped++; continue; }
      try { layer.objects.push(createObject(o.type, o)); total++; } catch { out.dropped++; }
    }
    out.layers.push(layer);
  }
  if (!out.layers.length) out.layers.push(createLayer());
  out.activeLayerId = out.layers.some((l) => l.id === raw.activeLayerId) ? raw.activeLayerId : out.layers[0].id;
  return out;
}
