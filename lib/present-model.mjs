import { SHOWCASE_MASTERS } from "./present-showcase.mjs";
import { DESIGNED_MASTERS } from "./present-masters.mjs";
export const SLIDE_WIDTH = 1280;
export const SLIDE_HEIGHT = 720;
import { cleanTextStyle } from "./present-style.mjs";
import { deckMasterFields, withMasterStyle } from "./present-master-view.mjs";
import { framesField } from "./present-frames.mjs";
import { TRANSITION_IDS, validVariant } from "./present-transitions.mjs";
import { SOUND_IDS } from "./present-sound.mjs";

export const MAX_SLIDES = 200;
import { LAYOUT_DEFS } from "./present-layouts.mjs";
import { SHAPES, findShape } from "./present-shapes.mjs";

export const LAYOUTS = LAYOUT_DEFS.map((def) => def.id);
export const DEFAULT_THEME_ID = "clean-mint";

export const THEMES = [
  { id: "forest-gold", name: "Forest & Gold", background: "#04290F", title: "#F2B705", text: "#E9F4EC", accent: "#2FBF71" },
  { id: "clean-mint", name: "Clean Mint", background: "#FFFFFF", title: "#04290F", text: "#0F1F17", accent: "#107C41" },
  { id: "midnight", name: "Midnight", background: "#0B1020", title: "#FFFFFF", text: "#E5E7EB", accent: "#5B8CFF" },
  { id: "royal-purple", name: "Royal Purple", background: "#2A1458", title: "#FFFFFF", text: "#EDE9FE", accent: "#C084FC" },
  { id: "paper", name: "Paper", background: "#FAF7F0", title: "#1F2937", text: "#374151", accent: "#B45309" },
  { id: "sunset", name: "Sunset", background: "#FFF4E6", title: "#7C2D12", text: "#431407", accent: "#F97316" },
];

const MAX_TITLE = 200;
const MAX_BULLETS = 30;
const MAX_BULLET = 500;
const MAX_NOTES = 5000;
const MAX_NAME = 120;
const MIN_ELEMENT = 24;
const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const DEFAULT_SHAPE_FILL = "#1A73E8";

export const SHAPE_KINDS = SHAPES.map((shape) => shape.id);
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const IMAGE_PREFIX = /^data:image\/(png|jpeg|webp|gif);base64,/;

export const MAX_ELEMENTS = 30;
export const MAX_IMAGE_CHARS = 3000000;

function cleanText(value, max) {
  return String(value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .slice(0, max);
}

function cleanBody(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_BULLETS).map((item) => cleanText(item, MAX_BULLET));
}

function validIndex(deck, index) {
  return Number.isInteger(index) && index >= 0 && index < deck.slides.length;
}

function num(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

export function makeId(prefix) {
  const c = globalThis.crypto;
  const rand =
    c && typeof c.randomUUID === "function"
      ? c.randomUUID().replace(/-/g, "").slice(0, 16)
      : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return `${prefix}_${rand}`;
}

export const MASTERS = [...THEMES, ...DESIGNED_MASTERS, ...SHOWCASE_MASTERS];

export function getTheme(themeId) {
  return MASTERS.find((theme) => theme.id === themeId) ?? THEMES.find((t) => t.id === DEFAULT_THEME_ID) ?? THEMES[0];
}

export const SLIDE_FORMATS = [
  { id: "wide", name: "Widescreen (16:9)", ratio: 16 / 9 },
  { id: "wide-10", name: "Widescreen (16:10)", ratio: 16 / 10 },
  { id: "standard", name: "Standard (4:3)", ratio: 4 / 3 },
  { id: "photo", name: "Photo (3:2)", ratio: 3 / 2 },
  { id: "square", name: "Square (1:1)", ratio: 1 },
  { id: "a4", name: "A4 / A3 paper", ratio: Math.SQRT2 },
  { id: "letter", name: "Letter", ratio: 11 / 8.5 },
  { id: "legal", name: "Legal", ratio: 14 / 8.5 },
];

export function getSlideSize(deck) {
  const def = SLIDE_FORMATS.find((f) => f.id === deck?.format) ?? SLIDE_FORMATS[0];
  const portrait = deck?.orientation === "portrait";
  const ratio = portrait ? 1 / def.ratio : def.ratio;
  const h = Math.round(SLIDE_WIDTH / ratio);
  return {
    w: SLIDE_WIDTH,
    h,
    ratio: SLIDE_WIDTH / h,
    inchW: 10,
    inchH: Math.round((10 / ratio) * 10000) / 10000,
    format: def.id,
    orientation: portrait ? "portrait" : "landscape",
  };
}

function formatFields(raw) {
  const out = {};
  if (raw && SLIDE_FORMATS.some((f) => f.id === raw.format) && raw.format !== SLIDE_FORMATS[0].id) out.format = raw.format;
  if (raw && raw.orientation === "portrait") out.orientation = "portrait";
  return out;
}

export function setSlideFormat(deck, patch) {
  if (!patch || typeof patch !== "object") return deck;
  const oldSize = getSlideSize(deck);
  const nextFormat = SLIDE_FORMATS.some((f) => f.id === patch.format) ? patch.format : (deck.format ?? SLIDE_FORMATS[0].id);
  const nextOrientation = patch.orientation === "portrait" || patch.orientation === "landscape" ? patch.orientation : (deck.orientation ?? "landscape");
  const fields = formatFields({ format: nextFormat, orientation: nextOrientation });
  if (deck.format === fields.format && deck.orientation === fields.orientation) return deck;
  const newSize = getSlideSize(fields);
  const k = newSize.h / oldSize.h;
  const slides =
    newSize.h === oldSize.h
      ? deck.slides
      : deck.slides.map((slide) => {
          if (!slide.elements || !slide.elements.length) return slide;
          return {
            ...slide,
            elements: slide.elements.map((el) => {
              let w = el.w;
              let h = el.h;
              if (h > newSize.h) {
                const s = newSize.h / h;
                w = Math.max(MIN_ELEMENT, w * s);
                h = newSize.h;
              }
              const x = clamp(el.x, 0, SLIDE_WIDTH - w);
              const y = clamp(el.y * k, 0, newSize.h - h);
              return { ...el, x: round1(x), y: round1(y), w: round1(w), h: round1(h) };
            }),
          };
        });
  const base = { ...deck };
  delete base.format;
  delete base.orientation;
  return { ...base, ...fields, slides };
}

export function createSlide(layout = "content") {
  return {
    id: makeId("s"),
    layout: LAYOUTS.includes(layout) ? layout : "content",
    title: "",
    body: [],
    notes: "",
    elements: [],
    more: [],
  };
}

export function createDeck(name = "Untitled presentation", themeId = DEFAULT_THEME_ID) {
  return {
    version: 1,
    id: makeId("deck"),
    name: cleanText(name, MAX_NAME).trim() || "Untitled presentation",
    themeId: getTheme(themeId).id,
    slides: [createSlide("content")],
  };
}

export function createStarterDeck(name = "Untitled presentation", themeId = DEFAULT_THEME_ID) {
  const deck = createDeck(name, themeId);
  return { ...deck, slides: deck.slides.map((slide) => ({ ...slide, textStyle: { bodyAlign: "center", bodyVAlign: "middle" } })) };
}

export function addSlide(deck, atIndex = deck.slides.length, layout = "content") {
  if (deck.slides.length >= MAX_SLIDES) return deck;
  const at = Number.isInteger(atIndex) ? Math.min(Math.max(atIndex, 0), deck.slides.length) : deck.slides.length;
  const slides = deck.slides.slice();
  slides.splice(at, 0, withMasterStyle(createSlide(layout), deck));
  return { ...deck, slides };
}

export function deleteSlide(deck, index) {
  if (!validIndex(deck, index) || deck.slides.length <= 1) return deck;
  return { ...deck, slides: deck.slides.filter((_, i) => i !== index) };
}

export function moveSlide(deck, from, to) {
  if (!validIndex(deck, from) || !validIndex(deck, to) || from === to) return deck;
  const slides = deck.slides.slice();
  const [moved] = slides.splice(from, 1);
  slides.splice(to, 0, moved);
  return { ...deck, slides };
}

export function duplicateSlide(deck, index) {
  if (!validIndex(deck, index) || deck.slides.length >= MAX_SLIDES) return deck;
  const source = deck.slides[index];
  const idMap = new Map();
  const copy = {
    ...source,
    id: makeId("s"),
    body: source.body.slice(),
    more: (source.more ?? []).map((lines) => lines.slice()),
    ...(source.frames ? { frames: Object.fromEntries(Object.entries(source.frames).map(([k, v]) => [k, { ...v }])) } : {}),
    elements: (source.elements ?? []).map((el) => {
      const id = makeId("e");
      idMap.set(el.id, id);
      return { ...el, id };
    }),
  };
  if (source.animations) copy.animations = source.animations.map((a) => ({ ...a, id: makeId("a"), target: idMap.get(a.target) ?? a.target }));
  const slides = deck.slides.slice();
  slides.splice(index + 1, 0, copy);
  return { ...deck, slides };
}

export function updateSlide(deck, index, patch) {
  if (!validIndex(deck, index) || !patch || typeof patch !== "object") return deck;
  const current = deck.slides[index];
  const next = { ...current };
  if ("title" in patch) next.title = cleanText(patch.title, MAX_TITLE);
  if ("body" in patch) next.body = cleanBody(patch.body);
  if ("notes" in patch) next.notes = cleanText(patch.notes, MAX_NOTES);
  if ("more" in patch) next.more = normalizeMore(patch.more);
  if ("layout" in patch && LAYOUTS.includes(patch.layout)) next.layout = patch.layout;
  if ("name" in patch) {
    const label = cleanText(patch.name, MAX_NAME).trim();
    if (label) next.name = label;
    else delete next.name;
  }
  if ("background" in patch) {
    const value = patch.background;
    if (value === null || value === "") delete next.background;
    else if (typeof value === "string" && HEX_RE.test(value)) next.background = value.toUpperCase();
  }
  if ("backgroundGradient" in patch) {
    const gradient = normalizeGradient(patch.backgroundGradient);
    if (gradient) next.backgroundGradient = gradient;
    else delete next.backgroundGradient;
  }
  if ("backgroundImage" in patch) {
    if (typeof patch.backgroundImage === "string" && isImageSource(patch.backgroundImage)) next.backgroundImage = patch.backgroundImage;
    else delete next.backgroundImage;
  }
  if ("masterBackground" in patch) {
    if (patch.masterBackground === false) next.masterBackground = false;
    else delete next.masterBackground;
  }
  if ("masterObjects" in patch) {
    if (patch.masterObjects === false) next.masterObjects = false;
    else delete next.masterObjects;
  }
  const slides = deck.slides.slice();
  slides[index] = next;
  return { ...deck, slides };
}

export function setTheme(deck, themeId) {
  if (!MASTERS.some((theme) => theme.id === themeId)) return deck;
  return { ...deck, themeId };
}

export function setAllBackgrounds(deck, background) {
  const clean = typeof background === "string" && HEX_RE.test(background) ? background.toUpperCase() : null;
  let changed = false;
  const slides = deck.slides.map((slide) => {
    if ((slide.background ?? null) === clean) return slide;
    changed = true;
    const next = { ...slide };
    if (clean) next.background = clean;
    else delete next.background;
    return next;
  });
  return changed ? { ...deck, slides } : deck;
}

export function renameDeck(deck, name) {
  const clean = cleanText(name, MAX_NAME).trim();
  return clean ? { ...deck, name: clean } : deck;
}

export function isImageSource(src) {
  return typeof src === "string" && src.length <= MAX_IMAGE_CHARS && IMAGE_PREFIX.test(src.slice(0, 40));
}

export function createImageElement({ src, width, height, alt = "" }) {
  if (!isImageSource(src)) throw new Error("This picture cannot be used.");
  const ratio = width > 0 && height > 0 ? width / height : 16 / 9;
  let w = SLIDE_WIDTH * 0.5;
  let h = w / ratio;
  if (h > SLIDE_HEIGHT * 0.7) {
    h = SLIDE_HEIGHT * 0.7;
    w = h * ratio;
  }
  if (w < MIN_ELEMENT) {
    w = MIN_ELEMENT;
    h = Math.min(SLIDE_HEIGHT, w / ratio);
  }
  if (h < MIN_ELEMENT) {
    h = MIN_ELEMENT;
    w = Math.min(SLIDE_WIDTH, h * ratio);
  }
  w = round1(w);
  h = round1(h);
  return {
    id: makeId("e"),
    type: "image",
    x: round1((SLIDE_WIDTH - w) / 2),
    y: round1((SLIDE_HEIGHT - h) / 2),
    w,
    h,
    src,
    alt: cleanText(alt, 200),
  };
}

const MAX_MORE = 5;

function normalizeMore(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, MAX_MORE).map((item) => (Array.isArray(item) ? cleanBody(item) : []));
}

function normalizeImage(raw, seen, height = SLIDE_HEIGHT) {
  if (!raw || typeof raw !== "object" || raw.type !== "image" || !isImageSource(raw.src)) return null;
  const w = clamp(num(raw.w, 320), MIN_ELEMENT, SLIDE_WIDTH);
  const h = clamp(num(raw.h, 180), MIN_ELEMENT, height);
  const x = clamp(num(raw.x, 0), 0, SLIDE_WIDTH - w);
  const y = clamp(num(raw.y, 0), 0, height - h);
  let id = typeof raw.id === "string" && ID_RE.test(raw.id) ? raw.id : "";
  if (!id || seen.has(id)) id = makeId("e");
  seen.add(id);
  return { id, type: "image", x: round1(x), y: round1(y), w: round1(w), h: round1(h), src: raw.src, alt: cleanText(raw.alt, 200) };
}

export function createShapeElement(kind, fill = DEFAULT_SHAPE_FILL) {
  if (!SHAPE_KINDS.includes(kind)) throw new Error("This shape is not available.");
  const [shapeW, shapeH] = findShape(kind).size;
  const w = round1(shapeW);
  const h = round1(shapeH);
  return {
    id: makeId("e"),
    type: "shape",
    kind,
    x: round1((SLIDE_WIDTH - w) / 2),
    y: round1((SLIDE_HEIGHT - h) / 2),
    w,
    h,
    fill: typeof fill === "string" && HEX_RE.test(fill) ? fill.toUpperCase() : DEFAULT_SHAPE_FILL,
  };
}

function normalizeShape(raw, seen, height = SLIDE_HEIGHT) {
  if (!SHAPE_KINDS.includes(raw.kind)) return null;
  const w = clamp(num(raw.w, 240), MIN_ELEMENT, SLIDE_WIDTH);
  const h = clamp(num(raw.h, 160), MIN_ELEMENT, height);
  const x = clamp(num(raw.x, 0), 0, SLIDE_WIDTH - w);
  const y = clamp(num(raw.y, 0), 0, height - h);
  let id = typeof raw.id === "string" && ID_RE.test(raw.id) ? raw.id : "";
  if (!id || seen.has(id)) id = makeId("e");
  seen.add(id);
  const fill = typeof raw.fill === "string" && HEX_RE.test(raw.fill) ? raw.fill.toUpperCase() : DEFAULT_SHAPE_FILL;
  return { id, type: "shape", kind: raw.kind, x: round1(x), y: round1(y), w: round1(w), h: round1(h), fill, ...strokeFields(raw) };
}

function textStyleField(raw) {
  const clean = cleanTextStyle(raw);
  return Object.keys(clean).length ? { textStyle: clean } : {};
}

function backgroundField(value) {
  return typeof value === "string" && HEX_RE.test(value) ? { background: value.toUpperCase() } : {};
}

function strokeFields(raw) {
  const out = {};
  if (typeof raw.stroke === "string" && HEX_RE.test(raw.stroke)) out.stroke = raw.stroke.toUpperCase();
  if (typeof raw.strokeWidth === "number" && Number.isFinite(raw.strokeWidth)) out.strokeWidth = round1(clamp(raw.strokeWidth, 1, 40));
  return out;
}

function normalizeGradient(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (typeof raw.from !== "string" || !HEX_RE.test(raw.from) || typeof raw.to !== "string" || !HEX_RE.test(raw.to)) return null;
  const angle = typeof raw.angle === "number" && Number.isFinite(raw.angle) ? raw.angle : 180;
  return { from: raw.from.toUpperCase(), to: raw.to.toUpperCase(), angle: Math.round(((angle % 360) + 360) % 360) };
}

function slideBackdropFields(raw) {
  const out = {};
  const gradient = normalizeGradient(raw.backgroundGradient);
  if (gradient) out.backgroundGradient = gradient;
  if (typeof raw.backgroundImage === "string" && isImageSource(raw.backgroundImage)) out.backgroundImage = raw.backgroundImage;
  if (raw.masterBackground === false) out.masterBackground = false;
  if (raw.masterObjects === false) out.masterObjects = false;
  return out;
}

function elementExtras(raw) {
  const out = {};
  if (typeof raw.opacity === "number" && Number.isFinite(raw.opacity) && raw.opacity < 1) out.opacity = Math.round(clamp(raw.opacity, 0.05, 1) * 100) / 100;
  if (typeof raw.rotation === "number" && Number.isFinite(raw.rotation)) {
    const turn = Math.round((((raw.rotation % 360) + 540) % 360 - 180) * 10) / 10;
    if (turn !== 0) out.rotation = turn;
  }
  if (raw.flipH === true) out.flipH = true;
  if (raw.flipV === true) out.flipV = true;
  if (raw.shadow === true) out.shadow = true;
  return out;
}

function shapeTextFields(raw) {
  const out = {};
  if (typeof raw.text === "string") {
    const text = raw.text.replace(/\r\n?/g, "\n").slice(0, 500);
    if (text.trim()) out.text = text;
  }
  if (typeof raw.textColor === "string" && HEX_RE.test(raw.textColor)) out.textColor = raw.textColor.toUpperCase();
  if (typeof raw.textSize === "number" && Number.isFinite(raw.textSize)) {
    const size = Math.round(clamp(raw.textSize, 40, 400));
    if (size !== 100) out.textSize = size;
  }
  if (raw.textBold === true) out.textBold = true;
  if (raw.textItalic === true) out.textItalic = true;
  if (raw.textAlign === "left" || raw.textAlign === "right") out.textAlign = raw.textAlign;
  return out;
}

function nameField(value) {
  if (typeof value !== "string") return {};
  const label = cleanText(value, MAX_NAME).trim();
  return label ? { name: label } : {};
}

function normalizeElement(raw, seen, height = SLIDE_HEIGHT) {
  if (!raw || typeof raw !== "object") return null;
  const el = raw.type === "shape" ? normalizeShape(raw, seen, height) : normalizeImage(raw, seen, height);
  return el ? { ...el, ...nameField(raw.name), ...elementExtras(raw), ...(el.type === "shape" && el.kind !== "line" ? shapeTextFields(raw) : {}) } : null;
}

function normalizeElements(list, height = SLIDE_HEIGHT) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of list.slice(0, MAX_ELEMENTS)) {
    const el = normalizeElement(raw, seen, height);
    if (el) out.push(el);
  }
  return out;
}

export function addElement(deck, index, element) {
  if (!validIndex(deck, index)) return deck;
  const list = deck.slides[index].elements ?? [];
  if (list.length >= MAX_ELEMENTS) return deck;
  const slideH = getSlideSize(deck).h;
  const centred = element && typeof element === "object" && typeof element.y === "number" && typeof element.h === "number" && Math.abs(element.y - (SLIDE_HEIGHT - element.h) / 2) < 0.06;
  const placed = centred && slideH !== SLIDE_HEIGHT ? { ...element, y: element.y + (slideH - SLIDE_HEIGHT) / 2 } : element;
  const clean = normalizeElement(placed, new Set(list.map((el) => el.id)), slideH);
  if (!clean) return deck;
  const slides = deck.slides.slice();
  slides[index] = { ...deck.slides[index], elements: [...list, clean] };
  return { ...deck, slides };
}

export function updateElement(deck, index, id, patch) {
  if (!validIndex(deck, index) || !patch || typeof patch !== "object") return deck;
  const list = deck.slides[index].elements ?? [];
  const at = list.findIndex((el) => el.id === id);
  if (at < 0) return deck;
  const el = list[at];
  const w = clamp(num(patch.w, el.w), MIN_ELEMENT, SLIDE_WIDTH);
  const slideH = getSlideSize(deck).h;
  const h = clamp(num(patch.h, el.h), MIN_ELEMENT, slideH);
  const x = clamp(num(patch.x, el.x), 0, SLIDE_WIDTH - w);
  const y = clamp(num(patch.y, el.y), 0, slideH - h);
  const alt = "alt" in patch ? cleanText(patch.alt, 200) : el.alt;
  const next = { ...el, x: round1(x), y: round1(y), w: round1(w), h: round1(h) };
  if (el.type === "image") next.alt = alt;
  if (el.type === "shape" && typeof patch.fill === "string" && HEX_RE.test(patch.fill)) next.fill = patch.fill.toUpperCase();
  if ("name" in patch) {
    const label = cleanText(patch.name, MAX_NAME).trim();
    if (label) next.name = label;
    else delete next.name;
  }
  if (el.type === "shape") {
    if ("stroke" in patch) {
      const value = patch.stroke;
      if (value === null || value === "") delete next.stroke;
      else if (typeof value === "string" && HEX_RE.test(value)) next.stroke = value.toUpperCase();
    }
    if ("strokeWidth" in patch) {
      const value = patch.strokeWidth;
      if (value === null) delete next.strokeWidth;
      else if (typeof value === "number" && Number.isFinite(value)) next.strokeWidth = round1(clamp(value, 1, 40));
    }
  }
  for (const key of ["opacity", "rotation", "flipH", "flipV", "shadow"]) {
    if (!(key in patch)) continue;
    const merged = elementExtras({ [key]: patch[key] });
    if (key in merged) next[key] = merged[key];
    else delete next[key];
  }
  if (el.type === "shape" && el.kind !== "line") {
    for (const key of ["text", "textColor", "textSize", "textBold", "textItalic", "textAlign"]) {
      if (!(key in patch)) continue;
      const merged = shapeTextFields({ [key]: patch[key] });
      if (key in merged) next[key] = merged[key];
      else delete next[key];
    }
  }
  if (next.x === el.x && next.y === el.y && next.w === el.w && next.h === el.h && next.alt === el.alt && next.fill === el.fill && next.name === el.name && next.stroke === el.stroke && next.strokeWidth === el.strokeWidth && next.opacity === el.opacity && next.rotation === el.rotation && next.flipH === el.flipH && next.flipV === el.flipV && next.shadow === el.shadow && next.text === el.text && next.textColor === el.textColor && next.textSize === el.textSize && next.textBold === el.textBold && next.textItalic === el.textItalic && next.textAlign === el.textAlign) return deck;
  const elements = list.slice();
  elements[at] = next;
  const slides = deck.slides.slice();
  slides[index] = { ...deck.slides[index], elements };
  return { ...deck, slides };
}

export function deleteElement(deck, index, id) {
  if (!validIndex(deck, index)) return deck;
  const list = deck.slides[index].elements ?? [];
  if (!list.some((el) => el.id === id)) return deck;
  const slides = deck.slides.slice();
  slides[index] = withAnimations(
    { ...deck.slides[index], elements: list.filter((el) => el.id !== id) },
    (deck.slides[index].animations ?? []).filter((a) => a.target !== id),
  );
  return { ...deck, slides };
}

export const TRANSITION_TYPES = TRANSITION_IDS;
export const TRANSITION_SPEEDS = ["slow", "medium", "fast"];

export function normalizeTransition(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const type = TRANSITION_TYPES.includes(src.type) ? src.type : "none";
  const out = { type, speed: TRANSITION_SPEEDS.includes(src.speed) ? src.speed : "medium" };
  if (validVariant(type, src.variant)) out.variant = src.variant;
  if (typeof src.duration === "number" && Number.isFinite(src.duration)) out.duration = Math.round(Math.min(20, Math.max(0.1, src.duration)) * 10) / 10;
  if (SOUND_IDS.includes(src.sound) && src.sound !== "none") {
    out.sound = src.sound;
    if (src.loop === true) out.loop = true;
  }
  if (src.advance === "auto" && typeof src.after === "number" && Number.isFinite(src.after)) {
    out.advance = "auto";
    out.after = Math.round(Math.min(600, Math.max(0.5, src.after)) * 10) / 10;
  }
  return out;
}

function isMeaningful(t) {
  return t.type !== "none" || !!t.sound || t.advance === "auto";
}

function transitionKey(raw) {
  const x = normalizeTransition(raw);
  return JSON.stringify(x.type === "none" ? { type: "none", sound: x.sound, loop: x.loop, advance: x.advance, after: x.after } : x);
}

function sameTransition(a, b) {
  return transitionKey(a) === transitionKey(b);
}

function withTransition(slide, transition) {
  const next = { ...slide };
  if (!isMeaningful(transition)) delete next.transition;
  else next.transition = transition;
  return next;
}

function transitionField(raw) {
  const t = normalizeTransition(raw);
  return isMeaningful(t) ? { transition: t } : {};
}

export function setTransition(deck, index, patch) {
  if (!validIndex(deck, index) || !patch || typeof patch !== "object") return deck;
  const current = deck.slides[index];
  const next = normalizeTransition({ ...normalizeTransition(current.transition), ...patch });
  if (sameTransition(current.transition, next)) return deck;
  const slides = deck.slides.slice();
  slides[index] = withTransition(current, next);
  return { ...deck, slides };
}

export function setAllTransitions(deck, transition) {
  const next = normalizeTransition(transition);
  if (deck.slides.every((slide) => sameTransition(slide.transition, next))) return deck;
  return { ...deck, slides: deck.slides.map((slide) => withTransition(slide, next)) };
}

export const ANIMATION_EFFECTS = ["appear", "fade", "fly-in", "zoom"];
export const ANIMATION_SPEEDS = ["slow", "medium", "fast"];
const MAX_ANIMATIONS = 50;

function normalizeAnimation(raw, isTarget) {
  if (!raw || typeof raw !== "object") return null;
  const target = typeof raw.target === "string" ? raw.target : "";
  if (!isTarget(target)) return null;
  const id = typeof raw.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : makeId("a");
  return {
    id,
    target,
    effect: ANIMATION_EFFECTS.includes(raw.effect) ? raw.effect : "fade",
    speed: ANIMATION_SPEEDS.includes(raw.speed) ? raw.speed : "medium",
  };
}

function targetCheck(elements) {
  const ids = new Set((elements ?? []).map((el) => el.id));
  return (t) => t === "title" || t === "body" || ids.has(t);
}

function animationsField(raw, elements) {
  if (!Array.isArray(raw)) return {};
  const isTarget = targetCheck(elements);
  const seen = new Set();
  const list = [];
  for (const item of raw.slice(0, MAX_ANIMATIONS)) {
    const a = normalizeAnimation(item, isTarget);
    if (!a || seen.has(a.id)) continue;
    seen.add(a.id);
    list.push(a);
  }
  return list.length ? { animations: list } : {};
}

function withAnimations(slide, list) {
  const next = { ...slide };
  if (list.length === 0) delete next.animations;
  else next.animations = list;
  return next;
}

export function addAnimation(deck, index, input) {
  if (!validIndex(deck, index) || !input || typeof input !== "object") return deck;
  const slide = deck.slides[index];
  const current = slide.animations ?? [];
  if (current.length >= MAX_ANIMATIONS) return deck;
  const made = normalizeAnimation({ ...input, id: undefined }, targetCheck(slide.elements));
  if (!made) return deck;
  const slides = deck.slides.slice();
  slides[index] = withAnimations(slide, [...current, made]);
  return { ...deck, slides };
}

export function updateAnimation(deck, index, id, patch) {
  if (!validIndex(deck, index) || !patch || typeof patch !== "object") return deck;
  const slide = deck.slides[index];
  const current = slide.animations ?? [];
  const at = current.findIndex((a) => a.id === id);
  if (at < 0) return deck;
  const old = current[at];
  const effect = ANIMATION_EFFECTS.includes(patch.effect) ? patch.effect : old.effect;
  const speed = ANIMATION_SPEEDS.includes(patch.speed) ? patch.speed : old.speed;
  if (effect === old.effect && speed === old.speed) return deck;
  const list = current.slice();
  list[at] = { ...old, effect, speed };
  const slides = deck.slides.slice();
  slides[index] = withAnimations(slide, list);
  return { ...deck, slides };
}

export function removeAnimation(deck, index, id) {
  if (!validIndex(deck, index)) return deck;
  const slide = deck.slides[index];
  const current = slide.animations ?? [];
  if (!current.some((a) => a.id === id)) return deck;
  const slides = deck.slides.slice();
  slides[index] = withAnimations(slide, current.filter((a) => a.id !== id));
  return { ...deck, slides };
}

export function moveAnimation(deck, index, id, delta) {
  if (!validIndex(deck, index)) return deck;
  const slide = deck.slides[index];
  const current = slide.animations ?? [];
  const from = current.findIndex((a) => a.id === id);
  const to = from + (delta < 0 ? -1 : 1);
  if (from < 0 || to < 0 || to >= current.length) return deck;
  const list = current.slice();
  [list[from], list[to]] = [list[to], list[from]];
  const slides = deck.slides.slice();
  slides[index] = withAnimations(slide, list);
  return { ...deck, slides };
}

export function playableAnimations(slide) {
  if (!slide) return [];
  const isTarget = targetCheck(slide.elements);
  return (slide.animations ?? []).filter((a) => isTarget(a.target));
}

function fail(message) {
  return { ok: false, message };
}

export function sanitizeDeck(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("This is not a presentation.");
  if (input.version !== 1) return fail("This presentation version is not supported.");
  if (!Array.isArray(input.slides) || input.slides.length === 0) return fail("The presentation has no slides.");
  if (input.slides.length > MAX_SLIDES) return fail("The presentation has too many slides.");
  const formatPart = formatFields(input);
  const slideHeight = getSlideSize(formatPart).h;
  const seen = new Set();
  const slides = [];
  for (const raw of input.slides) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail("A slide is damaged.");
    let id = typeof raw.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : "";
    if (!id || seen.has(id)) id = makeId("s");
    seen.add(id);
    const elements = normalizeElements(raw.elements, slideHeight);
    slides.push({
      id,
      layout: LAYOUTS.includes(raw.layout) ? raw.layout : "content",
      title: cleanText(raw.title, MAX_TITLE),
      body: cleanBody(raw.body),
      notes: cleanText(raw.notes, MAX_NOTES),
      elements,
      more: normalizeMore(raw.more),
      ...transitionField(raw.transition),
      ...animationsField(raw.animations, elements),
      ...nameField(raw.name),
      ...backgroundField(raw.background),
      ...slideBackdropFields(raw),
      ...textStyleField(raw.textStyle),
      ...framesField(raw.frames),
    });
  }
  const deckId = typeof input.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(input.id) ? input.id : makeId("deck");
  return {
    ok: true,
    deck: {
      version: 1,
      id: deckId,
      name: cleanText(input.name, MAX_NAME).trim() || "Untitled presentation",
      themeId: getTheme(input.themeId).id,
      ...formatPart,
      ...deckMasterFields(input),
      slides,
    },
  };
}

function hexToRgb(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error("Colour must look like #RRGGBB.");
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
