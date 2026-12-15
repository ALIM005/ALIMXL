import test from "node:test";
import assert from "node:assert/strict";
import {
  SHAPE_KINDS,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
  THEMES,
  addElement,
  createDeck,
  createShapeElement,
  duplicateSlide,
  sanitizeDeck,
  updateElement,
} from "../lib/present-model.mjs";
import { PPTX_WIDTH, planSlide } from "../lib/present-export-plan.mjs";

test("present shapes: every shape starts inside the slide", () => {
  assert.deepEqual(SHAPE_KINDS.slice(0, 3), ["rect", "ellipse", "arrow"]);
  for (const kind of SHAPE_KINDS) {
    const el = createShapeElement(kind);
    assert.equal(el.type, "shape");
    assert.equal(el.kind, kind);
    assert.equal(el.fill, "#1A73E8");
    assert.ok(el.x >= 0 && el.y >= 0 && el.x + el.w <= SLIDE_WIDTH && el.y + el.h <= SLIDE_HEIGHT);
  }
  assert.throws(() => createShapeElement("banana"));
  assert.equal(createShapeElement("rect", "#ff0000").fill, "#FF0000");
  assert.equal(createShapeElement("rect", "red").fill, "#1A73E8");
});

test("present shapes: add, move, recolour and copy", () => {
  const base = createDeck();
  const el = createShapeElement("ellipse");
  const added = addElement(base, 0, el);
  assert.equal(base.slides[0].elements.length, 0);
  assert.equal(added.slides[0].elements.length, 1);
  assert.equal("alt" in added.slides[0].elements[0], false);

  const moved = updateElement(added, 0, el.id, { x: 10, y: 20 });
  assert.equal(moved.slides[0].elements[0].x, 10);
  const red = updateElement(moved, 0, el.id, { fill: "#ff0000" });
  assert.equal(red.slides[0].elements[0].fill, "#FF0000");
  assert.equal(updateElement(red, 0, el.id, { fill: "red" }), red);
  assert.equal(updateElement(red, 0, el.id, { fill: "#FF0000" }), red);
  assert.equal(updateElement(red, 0, el.id, { alt: "ignored" }), red);

  const copy = duplicateSlide(red, 0);
  assert.equal(copy.slides[1].elements[0].kind, "ellipse");
  assert.notEqual(copy.slides[1].elements[0].id, el.id);
});

test("present shapes: saved decks drop unknown shapes and repair the rest", () => {
  const result = sanitizeDeck({
    version: 1,
    slides: [
      {
        id: "a",
        elements: [
          { id: "one", type: "shape", kind: "banana", x: 0, y: 0, w: 100, h: 100, fill: "#000000" },
          { id: "two", type: "shape", kind: "rect", x: -5, y: 0, w: 99999, h: 50, fill: "javascript:1" },
        ],
      },
    ],
  });
  assert.equal(result.ok, true);
  const kept = result.deck.slides[0].elements;
  assert.equal(kept.length, 1);
  assert.equal(kept[0].fill, "#1A73E8");
  assert.equal(kept[0].w, SLIDE_WIDTH);
  assert.equal(kept[0].x, 0);
});

test("present shapes: PowerPoint plan scales shapes to the slide", () => {
  const el = { id: "e1", type: "shape", kind: "arrow", x: 0, y: 0, w: SLIDE_WIDTH, h: SLIDE_HEIGHT, fill: "#1A73E8" };
  const plan = planSlide({ id: "s", layout: "content", title: "T", body: [], notes: "", elements: [el] }, THEMES[0]);
  const shapes = plan.elements.filter((e) => e.kind === "shape");
  assert.equal(shapes.length, 1);
  assert.equal(shapes[0].shape, "arrow");
  assert.equal(shapes[0].fill, "1A73E8");
  assert.equal(shapes[0].w, PPTX_WIDTH);
});
