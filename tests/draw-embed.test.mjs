import test from "node:test";
import assert from "node:assert/strict";
import { createDocument, createObject } from "../lib/draw-model.mjs";
import { addObject, updateObject } from "../lib/draw-ops.mjs";
import { documentToSvg } from "../lib/draw-svg.mjs";
import { contentBox, cropSvg, embedAltText, rasterSize } from "../lib/draw-embed.mjs";

const add = (d, type, props, id) => addObject(d, { ...createObject(type, props), id });

test("picture size is at most 2x the drawing and never above the limit", () => {
  assert.deepEqual(rasterSize(100, 50), { width: 200, height: 100 });
  assert.deepEqual(rasterSize(1123, 794, 1600), { width: 1600, height: 1131 });
  assert.deepEqual(rasterSize(4000, 2000, 1600), { width: 1600, height: 800 });
  assert.deepEqual(rasterSize(0, 0), { width: 2, height: 2 });
});

test("an empty drawing is inserted as the whole page", () => {
  assert.deepEqual(contentBox(createDocument()), { x: 0, y: 0, w: 1123, h: 794 });
});

test("the picture is cropped to the objects plus padding and stroke", () => {
  let d = createDocument();
  d = add(d, "rect", { x: 100, y: 200, w: 50, h: 40, style: { strokeWidth: 4 } }, "a");
  d = add(d, "rect", { x: 300, y: 250, w: 20, h: 20, style: { strokeWidth: 0 } }, "b");
  assert.deepEqual(contentBox(d, 10), { x: 88, y: 188, w: 242, h: 92 });
});

test("hidden objects and hidden layers do not widen the crop", () => {
  let d = createDocument();
  d = add(d, "rect", { x: 100, y: 100, w: 10, h: 10, style: { strokeWidth: 0 } }, "a");
  d = add(d, "rect", { x: 900, y: 600, w: 10, h: 10, style: { strokeWidth: 0 } }, "b");
  d = updateObject(d, "b", { hidden: true });
  const box = contentBox(d, 0);
  assert.deepEqual(box, { x: 100, y: 100, w: 10, h: 10 });
  const off = { ...d, layers: [{ ...d.layers[0], visible: false }] };
  assert.deepEqual(contentBox(off), { x: 0, y: 0, w: 1123, h: 794 });
});

test("the crop never leaves the page", () => {
  let d = createDocument();
  d = add(d, "rect", { x: -50, y: -50, w: 100, h: 100, style: { strokeWidth: 0 } }, "a");
  const box = contentBox(d, 20);
  assert.equal(box.x, 0);
  assert.equal(box.y, 0);
  d = add(d, "rect", { x: 1100, y: 780, w: 100, h: 100, style: { strokeWidth: 0 } }, "b");
  const far = contentBox(d, 20);
  assert.equal(far.x + far.w, 1123);
  assert.equal(far.y + far.h, 794);
});

test("cropSvg re-frames the picture and keeps the drawing", () => {
  let d = createDocument();
  d = add(d, "rect", { x: 100, y: 100, w: 50, h: 50 }, "a");
  const svg = documentToSvg(d);
  const out = cropSvg(svg, { x: 90, y: 90, w: 70, h: 70 }, { width: 140, height: 140 });
  assert.ok(out.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="90 90 70 70">'));
  assert.ok(out.includes("<rect "));
  assert.equal((out.match(/<svg /g) || []).length, 1);
});

test("alt text falls back to Drawing", () => {
  assert.equal(embedAltText({ name: "  Plan  " }), "Plan");
  assert.equal(embedAltText({ name: "   " }), "Drawing");
});
