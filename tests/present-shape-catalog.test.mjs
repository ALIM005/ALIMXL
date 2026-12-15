import test from "node:test";
import assert from "node:assert/strict";
import { SHAPES, SHAPE_CATEGORIES, getShape } from "../lib/present-shapes.mjs";
import { SHAPE_KINDS, createDeck, createShapeElement, addElement, sanitizeDeck } from "../lib/present-model.mjs";

const LEGACY = {
  rect: "rect", ellipse: "ellipse", arrow: "rightArrow", line: "line", triangle: "triangle", rtriangle: "rtTriangle", diamond: "diamond",
  pentagon: "pentagon", hexagon: "hexagon", star: "star5", heart: "heart", plus: "plus", chevron: "chevron", callout: "wedgeRectCallout",
};
const WIDE = new Set(["callout", "roundcallout", "ellipsecallout"]);

test("every old shape keeps its id and PowerPoint type, and rect stays the fallback", () => {
  for (const [id, pptx] of Object.entries(LEGACY)) assert.equal(SHAPES.find((s) => s.id === id)?.pptx, pptx, id);
  assert.equal(SHAPES[0].id, "rect");
  assert.equal(getShape("unknown-kind").id, "rect");
});

test("ids are unique, categories exist and every category has shapes", () => {
  const ids = SHAPES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  const cats = new Set(SHAPE_CATEGORIES.map((c) => c.id));
  for (const s of SHAPES) {
    assert.ok(cats.has(s.cat), s.id + " has an unknown category");
    assert.ok(s.label && s.pptx && s.path, s.id + " is incomplete");
    assert.ok(s.size.length === 2 && s.size.every((n) => n > 0), s.id + " size");
  }
  for (const c of cats) assert.ok(SHAPES.some((s) => s.cat === c), c + " is empty");
  assert.ok(SHAPES.length >= 60);
});

test("shape paths use valid commands and stay inside the drawing box", () => {
  for (const s of SHAPES) {
    assert.match(s.path, /^M[-0-9.,\sMLHVCQAZ]+$/, s.id);
    const nums = s.path.match(/-?\d+(?:\.\d+)?/g).map(Number);
    const limit = WIDE.has(s.id) ? 115 : 101;
    for (const n of nums) assert.ok(n >= -1 && n <= limit, s.id + " has the coordinate " + n);
    if (!s.line) assert.ok(s.path.trim().endsWith("Z"), s.id + " is not closed");
  }
});

test("every PowerPoint shape name exists in pptxgenjs", async () => {
  const mod = await import("pptxgenjs");
  const Ctor = mod.default?.default ?? mod.default ?? mod;
  const pres = new Ctor();
  for (const s of SHAPES) assert.ok(pres.ShapeType[s.pptx] !== undefined, s.id + " uses the unknown type " + s.pptx);
});

test("line shapes declare heads and dashes only where they apply", () => {
  const lines = SHAPES.filter((s) => s.line);
  assert.ok(lines.length >= 5);
  for (const s of SHAPES.filter((x) => x.heads || x.dash)) assert.equal(s.line, true, s.id);
  assert.equal(SHAPES.find((s) => s.id === "linearrow2").heads, "both");
});

test("the model accepts every catalog id and keeps it through sanitising", () => {
  assert.deepEqual([...SHAPE_KINDS].sort(), SHAPES.map((s) => s.id).sort());
  const el = createShapeElement("fc_decision");
  assert.equal(el.kind, "fc_decision");
  const deck = addElement(createDeck(), 0, el);
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck))).deck;
  assert.equal(back.slides[0].elements[0].kind, "fc_decision");
});
