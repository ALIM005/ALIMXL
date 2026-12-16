import { normalizeHex } from "./present-colors.mjs";
import { EXTRA_KEYS, validExtra, isExtraClear, resolveExtra } from "./present-text-extra.mjs";

export const TEXT_FONTS = [
  { id: "default", name: "Theme default", css: null, pptx: "Arial" },
  { id: "arial", name: "Arial", css: "Arial, Helvetica, sans-serif", pptx: "Arial" },
  { id: "georgia", name: "Georgia", css: 'Georgia, "Times New Roman", serif', pptx: "Georgia" },
  { id: "times", name: "Times New Roman", css: '"Times New Roman", Times, serif', pptx: "Times New Roman" },
  { id: "verdana", name: "Verdana", css: "Verdana, Geneva, sans-serif", pptx: "Verdana" },
  { id: "trebuchet", name: "Trebuchet MS", css: '"Trebuchet MS", Arial, sans-serif', pptx: "Trebuchet MS" },
  { id: "calibri", name: "Calibri", css: 'Calibri, "Segoe UI", Arial, sans-serif', pptx: "Calibri" },
  { id: "cambria", name: "Cambria", css: "Cambria, Georgia, serif", pptx: "Cambria" },
  { id: "courier", name: "Courier New", css: '"Courier New", Courier, monospace', pptx: "Courier New" },
];

export const TEXT_SIZES = [
  { id: "sm", name: "Small", scale: 0.85 },
  { id: "md", name: "Medium", scale: 1 },
  { id: "lg", name: "Large", scale: 1.2 },
  { id: "xl", name: "X-Large", scale: 1.4 },
];

export const TEXT_STYLE_KEYS = ["titleFont", "bodyFont", "titleSize", "bodySize", "titleColor", "textColor", "titleAlign", "bodyAlign", "titleBold", "bodyBold", "titleItalic", "bodyItalic", "titleUnderline", "bodyUnderline", ...EXTRA_KEYS];

const ALIGN_KEYS = ["titleAlign", "bodyAlign"];
const ALIGN_VALUES = ["left", "center", "right", "justify"];

const FONT_KEYS = ["titleFont", "bodyFont"];
const SIZE_KEYS = ["titleSize", "bodySize"];

export function sizeScale(id) {
  const named = TEXT_SIZES.find((s) => s.id === id);
  if (named) return named.scale;
  const m = typeof id === "string" ? /^p(\d{2,3})$/.exec(id) : null;
  return m ? Number(m[1]) / 100 : 1;
}

export function sizePercent(id) {
  return Math.round(sizeScale(id) * 100);
}

export function pctSizeId(percent) {
  if (!Number.isFinite(percent)) return null;
  const n = Math.min(300, Math.max(40, Math.round(percent)));
  return n === 100 ? null : "p" + n;
}

function validSize(value) {
  if (typeof value !== "string") return null;
  if (TEXT_SIZES.some((s) => s.id === value && s.id !== "md")) return value;
  const m = /^p(\d{2,3})$/.exec(value);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 40 && n <= 300 && n !== 100 ? value : null;
}

function validValue(key, value) {
  if (EXTRA_KEYS.includes(key)) return validExtra(key, value);
  if (ALIGN_KEYS.includes(key)) return ALIGN_VALUES.includes(value) ? value : null;
  if (key === "titleBold") return value === "normal" ? value : null;
  if (key === "bodyBold") return value === "bold" ? value : null;
  if (key === "titleItalic" || key === "bodyItalic") return value === "italic" ? value : null;
  if (key === "titleUnderline" || key === "bodyUnderline") return value === "underline" ? value : null;
  if (FONT_KEYS.includes(key)) return TEXT_FONTS.some((f) => f.id === value && f.id !== "default") ? value : null;
  if (SIZE_KEYS.includes(key)) return validSize(value);
  return normalizeHex(value);
}

export function cleanTextStyle(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const key of TEXT_STYLE_KEYS) {
    const value = validValue(key, raw[key]);
    if (value) out[key] = value;
  }
  return out;
}

function isClearValue(key, value) {
  if (value === null || value === "") return true;
  if (EXTRA_KEYS.includes(key)) return isExtraClear(key, value);
  if (key === "titleBold") return value === "bold";
  if (key === "bodyBold") return value === "normal";
  if (key.endsWith("Italic") || key.endsWith("Underline")) return value === "normal";
  if (FONT_KEYS.includes(key)) return value === "default";
  if (SIZE_KEYS.includes(key)) return value === "md" || value === "p100";
  return false;
}

export function mergeTextStyle(current, patch) {
  if (patch === null) return {};
  const next = cleanTextStyle(current);
  if (!patch || typeof patch !== "object") return next;
  for (const key of TEXT_STYLE_KEYS) {
    if (!(key in patch)) continue;
    if (isClearValue(key, patch[key])) {
      delete next[key];
      continue;
    }
    const value = validValue(key, patch[key]);
    if (value) next[key] = value;
  }
  return next;
}

export function resolveTextStyle(slide, theme) {
  const s = cleanTextStyle(slide?.textStyle);
  const titleFont = TEXT_FONTS.find((f) => f.id === s.titleFont) ?? TEXT_FONTS[0];
  const bodyFont = TEXT_FONTS.find((f) => f.id === s.bodyFont) ?? TEXT_FONTS[0];
  return {
    titleFont: titleFont.css ?? theme.fonts?.title ?? null,
    bodyFont: bodyFont.css ?? theme.fonts?.body ?? null,
    titlePptx: s.titleFont ? titleFont.pptx : theme.fonts?.titlePptx ?? null,
    bodyPptx: s.bodyFont ? bodyFont.pptx : theme.fonts?.bodyPptx ?? null,
    titleScale: sizeScale(s.titleSize),
    bodyScale: sizeScale(s.bodySize),
    titleColor: s.titleColor ?? theme.title,
    textColor: s.textColor ?? (slide?.layout === "title" && theme.sub ? theme.sub : theme.text),
    titleAlign: s.titleAlign ?? null,
    bodyAlign: s.bodyAlign ?? null,
    titleBold: s.titleBold === "normal" ? false : null,
    bodyBold: s.bodyBold === "bold" ? true : null,
    titleItalic: s.titleItalic === "italic" ? true : null,
    bodyItalic: s.bodyItalic === "italic" ? true : null,
    titleUnderline: s.titleUnderline === "underline" ? true : null,
    bodyUnderline: s.bodyUnderline === "underline" ? true : null,
    ext: { title: resolveExtra(s, "title"), body: resolveExtra(s, "body") },
  };
}

function sameStyle(a, b) {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => a[k] === b[k]);
}

function withStyle(slide, style) {
  const next = { ...slide };
  if (Object.keys(style).length) next.textStyle = style;
  else delete next.textStyle;
  return next;
}

export function setSlideTextStyle(deck, index, patch) {
  if (!Number.isInteger(index) || index < 0 || index >= deck.slides.length) return deck;
  const slide = deck.slides[index];
  const current = cleanTextStyle(slide.textStyle);
  const next = mergeTextStyle(current, patch);
  if (sameStyle(current, next)) return deck;
  const slides = deck.slides.slice();
  slides[index] = withStyle(slide, next);
  return { ...deck, slides };
}

export function setAllTextStyles(deck, style) {
  const clean = cleanTextStyle(style);
  let changed = false;
  const slides = deck.slides.map((slide) => {
    if (sameStyle(cleanTextStyle(slide.textStyle), clean)) return slide;
    changed = true;
    return withStyle(slide, clean);
  });
  return changed ? { ...deck, slides } : deck;
}
