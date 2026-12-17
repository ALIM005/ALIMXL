import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STYLE } from "../lib/draw-model.mjs";
import { fitText, snapAngle, shapeFromDrag, isTooSmall, resizeFromCorner, newTextObject, TOOLS, TOOL_KEYS } from "../lib/draw-tools.mjs";

test("every shortcut key points at a real tool", () => {
  for (const tool of Object.values(TOOL_KEYS)) assert.ok(TOOLS.includes(tool), tool);
});

test("text box grows with lines and longest line", () => {
  const one = fitText("Hello", 20);
  const two = fitText("Hello\nHello world!", 20);
  assert.equal(one.w, 60);
  assert.ok(two.w > one.w && two.h > one.h);
  assert.equal(fitText("", 20).w, 40);
});

test("snapAngle locks to 45 degree steps and keeps length", () => {
  const [x, y] = snapAngle([0, 0], [100, 8]);
  assert.ok(Math.abs(y) < 1e-9 && Math.abs(x - Math.hypot(100, 8)) < 1e-9);
  const d = snapAngle([0, 0], [50, 60]);
  assert.ok(Math.abs(d[0] - d[1]) < 1e-9);
  assert.deepEqual(snapAngle([5, 5], [5, 5]), [5, 5]);
});

test("rect drag works in every direction", () => {
  const r = shapeFromDrag("rect", [100, 100], [40, 160], [], false, DEFAULT_STYLE);
  assert.deepEqual([r.x, r.y, r.w, r.h], [40, 100, 60, 60]);
});

test("shift makes squares and circles", () => {
  const r = shapeFromDrag("ellipse", [0, 0], [80, 30], [], true, DEFAULT_STYLE);
  assert.deepEqual([r.w, r.h], [80, 80]);
  const l = shapeFromDrag("rect", [0, 0], [-50, 20], [], true, DEFAULT_STYLE);
  assert.deepEqual([l.x, l.y, l.w, l.h], [-50, 0, 50, 50]);
});

test("arrow tool makes a line with an arrow head and no fill", () => {
  const a = shapeFromDrag("arrow", [0, 0], [50, 0], [], false, DEFAULT_STYLE);
  assert.equal(a.type, "line");
  assert.equal(a.arrowEnd, true);
  assert.equal(a.style.fill, "none");
  assert.equal(shapeFromDrag("line", [0, 0], [50, 0], [], false, DEFAULT_STYLE).arrowEnd, false);
});

test("pencil needs two points; other tools give nothing", () => {
  assert.equal(shapeFromDrag("pencil", [0, 0], [0, 0], [[0, 0]], false, DEFAULT_STYLE), null);
  assert.equal(shapeFromDrag("pencil", [0, 0], [5, 5], [[0, 0], [5, 5]], false, DEFAULT_STYLE).points.length, 2);
  assert.equal(shapeFromDrag("select", [0, 0], [5, 5], [], false, DEFAULT_STYLE), null);
});

test("tiny drags are discarded", () => {
  assert.equal(isTooSmall(shapeFromDrag("rect", [0, 0], [1, 1], [], false, DEFAULT_STYLE)), true);
  assert.equal(isTooSmall(shapeFromDrag("rect", [0, 0], [50, 1], [], false, DEFAULT_STYLE)), false);
  assert.equal(isTooSmall(shapeFromDrag("line", [0, 0], [1, 1], [], false, DEFAULT_STYLE)), true);
  assert.equal(isTooSmall(null), true);
});

test("resize keeps the opposite corner fixed and flips cleanly", () => {
  const box = { x: 100, y: 100, w: 200, h: 100 };
  assert.deepEqual(resizeFromCorner(box, "se", [400, 250]), { x: 100, y: 100, w: 300, h: 150 });
  assert.deepEqual(resizeFromCorner(box, "nw", [50, 60]), { x: 50, y: 60, w: 250, h: 140 });
  assert.deepEqual(resizeFromCorner(box, "se", [40, 50]), { x: 40, y: 50, w: 60, h: 50 });
});

test("resize with ratio lock keeps the shape proportions", () => {
  const r = resizeFromCorner({ x: 0, y: 0, w: 200, h: 100 }, "se", [400, 100], true);
  assert.equal(r.w / r.h, 2);
});

test("new text uses the stroke colour for its ink", () => {
  const t = newTextObject([10, 20], { ...DEFAULT_STYLE, stroke: "#112233", fontSize: 30 });
  assert.equal(t.style.fill, "#112233");
  assert.equal(t.style.stroke, "none");
  assert.equal(t.text, "Text");
  assert.equal(t.x, 10);
  const none = newTextObject([0, 0], { ...DEFAULT_STYLE, stroke: "none" });
  assert.equal(none.style.fill, "#1B1450");
});

test("a stray dot of a pencil stroke is discarded, a real stroke is kept", () => {
  const dot = shapeFromDrag("pencil", [0, 0], [1, 1], [[0, 0], [1, 1]], false, DEFAULT_STYLE);
  assert.equal(isTooSmall(dot), true);
  const line = shapeFromDrag("pencil", [0, 0], [30, 2], [[0, 0], [15, 1], [30, 2]], false, DEFAULT_STYLE);
  assert.equal(isTooSmall(line), false);
});
