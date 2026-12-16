import { TEXT_FONTS, TEXT_SIZES } from "./present-style.mjs";

export const STYLE_GROUPS = ["Presentation", "Headings", "Text", "Special", "Custom"];

const ALIGNS = ["left", "center", "right", "justify"];
const HEX = /^#[0-9A-Fa-f]{6}$/;

function outline(level) {
  const size = level === 1 ? "lg" : level <= 3 ? undefined : "sm";
  return {
    id: "outline" + level,
    label: "Outline " + level,
    group: "Presentation",
    ...(level > 1 ? { parent: "outline" + (level - 1) } : {}),
    ...(size ? { size } : {}),
  };
}

export const STYLE_PRESETS = [
  { id: "title", label: "Title", group: "Presentation", size: "xl", bold: true },
  { id: "subtitle", label: "Subtitle", group: "Presentation", size: "lg", bold: false },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(outline),
  { id: "default", label: "Default", group: "Text" },
  { id: "heading", label: "Heading", group: "Headings", size: "xl", bold: true },
  { id: "subheading", label: "Subheading", group: "Headings", size: "lg", bold: true },
  { id: "centered", label: "Centered heading", group: "Headings", size: "xl", bold: true, align: "center" },
  { id: "classic", label: "Classic serif", group: "Headings", font: "georgia", bold: true },
  { id: "strong", label: "Strong", group: "Text", bold: true },
  { id: "emphasis", label: "Emphasis", group: "Text", italic: true },
  { id: "underlined", label: "Underlined", group: "Text", underline: true },
  { id: "caption", label: "Caption", group: "Text", size: "sm", italic: true, color: "#5F6368" },
  { id: "accent", label: "Accent", group: "Special", bold: true, color: "#1A73E8" },
  { id: "quote", label: "Quote", group: "Special", font: "georgia", italic: true, size: "lg", align: "center" },
  { id: "code", label: "Code", group: "Special", font: "courier", size: "sm" },
];

export const DRAWING_STYLES = [
  { id: "d-default", label: "Default Drawing Style", group: "Drawing", kind: "drawing", fill: "#1A73E8" },
  { id: "d-filled", label: "Filled", group: "Drawing", kind: "drawing" },
  { id: "d-filled-blue", label: "Filled Blue", group: "Drawing", kind: "drawing", parent: "d-filled", fill: "#1A73E8" },
  { id: "d-filled-green", label: "Filled Green", group: "Drawing", kind: "drawing", parent: "d-filled", fill: "#107C41" },
  { id: "d-filled-red", label: "Filled Red", group: "Drawing", kind: "drawing", parent: "d-filled", fill: "#D93025" },
  { id: "d-filled-yellow", label: "Filled Yellow", group: "Drawing", kind: "drawing", parent: "d-filled", fill: "#F5B301" },
  { id: "d-outlined", label: "Outlined", group: "Drawing", kind: "drawing", fill: "#FFFFFF", stroke: "#202124", strokeWidth: 3 },
  { id: "d-outlined-blue", label: "Outlined Blue", group: "Drawing", kind: "drawing", parent: "d-outlined", fill: "#FFFFFF", stroke: "#1A73E8", strokeWidth: 3 },
  { id: "d-outlined-green", label: "Outlined Green", group: "Drawing", kind: "drawing", parent: "d-outlined", fill: "#FFFFFF", stroke: "#107C41", strokeWidth: 3 },
  { id: "d-outlined-red", label: "Outlined Red", group: "Drawing", kind: "drawing", parent: "d-outlined", fill: "#FFFFFF", stroke: "#D93025", strokeWidth: 3 },
  { id: "d-outlined-yellow", label: "Outlined Yellow", group: "Drawing", kind: "drawing", parent: "d-outlined", fill: "#FFFFFF", stroke: "#F5B301", strokeWidth: 3 },
];

export const STYLE_FILTERS = [
  { id: "all", label: "All Styles" },
  { id: "applied", label: "Applied Styles" },
  { id: "custom", label: "Custom Styles" },
];

export function findPreset(id) {
  return STYLE_PRESETS.find((p) => p.id === id) ?? null;
}

export function presetPatch(preset, role) {
  if (!preset || (role !== "title" && role !== "body")) return {};
  const title = role === "title";
  const patch = {
    [role + "Font"]: preset.font ?? null,
    [role + "Size"]: preset.size ?? null,
    [role + "Italic"]: preset.italic ? "italic" : null,
    [role + "Underline"]: preset.underline ? "underline" : null,
    [role + "Align"]: preset.align ?? null,
    [title ? "titleColor" : "textColor"]: preset.color ?? null,
  };
  if (title) patch.titleBold = preset.bold === false ? "normal" : null;
  else patch.bodyBold = preset.bold === true ? "bold" : null;
  return patch;
}

export function presetPreview(preset) {
  const font = TEXT_FONTS.find((f) => f.id === (preset.font ?? "default"));
  const size = TEXT_SIZES.find((s) => s.id === (preset.size ?? "md"));
  return {
    fontFamily: font?.css ?? undefined,
    fontSize: Math.round(13 * (size?.scale ?? 1)) + "px",
    fontWeight: preset.bold ? 700 : 400,
    fontStyle: preset.italic ? "italic" : "normal",
    textDecoration: preset.underline ? "underline" : "none",
    textAlign: preset.align ?? "left",
    color: preset.color ?? undefined,
  };
}

export function textMatches(preset, role, textStyle) {
  if (!preset || (role !== "title" && role !== "body")) return false;
  const patch = presetPatch(preset, role);
  const current = textStyle ?? {};
  return Object.keys(patch).every((key) => (current[key] ?? null) === (patch[key] ?? null));
}

export function drawingPatch(style) {
  const patch = {};
  if (style && style.fill) patch.fill = style.fill;
  patch.stroke = style && style.stroke ? style.stroke : null;
  patch.strokeWidth = style && style.stroke ? style.strokeWidth ?? 3 : null;
  return patch;
}

export function drawingMatches(style, element) {
  if (!style || !element || element.type !== "shape") return false;
  if (style.fill && element.fill !== style.fill) return false;
  if ((element.stroke ?? null) !== (style.stroke ?? null)) return false;
  return (element.strokeWidth ?? null) === (style.stroke ? style.strokeWidth ?? 3 : null);
}

export function captureTextPreset(textStyle, role, label, id) {
  const ts = textStyle ?? {};
  const title = role === "title";
  const item = { id, label, group: "Custom", custom: true };
  if (ts[role + "Font"]) item.font = ts[role + "Font"];
  if (ts[role + "Size"]) item.size = ts[role + "Size"];
  if (ts[role + "Italic"] === "italic") item.italic = true;
  if (ts[role + "Underline"] === "underline") item.underline = true;
  if (ts[role + "Align"]) item.align = ts[role + "Align"];
  const color = ts[title ? "titleColor" : "textColor"];
  if (color) item.color = color;
  if (title && ts.titleBold === "normal") item.bold = false;
  if (!title && ts.bodyBold === "bold") item.bold = true;
  return item;
}

export function captureDrawingStyle(element, label, id) {
  const item = { id, label, group: "Custom", custom: true, kind: "drawing" };
  if (element && element.fill) item.fill = element.fill;
  if (element && element.stroke) {
    item.stroke = element.stroke;
    item.strokeWidth = element.strokeWidth ?? 3;
  }
  return item;
}

export const MAX_CUSTOM_STYLES = 50;

export function cleanCustomStyles(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const r of raw) {
    if (out.length >= MAX_CUSTOM_STYLES) break;
    if (!r || typeof r !== "object") continue;
    const id = typeof r.id === "string" && /^[\w-]{1,40}$/.test(r.id) ? r.id : "";
    const label = typeof r.label === "string" ? r.label.trim().slice(0, 40) : "";
    if (!id || !label || seen.has(id)) continue;
    seen.add(id);
    const item = { id, label, group: "Custom", custom: true };
    if (r.kind === "drawing") {
      item.kind = "drawing";
      if (typeof r.fill === "string" && HEX.test(r.fill)) item.fill = r.fill.toUpperCase();
      if (typeof r.stroke === "string" && HEX.test(r.stroke)) {
        item.stroke = r.stroke.toUpperCase();
        const w = typeof r.strokeWidth === "number" && Number.isFinite(r.strokeWidth) ? r.strokeWidth : 3;
        item.strokeWidth = Math.min(40, Math.max(1, Math.round(w * 10) / 10));
      }
    } else {
      if (TEXT_FONTS.some((f) => f.id === r.font && f.id !== "default")) item.font = r.font;
      if (TEXT_SIZES.some((s) => s.id === r.size && s.id !== "md")) item.size = r.size;
      if (typeof r.bold === "boolean") item.bold = r.bold;
      if (r.italic === true) item.italic = true;
      if (r.underline === true) item.underline = true;
      if (ALIGNS.includes(r.align)) item.align = r.align;
      if (typeof r.color === "string" && HEX.test(r.color)) item.color = r.color.toUpperCase();
    }
    out.push(item);
  }
  return out;
}

export function buildRows(items, options = {}) {
  const { hierarchical = false, filter = "all", isApplied } = options;
  let list = items.slice();
  if (filter === "custom") list = list.filter((i) => i.custom);
  else if (filter === "applied") list = list.filter((i) => (isApplied ? isApplied(i) : false));
  if (!hierarchical) {
    return list.slice().sort((a, b) => a.label.localeCompare(b.label)).map((item) => ({ item, level: 0 }));
  }
  const byId = new Map(list.map((i) => [i.id, i]));
  const depth = (item) => {
    let level = 0;
    let at = item;
    while (at.parent && byId.has(at.parent) && level < 8) {
      level += 1;
      at = byId.get(at.parent);
    }
    return level;
  };
  return list.map((item) => ({ item, level: depth(item) }));
}
