import { addElement, getSlideSize, makeId, updateElement } from "./present-model.mjs";

export const ARRANGE_ACTIONS = ["front", "forward", "backward", "back"];
export const ALIGN_ACTIONS = ["left", "center", "right", "top", "middle", "bottom"];

export function reorderElement(deck, index, id, action) {
  const slide = deck?.slides?.[index];
  if (!slide || !ARRANGE_ACTIONS.includes(action)) return deck;
  const list = slide.elements ?? [];
  const at = list.findIndex((el) => el.id === id);
  if (at < 0) return deck;
  const to = action === "front" ? list.length - 1 : action === "back" ? 0 : action === "forward" ? Math.min(list.length - 1, at + 1) : Math.max(0, at - 1);
  if (to === at) return deck;
  const elements = list.slice();
  const [moved] = elements.splice(at, 1);
  elements.splice(to, 0, moved);
  const slides = deck.slides.slice();
  slides[index] = { ...slide, elements };
  return { ...deck, slides };
}

export function alignElement(deck, index, id, how) {
  const slide = deck?.slides?.[index];
  if (!slide || !ALIGN_ACTIONS.includes(how)) return deck;
  const el = (slide.elements ?? []).find((e) => e.id === id);
  if (!el) return deck;
  const size = getSlideSize(deck);
  const slideW = 1280;
  if (how === "left") return updateElement(deck, index, id, { x: 0 });
  if (how === "center") return updateElement(deck, index, id, { x: (slideW - el.w) / 2 });
  if (how === "right") return updateElement(deck, index, id, { x: slideW - el.w });
  if (how === "top") return updateElement(deck, index, id, { y: 0 });
  if (how === "middle") return updateElement(deck, index, id, { y: (size.h - el.h) / 2 });
  return updateElement(deck, index, id, { y: size.h - el.h });
}

export function cloneElement(element, offset = 24) {
  if (!element || typeof element !== "object") return null;
  const copy = { ...element, id: makeId("e"), x: element.x + offset, y: element.y + offset };
  delete copy.name;
  return copy;
}

export function pasteElement(deck, index, element) {
  const copy = cloneElement(element);
  return copy ? addElement(deck, index, copy) : deck;
}
