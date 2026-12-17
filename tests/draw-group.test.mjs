import test from "node:test";
import assert from "node:assert/strict";
import {
  expandSelection, canGroup, canUngroup, groupObjects, ungroupObjects,
  rotateObjects, setRotation, snapAngle, selectionCentre,
} from "../lib/draw-group.mjs";
import { createDocument, createObject, normalizeObject } from "../lib/draw-model.mjs";

function docWith(...objs) {
  return { ...createDocument(), objects: objs };
}
const rect = (id, x, y, w = 100, h = 50, extra = {}) => ({ ...createObject("rect", { x, y, w, h, ...extra }), id });
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.02, `${a} vs ${b}`);

test("grouping needs two usable objects", () => {
  const d = docWith(rect("a", 0, 0), rect("b", 200, 0), { ...rect("c", 0, 100), locked: true });
  assert.equal(canGroup(d, ["a"]), false);
  assert.equal(canGroup(d, ["a", "c"]), false);
  assert.equal(canGroup(d, ["a", "b"]), true);
});

test("group tags members and selecting one selects all", () => {
  let d = docWith(rect("a", 0, 0), rect("b", 200, 0), rect("c", 0, 200));
  const r = groupObjects(d, ["a", "b"]);
  d = r.doc;
  assert.ok(r.groupId);
  assert.deepEqual(expandSelection(d, ["a"]).sort(), ["a", "b"]);
  assert.deepEqual(expandSelection(d, ["c"]), ["c"]);
  assert.equal(canGroup(d, ["a", "b"]), false);
  assert.equal(canUngroup(d, ["a"]), true);
});

test("ungroup removes the group id only for that group", () => {
  let d = docWith(rect("a", 0, 0), rect("b", 200, 0), rect("c", 0, 200), rect("d", 200, 200));
  d = groupObjects(d, ["a", "b"]).doc;
  d = groupObjects(d, ["c", "d"]).doc;
  d = ungroupObjects(d, ["a"]);
  assert.equal(d.objects.find((o) => o.id === "a").groupId, undefined);
  assert.equal(d.objects.find((o) => o.id === "b").groupId, undefined);
  assert.ok(d.objects.find((o) => o.id === "c").groupId);
});

test("rotating a group by 90 degrees moves members around the shared centre", () => {
  let d = docWith(rect("a", 0, 0, 100, 100), rect("b", 200, 0, 100, 100));
  d = groupObjects(d, ["a", "b"]).doc;
  const c = selectionCentre(d, ["a", "b"]);
  near(c.x, 150); near(c.y, 50);
  d = rotateObjects(d, ["a"], 90);
  const a = d.objects.find((o) => o.id === "a");
  const b = d.objects.find((o) => o.id === "b");
  near(a.x + 50, 150); near(a.y + 50, -50);
  near(b.x + 50, 150); near(b.y + 50, 150);
  assert.equal(a.rotation, 90);
});

test("rotating four full quarter turns returns to the start", () => {
  let d = docWith(rect("a", 10, 20, 80, 40), rect("b", 150, 60, 30, 30));
  const start = JSON.stringify(d.objects.map((o) => [o.x, o.y]));
  for (let i = 0; i < 4; i += 1) d = rotateObjects(d, ["a", "b"], 90);
  assert.equal(JSON.stringify(d.objects.map((o) => [o.x, o.y])), start);
  assert.equal(d.objects[0].rotation, 0);
});

test("lines rotate by moving their points", () => {
  const line = { ...createObject("line", { points: [[0, 0], [100, 0]] }), id: "l" };
  let d = rotateObjects(docWith(line), ["l"], 90);
  const [p, q] = d.objects[0].points;
  near(p[0], 50); near(p[1], -50);
  near(q[0], 50); near(q[1], 50);
});

test("locked objects do not rotate and setRotation wraps angles", () => {
  let d = docWith({ ...rect("a", 0, 0), locked: true }, rect("b", 300, 0));
  d = rotateObjects(d, ["a", "b"], 45);
  assert.equal(d.objects[0].rotation, 0);
  d = setRotation(d, "b", -90);
  assert.equal(d.objects[1].rotation, 270);
  assert.equal(snapAngle(52), 45);
  assert.equal(snapAngle(-10), 345);
});

test("group id survives normalisation once draw-model is patched", () => {
  const o = normalizeObject({ id: "x", type: "rect", x: 1, y: 1, w: 5, h: 5, groupId: "g_1" }, null);
  assert.equal(o.groupId, "g_1");
  assert.equal(normalizeObject({ id: "y", type: "rect", x: 1, y: 1, w: 5, h: 5 }, null).groupId, undefined);
});
