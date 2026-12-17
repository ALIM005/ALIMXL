import test from "node:test";
import assert from "node:assert/strict";
import { createDocument, createObject } from "../lib/draw-model.mjs";
import {
  addObject, updateObject, removeObjects, moveObjects, resizeObject, reorderObject, duplicateObjects, alignObjects,
  hitTest, getBounds, selectionBounds, createHistory, commit, undo, redo, canUndo, canRedo,
} from "../lib/draw-ops.mjs";

const rect = (id, x, y, w = 100, h = 50, extra = {}) => ({ ...createObject("rect", { x, y, w, h, ...extra }), id });

function doc3() {
  let d = createDocument();
  d = addObject(d, rect("a", 0, 0));
  d = addObject(d, rect("b", 200, 0));
  d = addObject(d, rect("c", 400, 0));
  return d;
}

test("operations never change the input document", () => {
  const d = doc3();
  const frozen = JSON.stringify(d);
  moveObjects(d, ["a"], 10, 10);
  removeObjects(d, ["a"]);
  reorderObject(d, "a", "front");
  alignObjects(d, ["a"], "right");
  assert.equal(JSON.stringify(d), frozen);
});

test("addObject rejects duplicates and bad objects", () => {
  const d = doc3();
  assert.equal(addObject(d, rect("a", 5, 5)), d);
  assert.equal(addObject(d, { type: "nope" }), d);
  assert.equal(d.objects.length, 3);
});

test("updateObject merges style and cannot change id or type", () => {
  const d = updateObject(doc3(), "a", { id: "zzz", type: "ellipse", style: { fill: "#FF0000" }, x: 15 });
  const o = d.objects.find((x) => x.id === "a");
  assert.equal(o.type, "rect");
  assert.equal(o.x, 15);
  assert.equal(o.style.fill, "#FF0000");
  assert.equal(o.style.stroke, "#1B1450");
  assert.equal(updateObject(d, "missing", { x: 1 }), d);
});

test("move works on shapes and on point objects, skips locked ones", () => {
  let d = doc3();
  d = addObject(d, { ...createObject("line", { points: [[0, 0], [10, 10]] }), id: "l" });
  d = updateObject(d, "c", { locked: true });
  const m = moveObjects(d, ["a", "l", "c"], 5, 7);
  assert.equal(m.objects.find((o) => o.id === "a").x, 5);
  assert.deepEqual(m.objects.find((o) => o.id === "l").points, [[5, 7], [15, 17]]);
  assert.equal(m.objects.find((o) => o.id === "c").x, 400);
  assert.equal(moveObjects(d, ["a"], 0, 0), d);
});

test("remove skips locked objects", () => {
  let d = updateObject(doc3(), "b", { locked: true });
  d = removeObjects(d, ["a", "b"]);
  assert.deepEqual(d.objects.map((o) => o.id), ["b", "c"]);
});

test("resize scales shapes and point objects", () => {
  let d = resizeObject(doc3(), "a", { x: 10, y: 20, w: 300, h: 80 });
  assert.deepEqual(getBounds(d.objects[0]), { x: 10, y: 20, w: 300, h: 80 });
  d = addObject(d, { ...createObject("line", { points: [[0, 0], [10, 20]] }), id: "l" });
  d = resizeObject(d, "l", { x: 0, y: 0, w: 100, h: 200 });
  assert.deepEqual(d.objects.find((o) => o.id === "l").points, [[0, 0], [100, 200]]);
  assert.equal(resizeObject(d, "a", { x: NaN, y: 0, w: 1, h: 1 }), d);
});

test("reorder moves one step or to the ends", () => {
  const d = doc3();
  assert.deepEqual(reorderObject(d, "a", "front").objects.map((o) => o.id), ["b", "c", "a"]);
  assert.deepEqual(reorderObject(d, "c", "back").objects.map((o) => o.id), ["c", "a", "b"]);
  assert.deepEqual(reorderObject(d, "a", "forward").objects.map((o) => o.id), ["b", "a", "c"]);
  assert.equal(reorderObject(d, "a", "back"), d);
  assert.equal(reorderObject(d, "a", "sideways"), d);
});

test("duplicate offsets copies, gives new ids and unlocks them", () => {
  let d = updateObject(doc3(), "a", { locked: true });
  const out = duplicateObjects(d, ["a", "b"], 10);
  assert.equal(out.doc.objects.length, 5);
  assert.equal(out.ids.length, 2);
  const copy = out.doc.objects.find((o) => o.id === out.ids[0]);
  assert.equal(copy.x, 10);
  assert.equal(copy.locked, false);
  assert.equal(duplicateObjects(d, ["nope"]).doc, d);
});

test("align to page and to selection", () => {
  const d = doc3();
  const left = alignObjects(d, ["b"], "left");
  assert.equal(left.objects.find((o) => o.id === "b").x, 0);
  const centre = alignObjects(d, ["a"], "center");
  assert.equal(centre.objects[0].x, (1123 - 100) / 2);
  const sel = alignObjects(d, ["a", "c"], "right", "selection");
  assert.equal(sel.objects.find((o) => o.id === "a").x, 400);
  const mid = alignObjects(d, ["a"], "middle");
  assert.equal(mid.objects[0].y, (794 - 50) / 2);
  assert.equal(alignObjects(d, ["a"], "left"), d);
  assert.equal(alignObjects(d, ["a"], "diagonal"), d);
});

test("selection bounds covers every selected object", () => {
  assert.deepEqual(selectionBounds(doc3(), ["a", "c"]), { x: 0, y: 0, w: 500, h: 50 });
  assert.equal(selectionBounds(doc3(), ["none"]), null);
});

test("hitTest picks the topmost object and respects hidden and locked layers", () => {
  let d = createDocument();
  d = addObject(d, rect("low", 0, 0, 100, 100));
  d = addObject(d, rect("high", 50, 50, 100, 100));
  assert.equal(hitTest(d, 60, 60).id, "high");
  assert.equal(hitTest(d, 10, 10).id, "low");
  assert.equal(hitTest(d, 500, 500), null);
  d = updateObject(d, "high", { hidden: true });
  assert.equal(hitTest(d, 60, 60).id, "low");
  const lockedLayer = { ...d, layers: [{ ...d.layers[0], locked: true }] };
  assert.equal(hitTest(lockedLayer, 10, 10), null);
});

test("hitTest handles ellipses, lines and rotation", () => {
  let d = createDocument();
  d = addObject(d, { ...createObject("ellipse", { x: 0, y: 0, w: 100, h: 100 }), id: "e" });
  assert.equal(hitTest(d, 50, 50, 0).id, "e");
  assert.equal(hitTest(d, 2, 2, 0), null);
  d = addObject(d, { ...createObject("line", { points: [[200, 200], [300, 200]] }), id: "l" });
  assert.equal(hitTest(d, 250, 202).id, "l");
  assert.equal(hitTest(d, 250, 240), null);
  let r = addObject(createDocument(), { ...createObject("rect", { x: 0, y: 0, w: 200, h: 20, rotation: 90 }), id: "r" });
  assert.equal(hitTest(r, 100, 90, 0).id, "r");
  assert.equal(hitTest(r, 10, 10, 0), null);
});

test("history: undo, redo, branching and the size limit", () => {
  const d0 = createDocument();
  const d1 = addObject(d0, rect("a", 0, 0));
  const d2 = addObject(d1, rect("b", 10, 10));
  let h = createHistory(d0, 2);
  assert.equal(canUndo(h), false);
  h = commit(h, d1);
  assert.equal(commit(h, d1), h);
  h = commit(h, d2);
  assert.equal(h.past.length, 2);
  h = undo(h);
  assert.equal(h.present, d1);
  assert.equal(canRedo(h), true);
  h = redo(h);
  assert.equal(h.present, d2);
  assert.equal(redo(h), h);
  h = undo(h);
  h = commit(h, addObject(d1, rect("z", 1, 1)));
  assert.equal(canRedo(h), false);
  let small = createHistory(d0, 2);
  for (let i = 0; i < 5; i += 1) small = commit(small, addObject(small.present, rect("n" + i, i, i)));
  assert.equal(small.past.length, 2);
});
