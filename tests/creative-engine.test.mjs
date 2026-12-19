import test from "node:test";
import assert from "node:assert/strict";
import { createDocument, createObject, normalizeDocument } from "../lib/creative/creative-model.mjs";
import { addObject, moveObjects, createHistory, commit, undo, redo, hitTest, addLayer, setLayer } from "../lib/creative/creative-ops.mjs";
import { pathToD, penPoint, insertNodeAt, toggleSmooth } from "../lib/creative/creative-path.mjs";
import { candidatesFor, snapBox, alignDeltas, distributeDeltas } from "../lib/creative/creative-snap.mjs";
import { zoomAt, toWorld, createView } from "../lib/creative/creative-view.mjs";
import { artboardFromTemplate, PRINT_TEMPLATES } from "../lib/creative/creative-templates.mjs";
import { artboardToSvg } from "../lib/creative/creative-svg.mjs";

test("ops are immutable and undoable", () => {
  const d0 = createDocument(); let h = createHistory(d0);
  const r = createObject("rect", { x: 10, y: 10, w: 20, h: 20 });
  h = commit(h, addObject(h.present, r));
  assert.equal(d0.layers[0].objects.length, 0);
  assert.equal(h.present.layers[0].objects.length, 1);
  h = undo(h); assert.equal(h.present.layers[0].objects.length, 0);
  h = redo(h); assert.equal(h.present.layers[0].objects.length, 1);
});
test("locked layer rejects edits", () => {
  let d = createDocument(); const id = d.layers[0].id;
  d = addObject(d, createObject("rect", { x: 0, y: 0 })); d = setLayer(d, id, { locked: true });
  const oid = d.layers[0].objects[0].id;
  assert.equal(moveObjects(d, [oid], 5, 5).layers[0].objects[0].x, 0);
  assert.equal(hitTest(d, 1, 1), null);
});
test("hit test picks top layer", () => {
  let d = createDocument(); d = addObject(d, createObject("rect", { x: 0, y: 0, w: 10, h: 10, id: "a" }));
  d = addLayer(d); d = addObject(d, createObject("rect", { x: 0, y: 0, w: 10, h: 10, id: "b" }));
  assert.equal(hitTest(d, 5, 5), "b");
});
test("path data: lines, curves, close, insert node", () => {
  const nodes = [penPoint(0, 0), penPoint(10, 0), penPoint(10, 10)];
  assert.equal(pathToD(nodes, true), "M0 0 L10 0 L10 10 L0 0 Z");
  const smooth = [penPoint(0, 0, 3, 0), penPoint(10, 10)];
  assert.match(pathToD(smooth), /^M0 0 C3 0 10 10 10 10$/);
  assert.equal(insertNodeAt(nodes, 0).length, 4);
  assert.ok("hix" in toggleSmooth(nodes, 1)[1]);
});
test("snap to artboard centre and objects, align, distribute", () => {
  let d = createDocument({ artboard: { w: 100, h: 100 } });
  const ab = d.artboards[0];
  const c = candidatesFor(d, ab);
  const s = snapBox({ x: 44, y: 10, w: 10, h: 10 }, c, 1.5);
  assert.equal(s.dx, 1); assert.equal(s.guides[0].axis, "x");
  const al = alignDeltas([{ id: "a", x: 5, y: 0, w: 10, h: 10 }], "hcenter", ab);
  assert.equal(al[0].dx, 40);
  const dist = distributeDeltas([{ id: "a", x: 0, y: 0, w: 10, h: 10 }, { id: "b", x: 12, y: 0, w: 10, h: 10 }, { id: "c", x: 90, y: 0, w: 10, h: 10 }], "x");
  assert.equal(dist.find((q) => q.id === "b").dx, 33);
});
test("zoom keeps the point under the cursor fixed", () => {
  const v = createView(); const before = toWorld(v, 200, 150); const z = zoomAt(v, 200, 150, 2);
  const after = toWorld(z, 200, 150);
  assert.ok(Math.abs(before.x - after.x) < 1e-9 && Math.abs(before.y - after.y) < 1e-9);
});
test("templates and SVG export (bleed + crop marks, escaping)", () => {
  assert.ok(PRINT_TEMPLATES.length >= 8);
  const ab = artboardFromTemplate("visiting-card");
  assert.deepEqual([ab.w, ab.h, ab.bleed], [90, 55, 3]);
  let d = createDocument({ artboard: ab });
  d = addObject(d, createObject("text", { x: 5, y: 5, w: 50, h: 10, text: "ডিজিটাল <প্রিন্টিং> & ডিজাইন" }));
  const svg = artboardToSvg(d, d.artboards[0], { bleed: true, cropMarks: true });
  assert.match(svg, /width="112mm"/); assert.match(svg, /&lt;প্রিন্টিং&gt; &amp;/);
});
test("normalize drops bad objects without throwing", () => {
  const d = normalizeDocument({ layers: [{ objects: [{ type: "rect" }, { type: "bogus" }] }] });
  assert.equal(d.layers[0].objects.length, 1); assert.equal(d.dropped, 1);
  assert.equal(normalizeDocument(null).layers.length, 1);
});
