import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ELEMENTS,
  MAX_IMAGE_CHARS,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
  THEMES,
  addElement,
  addSlide,
  createDeck,
  createImageElement,
  deleteElement,
  duplicateSlide,
  isImageSource,
  sanitizeDeck,
  updateElement,
} from "../lib/present-model.mjs";
import { PPTX_HEIGHT, PPTX_WIDTH, planSlide } from "../lib/present-export-plan.mjs";

const PNG = "data:image/png;base64,iVBORw0KGgo=";
const picture = (extra = {}) => createImageElement({ src: PNG, width: 800, height: 600, alt: "Photo", ...extra });

test("present pictures: only safe image data is accepted", () => {
  assert.equal(isImageSource(PNG), true);
  assert.equal(isImageSource("data:image/jpeg;base64,/9j/4AAQ"), true);
  assert.equal(isImageSource("data:image/svg+xml;base64,PHN2Zz4="), false);
  assert.equal(isImageSource("https://example.com/a.png"), false);
  assert.equal(isImageSource("javascript:alert(1)"), false);
  assert.equal(isImageSource(42), false);
  assert.equal(isImageSource(PNG + "A".repeat(MAX_IMAGE_CHARS)), false);
  assert.throws(() => createImageElement({ src: "http://x/y.png", width: 1, height: 1 }));
});

test("present pictures: a new picture keeps its shape and sits in the middle", () => {
  const wide = picture({ width: 1600, height: 400 });
  assert.ok(Math.abs(wide.w / wide.h - 4) < 0.05);
  assert.ok(Math.abs(wide.x + wide.w / 2 - SLIDE_WIDTH / 2) < 0.2);
  assert.ok(Math.abs(wide.y + wide.h / 2 - SLIDE_HEIGHT / 2) < 0.2);
  const tall = picture({ width: 300, height: 1200 });
  assert.ok(tall.h <= SLIDE_HEIGHT * 0.7 + 0.1);
  assert.ok(Math.abs(tall.h / tall.w - 4) < 0.1);
  const odd = picture({ width: 0, height: 0 });
  assert.ok(odd.w > 0 && odd.h > 0);
  for (const el of [wide, tall, odd]) {
    assert.ok(el.x >= 0 && el.y >= 0 && el.x + el.w <= SLIDE_WIDTH && el.y + el.h <= SLIDE_HEIGHT);
  }
});

test("present pictures: add, move, resize and delete without touching the old deck", () => {
  const base = createDeck();
  const el = picture();
  const added = addElement(base, 0, el);
  assert.equal(base.slides[0].elements.length, 0);
  assert.equal(added.slides[0].elements.length, 1);
  assert.equal(addElement(base, 5, el), base);
  assert.equal(addElement(base, 0, { ...el, src: "http://bad" }), base);

  const moved = updateElement(added, 0, el.id, { x: 100.04, y: 50 });
  assert.equal(moved.slides[0].elements[0].x, 100);
  assert.equal(added.slides[0].elements[0].x, el.x);
  assert.equal(updateElement(moved, 0, el.id, { x: 100, y: 50 }), moved);
  assert.equal(updateElement(moved, 0, "missing", { x: 1 }), moved);

  const far = updateElement(moved, 0, el.id, { x: 99999, y: -50 });
  const placed = far.slides[0].elements[0];
  assert.equal(placed.x, SLIDE_WIDTH - placed.w);
  assert.equal(placed.y, 0);

  const small = updateElement(moved, 0, el.id, { w: 1, h: 1 });
  assert.equal(small.slides[0].elements[0].w, 24);
  const huge = updateElement(moved, 0, el.id, { w: 99999, h: 99999 });
  assert.equal(huge.slides[0].elements[0].w, SLIDE_WIDTH);
  assert.equal(huge.slides[0].elements[0].h, SLIDE_HEIGHT);

  const withAlt = updateElement(moved, 0, el.id, { alt: "A chart" });
  assert.equal(withAlt.slides[0].elements[0].alt, "A chart");

  const gone = deleteElement(moved, 0, el.id);
  assert.equal(gone.slides[0].elements.length, 0);
  assert.equal(deleteElement(gone, 0, el.id), gone);
});

test("present pictures: a slide holds a limited number of pictures", () => {
  let deck = createDeck();
  for (let i = 0; i < MAX_ELEMENTS + 3; i += 1) deck = addElement(deck, 0, picture());
  assert.equal(deck.slides[0].elements.length, MAX_ELEMENTS);
  const ids = new Set(deck.slides[0].elements.map((el) => el.id));
  assert.equal(ids.size, MAX_ELEMENTS);
});

test("present pictures: duplicating a slide copies pictures with new ids", () => {
  const el = picture();
  const deck = addElement(addSlide(createDeck()), 1, el);
  const copy = duplicateSlide(deck, 1);
  assert.equal(copy.slides[2].elements.length, 1);
  assert.notEqual(copy.slides[2].elements[0].id, el.id);
  assert.equal(copy.slides[2].elements[0].src, el.src);
});

test("present pictures: saved decks are cleaned when loaded", () => {
  const old = sanitizeDeck({ version: 1, slides: [{ id: "a", title: "Old deck" }] });
  assert.equal(old.ok, true);
  assert.deepEqual(old.deck.slides[0].elements, []);

  const el = picture();
  const messy = sanitizeDeck({
    version: 1,
    slides: [
      {
        id: "a",
        elements: [
          { ...el, id: "dup", x: -500, y: 99999, w: 5000 },
          { ...el, id: "dup" },
          { ...el, id: "bad", src: "data:image/svg+xml;base64,PHN2Zz4=" },
          { ...el, id: "text", type: "text" },
          null,
          7,
        ],
      },
      { id: "b", elements: "nope" },
    ],
  });
  assert.equal(messy.ok, true);
  const kept = messy.deck.slides[0].elements;
  assert.equal(kept.length, 2);
  assert.notEqual(kept[0].id, kept[1].id);
  assert.equal(kept[0].w, SLIDE_WIDTH);
  assert.equal(kept[0].x, 0);
  assert.equal(kept[0].y + kept[0].h, SLIDE_HEIGHT);
  assert.deepEqual(messy.deck.slides[1].elements, []);
});

test("present pictures: PowerPoint export places pictures inside the slide", () => {
  const el = picture();
  const slide = { id: "s", layout: "content", title: "T", body: [], notes: "", elements: [{ ...el, x: 0, y: 0, w: SLIDE_WIDTH, h: SLIDE_HEIGHT }, el] };
  const plan = planSlide(slide, THEMES[0]);
  const images = plan.elements.filter((e) => e.kind === "image");
  assert.equal(images.length, 2);
  assert.equal(images[0].w, PPTX_WIDTH);
  assert.equal(images[0].h, PPTX_HEIGHT);
  assert.equal(images[1].data, el.src);
  for (const img of images) {
    assert.ok(img.x >= 0 && img.y >= 0);
    assert.ok(img.x + img.w <= PPTX_WIDTH + 1e-9 && img.y + img.h <= PPTX_HEIGHT + 1e-9);
  }
  const noElements = planSlide({ id: "s", layout: "title", title: "T", body: [], notes: "" }, THEMES[0]);
  assert.equal(noElements.elements.filter((e) => e.kind === "image").length, 0);
});
