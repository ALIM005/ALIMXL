import { cleanTextStyle, mergeTextStyle, setSlideTextStyle } from "./present-style.mjs";

export const MASTER_LEVELS = [
  { text: "Click to edit the outline text format", scale: 1, marker: "bullet" },
  { text: "Second Outline Level", scale: 0.9, marker: "dash" },
  { text: "Third Outline Level", scale: 0.8, marker: "bullet" },
  { text: "Fourth Outline Level", scale: 0.72, marker: "dash" },
  { text: "Fifth Outline Level", scale: 0.66, marker: "bullet" },
  { text: "Sixth Outline Level", scale: 0.62, marker: "bullet" },
  { text: "Seventh Outline Level", scale: 0.58, marker: "bullet" },
];

const MAX_DATE = 40;
const MAX_TEXT = 80;

function cut(value, max) {
  return typeof value === "string" ? value.replace(/[\r\n]+/g, " ").slice(0, max) : "";
}

export function normalizeFooter(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const date = cut(raw.date, MAX_DATE).trim();
  const text = cut(raw.text, MAX_TEXT).trim();
  const number = raw.number === true;
  if (!date && !text && !number) return null;
  const out = {};
  if (date) out.date = date;
  if (text) out.text = text;
  if (number) out.number = true;
  return out;
}

export function footerLabels(footer, index) {
  const f = footer || {};
  return { date: f.date || "", text: f.text || "", number: f.number && Number.isInteger(index) ? String(index + 1) : "" };
}

function sameKeys(a, b) {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
}

export function setMasterStyle(deck, patch) {
  const current = cleanTextStyle(deck.masterStyle);
  const next = mergeTextStyle(current, patch);
  let out = deck;
  for (let i = 0; i < deck.slides.length; i++) out = setSlideTextStyle(out, i, patch);
  if (sameKeys(current, next)) return out;
  const result = { ...out };
  if (Object.keys(next).length) result.masterStyle = next;
  else delete result.masterStyle;
  return result;
}

export function setFooter(deck, patch) {
  if (!patch || typeof patch !== "object") return deck;
  const merged = normalizeFooter({ ...(deck.footer || {}), ...patch });
  const before = deck.footer || {};
  if (merged && sameKeys(before, merged)) return deck;
  if (!merged && !deck.footer) return deck;
  const result = { ...deck };
  if (merged) result.footer = merged;
  else delete result.footer;
  return result;
}

export function withMasterStyle(slide, deck) {
  const style = cleanTextStyle(deck && deck.masterStyle);
  return Object.keys(style).length ? { ...slide, textStyle: style } : slide;
}

export function deckMasterFields(input) {
  const out = {};
  const style = cleanTextStyle(input && input.masterStyle);
  if (Object.keys(style).length) out.masterStyle = style;
  const footer = normalizeFooter(input && input.footer);
  if (footer) out.footer = footer;
  return out;
}
