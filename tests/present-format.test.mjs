import test from "node:test";
import assert from "node:assert/strict";
import { THEMES, SLIDE_FORMATS, getSlideSize, setSlideFormat, createDeck, addElement, createShapeElement, updateElement, sanitizeDeck } from "../lib/present-model.mjs";
import { planSlide } from "../lib/present-export-plan.mjs";

const forest = THEMES.find((t) => t.id === "forest-gold");

function withShape(deck) {
  const next = addElement(deck, 0, createShapeElement("rect"));
  const els = next.slides[0].elements;
  return { deck: next, id: els[els.length - 1].id };
}

test("getSlideSize gives the base size for 16:9 and exact sizes for the other formats", () => {
  const wide = getSlideSize(createDeck());
  assert.deepEqual([wide.w, wide.h, wide.inchW, wide.inchH, wide.format, wide.orientation], [1280, 720, 10, 5.625, "wide", "landscape"]);
  const std = getSlideSize({ format: "standard" });
  assert.deepEqual([std.h, std.inchH], [960, 7.5]);
  const sq = getSlideSize({ format: "square" });
  assert.deepEqual([sq.h, sq.inchH], [1280, 10]);
  const portrait = getSlideSize({ orientation: "portrait" });
  assert.deepEqual([portrait.h, portrait.inchH, portrait.orientation], [2276, 17.7778, "portrait"]);
  assert.equal(getSlideSize(null).h, 720);
  assert.equal(getSlideSize({ format: "zzz", orientation: "sideways" }).format, "wide");
  assert.equal(SLIDE_FORMATS[0].id, "wide");
});

test("setSlideFormat moves elements with the height and goes back and forth", () => {
  const { deck, id } = withShape(createDeck());
  const placed = updateElement(deck, 0, id, { y: 100 });
  const std = setSlideFormat(placed, { format: "standard" });
  assert.equal(std.format, "standard");
  assert.equal("orientation" in std, false);
  assert.equal(std.slides[0].elements[0].y, 133.3);
  const back = setSlideFormat(std, { format: "wide" });
  assert.equal("format" in back, false);
  assert.equal(back.slides[0].elements[0].y, 100);
  assert.equal(setSlideFormat(placed, { format: "wide" }), placed);
  assert.equal(setSlideFormat(placed, { format: "nope", orientation: "sideways" }), placed);
  const sq = setSlideFormat(placed, { format: "square" });
  const turned = setSlideFormat(sq, { orientation: "portrait" });
  assert.equal(turned.orientation, "portrait");
  assert.equal(turned.slides, sq.slides);
});

test("setSlideFormat shrinks elements that are taller than the new slide", () => {
  let deck = setSlideFormat(createDeck(), { orientation: "portrait" });
  const added = withShape(deck);
  deck = updateElement(added.deck, 0, added.id, { w: 400, h: 1500, y: 100 });
  const landscape = setSlideFormat(deck, { orientation: "landscape" });
  const el = landscape.slides[0].elements[0];
  assert.deepEqual([el.w, el.h, el.y], [192, 720, 0]);
});

test("updateElement keeps elements inside the real slide height", () => {
  const std = withShape(setSlideFormat(createDeck(), { format: "standard" }));
  const movedStd = updateElement(std.deck, 0, std.id, { y: 5000 }).slides[0].elements[0];
  assert.equal(movedStd.y, 960 - movedStd.h);
  const wide = withShape(createDeck());
  const movedWide = updateElement(wide.deck, 0, wide.id, { y: 5000 }).slides[0].elements[0];
  assert.equal(movedWide.y, 720 - movedWide.h);
});

test("addElement centres new elements on taller slides", () => {
  const std = setSlideFormat(createDeck(), { format: "standard" });
  const el = createShapeElement("rect");
  const added = addElement(std, 0, el).slides[0].elements[0];
  assert.ok(Math.abs(added.y - (960 - el.h) / 2) < 0.06);
  const plain = addElement(createDeck(), 0, el).slides[0].elements[0];
  assert.equal(plain.y, el.y);
});

test("sanitizeDeck keeps a non default format and drops default or invalid ones", () => {
  const tall = setSlideFormat(createDeck(), { format: "standard", orientation: "portrait" });
  const added = withShape(tall);
  const moved = updateElement(added.deck, 0, added.id, { y: 1000 });
  const back = sanitizeDeck(JSON.parse(JSON.stringify(moved))).deck;
  assert.equal(back.format, "standard");
  assert.equal(back.orientation, "portrait");
  assert.equal(back.slides[0].elements[0].y, 1000);
  const raw = JSON.parse(JSON.stringify(createDeck()));
  raw.format = "wide";
  raw.orientation = "landscape";
  const clean = sanitizeDeck(raw).deck;
  assert.equal("format" in clean, false);
  assert.equal("orientation" in clean, false);
  raw.format = "x";
  raw.orientation = 5;
  assert.equal("format" in sanitizeDeck(raw).deck, false);
});

test("the PowerPoint plan uses the page height for text regions", () => {
  const slide = { id: "s", layout: "content", title: "Hello", body: ["a"], notes: "", elements: [] };
  const base = planSlide(slide, forest).elements.find((e) => e.kind === "text");
  const size = getSlideSize({ format: "standard" });
  const tall = planSlide(slide, forest, size).elements.find((e) => e.kind === "text");
  assert.ok(Math.abs(tall.h - (base.h * 4) / 3) < 0.02);
  const shape = { ...createShapeElement("rect"), x: 0, y: 800, w: 128, h: 96 };
  const withShapePlan = planSlide({ ...slide, elements: [shape] }, forest, size);
  const planned = withShapePlan.elements.find((e) => e.kind === "shape");
  assert.deepEqual([planned.y, planned.w, planned.h], [6.25, 1, 0.75]);
});
