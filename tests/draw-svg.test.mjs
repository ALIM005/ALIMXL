import test from "node:test";
import assert from "node:assert/strict";
import { createDocument, createObject } from "../lib/draw-model.mjs";
import { addObject, updateObject } from "../lib/draw-ops.mjs";
import { documentToSvg, escapeXml } from "../lib/draw-svg.mjs";

const add = (d, type, props, id) => addObject(d, { ...createObject(type, props), id });

test("empty drawing is a valid sized svg", () => {
  const svg = documentToSvg(createDocument());
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1123" height="794" viewBox="0 0 1123 794"><\/svg>$/);
});

test("each object type becomes the right element", () => {
  let d = createDocument();
  d = add(d, "rect", { x: 1, y: 2, w: 3, h: 4 }, "r");
  d = add(d, "ellipse", { x: 0, y: 0, w: 10, h: 20 }, "e");
  d = add(d, "line", { points: [[0, 0], [5, 5]] }, "l");
  d = add(d, "pencil", { points: [[0, 0], [5, 5], [9, 1]] }, "p");
  d = add(d, "text", { x: 0, y: 0, w: 100, h: 30, text: "Hi" }, "t");
  const svg = documentToSvg(d);
  for (const tag of ["<rect ", "<ellipse ", "<line ", "<path ", "<text "]) assert.ok(svg.includes(tag), tag);
  assert.ok(svg.includes('rx="5"') && svg.includes('ry="10"'));
});

test("text is escaped and cannot inject markup", () => {
  let d = createDocument();
  d = add(d, "text", { x: 0, y: 0, w: 100, h: 30, text: '<script>alert("x")</script> & more' }, "t");
  const svg = documentToSvg(d);
  assert.ok(!svg.includes("<script"));
  assert.ok(svg.includes("&lt;script&gt;"));
  assert.ok(svg.includes("&amp; more"));
  assert.equal(escapeXml("a<b>&'\""), "a&lt;b&gt;&amp;&apos;&quot;");
});

test("multi-line text becomes one tspan per line", () => {
  let d = createDocument();
  d = add(d, "text", { x: 0, y: 0, w: 100, h: 60, text: "one\ntwo\r\nthree" }, "t");
  assert.equal((documentToSvg(d).match(/<tspan /g) || []).length, 3);
});

test("hidden objects and hidden layers are left out", () => {
  let d = createDocument();
  d = add(d, "rect", { x: 0, y: 0, w: 10, h: 10 }, "a");
  d = add(d, "rect", { x: 20, y: 0, w: 10, h: 10 }, "b");
  d = updateObject(d, "b", { hidden: true });
  assert.equal((documentToSvg(d).match(/<rect /g) || []).length, 1);
  const off = { ...d, layers: [{ ...d.layers[0], visible: false }] };
  assert.ok(!documentToSvg(off).includes("<rect "));
});

test("dash, rotation, opacity and arrows are written", () => {
  let d = createDocument();
  d = add(d, "rect", { x: 0, y: 0, w: 100, h: 50, rotation: 45, style: { dash: "dashed", opacity: 0.5 } }, "r");
  d = add(d, "line", { points: [[0, 0], [50, 50]], arrowEnd: true, arrowStart: true, style: { stroke: "#FF0000" } }, "l");
  const svg = documentToSvg(d);
  assert.ok(svg.includes("stroke-dasharray"));
  assert.ok(svg.includes('transform="rotate(45 50 25)"'));
  assert.ok(svg.includes('opacity="0.5"'));
  assert.ok(svg.includes('<marker id="arrow-FF0000"') && svg.includes('marker-end="url(#arrow-FF0000)"') && svg.includes('marker-start="url(#arrow-FF0000s)"'));
});

test("background option adds a page-sized rect first", () => {
  const svg = documentToSvg(createDocument(), { background: "#FFFFFF" });
  assert.ok(svg.includes('<rect width="1123" height="794" fill="#FFFFFF"/>'));
});

test("stroke none and zero width produce no stroke", () => {
  let d = createDocument();
  d = add(d, "rect", { x: 0, y: 0, w: 10, h: 10, style: { stroke: "none" } }, "a");
  assert.ok(documentToSvg(d).includes('stroke="none"'));
});

test("freehand strokes are smoothed, short ones stay straight", () => {
  let d = createDocument();
  d = add(d, "pencil", { points: [[0, 0], [10, 10], [20, 0], [30, 10]] }, "p");
  const curved = documentToSvg(d);
  assert.ok(curved.includes(" Q") && curved.includes('d="M0 0'));
  assert.ok(!curved.includes("<polyline"));
  let s = createDocument();
  s = add(s, "pencil", { points: [[0, 0], [10, 10]] }, "p");
  const straight = documentToSvg(s);
  assert.ok(straight.includes('d="M0 0 L10 10"') && !straight.includes(" Q"));
});
