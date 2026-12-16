import { MASTERS, getTheme } from "./present-model.mjs";
import { cleanTextStyle } from "./present-style.mjs";

const BACKDROP_KEYS = ["background", "backgroundGradient", "backgroundImage", "masterBackground", "masterObjects"];

function isBlank(slide) {
  const empty = (lines) => (lines || []).every((line) => !String(line).trim());
  return (
    slide.layout === "content" &&
    !String(slide.title || "").trim() &&
    empty(slide.body) &&
    (slide.more || []).every(empty) &&
    !(slide.elements || []).length &&
    !slide.frames
  );
}

export function applyMasterDesign(deck, themeId) {
  if (!MASTERS.some((m) => m.id === themeId)) return deck;
  const theme = getTheme(themeId);
  const baked = cleanTextStyle(deck.masterStyle);
  let changed = deck.themeId !== themeId || Boolean(deck.masterStyle);
  const slides = deck.slides.map((slide) => {
    const next = { ...slide };
    for (const key of BACKDROP_KEYS) {
      if (key in next) {
        delete next[key];
        changed = true;
      }
    }
    if (next.textStyle) {
      const style = { ...next.textStyle };
      for (const [key, value] of Object.entries(baked)) {
        if (style[key] === value) {
          delete style[key];
          changed = true;
        }
      }
      if (Object.keys(style).length) next.textStyle = style;
      else delete next.textStyle;
    }
    return next;
  });
  if (slides.length === 1 && theme.art && isBlank(slides[0]) && !slides[0].textStyle) {
    slides[0].layout = "title";
    changed = true;
  }
  if (!changed) return deck;
  const out = { ...deck, themeId, slides };
  delete out.masterStyle;
  return out;
}
