export const SLIDE_WIDTH = 1280;
export const SLIDE_HEIGHT = 720;
export const MAX_SLIDES = 200;
export const LAYOUTS = ["title", "content", "section"];
export const DEFAULT_THEME_ID = "forest-gold";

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

export function makeId(prefix) {
  const c = globalThis.crypto;
  const rand =
    c && typeof c.randomUUID === "function"
      ? c.randomUUID().replace(/-/g, "").slice(0, 16)
      : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return `${prefix}_${rand}`;
}

export function getTheme(themeId) {
  return THEMES.find((theme) => theme.id === themeId) ?? THEMES[0];
}

export function createSlide(layout = "content") {
  return {
    id: makeId("s"),
    layout: LAYOUTS.includes(layout) ? layout : "content",
    title: "",
    body: [],
    notes: "",
  };
}

export function createDeck(name = "Untitled presentation", themeId = DEFAULT_THEME_ID) {
  return {
    version: 1,
    id: makeId("deck"),
    name: cleanText(name, MAX_NAME).trim() || "Untitled presentation",
    themeId: getTheme(themeId).id,
    slides: [createSlide("title")],
  };
}

export function addSlide(deck, atIndex = deck.slides.length, layout = "content") {
  if (deck.slides.length >= MAX_SLIDES) return deck;
  const at = Number.isInteger(atIndex) ? Math.min(Math.max(atIndex, 0), deck.slides.length) : deck.slides.length;
  const slides = deck.slides.slice();
  slides.splice(at, 0, createSlide(layout));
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
  const copy = { ...source, id: makeId("s"), body: source.body.slice() };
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
  if ("layout" in patch && LAYOUTS.includes(patch.layout)) next.layout = patch.layout;
  const slides = deck.slides.slice();
  slides[index] = next;
  return { ...deck, slides };
}

export function setTheme(deck, themeId) {
  if (!THEMES.some((theme) => theme.id === themeId)) return deck;
  return { ...deck, themeId };
}

export function renameDeck(deck, name) {
  const clean = cleanText(name, MAX_NAME).trim();
  return clean ? { ...deck, name: clean } : deck;
}

function fail(message) {
  return { ok: false, message };
}

export function sanitizeDeck(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("This is not a presentation.");
  if (input.version !== 1) return fail("This presentation version is not supported.");
  if (!Array.isArray(input.slides) || input.slides.length === 0) return fail("The presentation has no slides.");
  if (input.slides.length > MAX_SLIDES) return fail("The presentation has too many slides.");
  const seen = new Set();
  const slides = [];
  for (const raw of input.slides) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail("A slide is damaged.");
    let id = typeof raw.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : "";
    if (!id || seen.has(id)) id = makeId("s");
    seen.add(id);
    slides.push({
      id,
      layout: LAYOUTS.includes(raw.layout) ? raw.layout : "content",
      title: cleanText(raw.title, MAX_TITLE),
      body: cleanBody(raw.body),
      notes: cleanText(raw.notes, MAX_NOTES),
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
