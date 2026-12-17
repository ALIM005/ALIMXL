import test from "node:test";
import assert from "node:assert/strict";
import {
  DRAW_VERSION, MAX_OBJECTS, MAX_COORD, createDocument, createObject, normalizeDocument, normalizeObject, normalizeStyle, makeId,
} from "../lib/draw-model.mjs";

test("new document has one layer, A4 landscape page and version", () => {
  const d = createDocument();
  assert.equal(d.version, DRAW_VERSION);
  assert.equal(d.layers.length, 1);
  assert.deepEqual(d.page, { width: 1123, height: 794 });
  assert.equal(d.objects.length, 0);
});

test("page presets and custom sizes are clamped", () => {
  assert.deepEqual(createDocument({ preset: "square" }).page, { width: 1000, height: 1000 });
  assert.deepEqual(createDocument({ width: 5, height: 99999999 }).page, { width: 100, height: 20000 });
});

test("ids are unique and prefixed", () => {
  const a = makeId("o"), b = makeId("o");
  assert.notEqual(a, b);
  assert.match(a, /^o_[a-z0-9]+$/);
});

test("style values are repaired, not trusted", () => {
  const s = normalizeStyle({ fill: "red", stroke: "#abcdef", strokeWidth: 9999, dash: "wavy", opacity: 5, fontSize: 1, fontFamily: "comic", bold: "yes" });
  assert.equal(s.fill, "#FFFFFF");
  assert.equal(s.stroke, "#ABCDEF");
  assert.equal(s.strokeWidth, 200);
  assert.equal(s.dash, "solid");
  assert.equal(s.opacity, 1);
  assert.equal(s.fontSize, 6);
  assert.equal(s.fontFamily, "sans");
  assert.equal(s.bold, false);
  assert.equal(normalizeStyle({ fill: "none" }).fill, "none");
});

test("createObject builds each type and rejects unknown ones", () => {
  assert.equal(createObject("rect", { x: 10, y: 20, w: 30, h: 40 }).w, 30);
  assert.equal(createObject("text", { x: 0, y: 0 }).text, "Text");
  assert.equal(createObject("line", { points: [[0, 0], [10, 10]] }).arrowEnd, false);
  assert.equal(createObject("star", {}), null);
  assert.equal(createObject("line", { points: [[0, 0]] }), null);
  assert.equal(createObject("pencil", { points: [[0, 0], ["a", 1]] }), null);
});

test("coordinates, rotation and text are bounded", () => {
  const o = createObject("rect", { x: 9e9, y: -9e9, w: 50, h: 50, rotation: -90 });
  assert.equal(o.x, MAX_COORD);
  assert.equal(o.y, -MAX_COORD);
  assert.equal(o.rotation, 270);
  const t = createObject("text", { text: "a".repeat(9000) + "\u0000" });
  assert.equal(t.text.length, 5000);
});

test("lines keep exactly two points", () => {
  const l = createObject("line", { points: [[0, 0], [5, 5], [9, 9]] });
  assert.equal(l.points.length, 2);
});

test("importing: bad input is refused, unknown versions are refused", () => {
  assert.equal(normalizeDocument(null).doc, null);
  assert.equal(normalizeDocument({ version: 99 }).doc, null);
  assert.equal(normalizeDocument({}).doc, null);
});

test("importing: broken objects are dropped and counted, good ones survive", () => {
  const raw = {
    version: 1,
    layers: [{ id: "a", name: "A" }, { id: "a", name: "dup" }],
    objects: [
      { id: "1", type: "rect", x: 1, y: 2, w: 3, h: 4, layer: "a" },
      { id: "1", type: "rect" },
      { id: "2", type: "script" },
      { id: "3", type: "line", points: [[0, 0]] },
      "nope",
      { id: "4", type: "ellipse", layer: "ghost" },
    ],
  };
  const { doc, dropped } = normalizeDocument(raw);
  assert.equal(dropped, 4);
  assert.deepEqual(doc.objects.map((o) => o.id), ["1", "4"]);
  assert.equal(doc.layers.length, 1);
  assert.equal(doc.objects[1].layer, "a");
});

test("importing: object count is capped", () => {
  const objects = Array.from({ length: MAX_OBJECTS + 5 }, (_, i) => ({ id: "o" + i, type: "rect" }));
  const { doc, dropped } = normalizeDocument({ version: 1, objects });
  assert.equal(doc.objects.length, MAX_OBJECTS);
  assert.equal(dropped, 5);
});

test("importing a document with no layers gets a default one", () => {
  const { doc } = normalizeDocument({ version: 1, objects: [{ id: "x", type: "rect" }] });
  assert.equal(doc.layers.length, 1);
  assert.equal(doc.objects[0].layer, doc.layers[0].id);
});

test("normalizeObject needs a type", () => {
  assert.equal(normalizeObject({}, ["l"]), null);
});
