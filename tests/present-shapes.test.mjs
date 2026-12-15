import test from "node:test";
import assert from "node:assert/strict";
import PptxGenJS from "pptxgenjs";
import { SHAPES, findShape, getShape } from "../lib/present-shapes.mjs";
import { SHAPE_KINDS, SLIDE_WIDTH, SLIDE_HEIGHT, createShapeElement, createDeck, addElement, sanitizeDeck } from "../lib/present-model.mjs";
import { elementLabel } from "../lib/present-navigator.mjs";

test("every shape has a unique id, label and a closed outline or a line", () => {
  assert.equal(new Set(SHAPES.map((s) => s.id)).size, SHAPES.length);
  assert.equal(new Set(SHAPES.map((s) => s.label)).size, SHAPES.length);
  for (const s of SHAPES) {
    assert.ok(s.label.length > 0);
    assert.ok(s.path.startsWith("M"));
    if (!s.line) assert.ok(s.path.trimEnd().endsWith("Z"), s.id);
    assert.ok(s.size[0] > 0 && s.size[1] > 0);
  }
});

test("outline coordinates stay inside the drawing area", () => {
  for (const s of SHAPES) {
    const numbers = (s.path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    assert.ok(numbers.length > 0, s.id);
    assert.ok(numbers.every((n) => n >= -5 && n <= 115), s.id);
  }
});

test("SHAPE_KINDS follows the shape list and keeps the original three first", () => {
  assert.deepEqual(SHAPE_KINDS, SHAPES.map((s) => s.id));
  assert.deepEqual(SHAPE_KINDS.slice(0, 3), ["rect", "ellipse", "arrow"]);
});

test("every PowerPoint shape name exists in pptxgenjs", () => {
  const pres = new PptxGenJS();
  for (const s of SHAPES) assert.ok(pres.ShapeType[s.pptx], `${s.id} -> ${s.pptx}`);
});

test("createShapeElement builds every kind inside the slide with the default size", () => {
  for (const s of SHAPES) {
    const el = createShapeElement(s.id);
    assert.equal(el.kind, s.id);
    assert.equal(el.w, Math.round(s.size[0] * 10) / 10);
    assert.equal(el.h, Math.round(s.size[1] * 10) / 10);
    assert.ok(el.x >= 0 && el.x + el.w <= SLIDE_WIDTH, s.id);
    assert.ok(el.y >= 0 && el.y + el.h <= SLIDE_HEIGHT, s.id);
  }
  assert.throws(() => createShapeElement("nope"));
});

test("sanitizeDeck keeps every shape kind and drops unknown ones", () => {
  let deck = createDeck();
  for (const s of SHAPES.slice(0, 10)) deck = addElement(deck, 0, createShapeElement(s.id));
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck)));
  assert.equal(back.ok, true);
  assert.deepEqual(back.deck.slides[0].elements.map((e) => e.kind), SHAPES.slice(0, 10).map((s) => s.id));
  const bad = JSON.parse(JSON.stringify(deck));
  bad.slides[0].elements[0].kind = "banana";
  assert.equal(sanitizeDeck(bad).deck.slides[0].elements.length, 9);
});

test("lookup falls back safely and the navigator uses the shape labels", () => {
  assert.equal(findShape("constructor"), undefined);
  assert.equal(getShape("constructor").id, "rect");
  for (const s of SHAPES) assert.equal(elementLabel({ type: "shape", kind: s.id }), s.label);
});
