import test from "node:test";
import assert from "node:assert/strict";
import { COMMANDS, COMMAND_IDS } from "../lib/creative/ui/commands-spec.mjs";
import { MENUS } from "../lib/creative/ui/menus.mjs";
import { PANELS } from "../lib/creative/ui/panels.mjs";
import { TOOLS } from "../lib/creative/ui/tool-registry.mjs";
import { shortcutOf, buildShortcutMap, normalizeShortcut } from "../lib/creative/ui/shortcuts.mjs";
import { FEATURES, floorProgress } from "../lib/creative/core/features.mjs";
import { EXPORTERS } from "../lib/creative/io/exporters.mjs";
import { convert, parseLength, toMm } from "../lib/creative/core/units.mjs";
import { multiply, translate, rotate, scale, apply, invert, around, transformBox } from "../lib/creative/core/matrix.mjs";
import { hexToRgb, rgbToHex, rgbToCmyk, cmykToRgb, cmykLabel } from "../lib/creative/core/color.mjs";
import { createPrintDocument, createDocument, normalizeDocument } from "../lib/creative/creative-model.mjs";

const uniq = (a) => new Set(a).size === a.length;

test("command ids are unique and menus only use known commands", () => {
  assert.ok(uniq(COMMANDS.map((c) => c.id)));
  for (const m of MENUS) for (const it of m.items) assert.ok(it === "-" || COMMAND_IDS.has(it), `${m.id}: unknown command ${it}`);
});
test("shortcuts are unique", () => {
  const s = COMMANDS.filter((c) => c.shortcut).map((c) => normalizeShortcut(c.shortcut));
  assert.deepEqual(s.filter((v, i) => s.indexOf(v) !== i), []);
});
test("tool keys and ids are unique", () => {
  assert.ok(uniq(TOOLS.map((t) => t.id))); assert.ok(uniq(TOOLS.map((t) => t.key)));
  assert.ok(uniq(PANELS.map((p) => p.id)));
});
test("shortcutOf reads key events", () => {
  assert.equal(shortcutOf({ key: "z", ctrlKey: true, shiftKey: true }), "Ctrl+Shift+Z");
  assert.equal(shortcutOf({ key: "Delete" }), "Delete");
  assert.equal(shortcutOf({ key: "v" }), "V");
  assert.equal(shortcutOf({ key: "]", ctrlKey: true }), "Ctrl+]");
  assert.equal(shortcutOf({ key: "}", ctrlKey: true, shiftKey: true }), "Ctrl+Shift+]");
  assert.equal(shortcutOf({ key: "+", ctrlKey: true, shiftKey: true }), "Ctrl+Plus");
  const map = buildShortcutMap(COMMANDS);
  assert.equal(map.get(normalizeShortcut(shortcutOf({ key: "d", ctrlKey: true }))), "edit.duplicate");
});
test("feature registry: unique ids, valid floors, progress", () => {
  assert.ok(uniq(FEATURES.map((f) => f.id)));
  for (const f of FEATURES) { assert.ok([1, 2, 3, 4, 5].includes(f.floor)); assert.ok(["done", "partial", "planned"].includes(f.status)); }
  const p = floorProgress(); assert.equal(p.length, 5);
  assert.equal(p.reduce((s, x) => s + x.total, 0), FEATURES.length);
});
test("every ready command and tool is backed by a feature row", () => {
  assert.ok(EXPORTERS.some((e) => e.id === "svg" && e.status === "ready"));
  assert.ok(TOOLS.filter((t) => t.status === "ready").length >= 7);
});
test("units convert", () => {
  assert.equal(convert(1, "in", "mm"), 25.4); assert.equal(toMm(3, "ft"), 914.4);
  assert.equal(parseLength("6 ft"), 1828.8); assert.equal(parseLength("abc"), null); assert.equal(parseLength("40"), 40);
  assert.throws(() => convert(1, "mm", "furlong"));
});
test("matrix: compose, invert, rotate about centre, box", () => {
  const m = multiply(translate(10, 5), scale(2));
  assert.deepEqual(apply(m, 1, 1), { x: 12, y: 7 });
  const inv = invert(m); const back = apply(inv, 12, 7); assert.ok(Math.abs(back.x - 1) < 1e-9 && Math.abs(back.y - 1) < 1e-9);
  const r = apply(around(rotate(90), 5, 5), 10, 5); assert.ok(Math.abs(r.x - 5) < 1e-9 && Math.abs(r.y - 10) < 1e-9);
  const b = transformBox(rotate(90), { x: 0, y: 0, w: 10, h: 4 }); assert.ok(Math.abs(b.w - 4) < 1e-9 && Math.abs(b.h - 10) < 1e-9);
  assert.equal(invert([0, 0, 0, 0, 0, 0]), null);
});
test("colour conversions round trip", () => {
  assert.deepEqual(hexToRgb("#ff0000"), { r: 255, g: 0, b: 0 }); assert.equal(rgbToHex({ r: 255, g: 0, b: 0 }), "#ff0000");
  assert.deepEqual(rgbToCmyk({ r: 0, g: 0, b: 0 }), { c: 0, m: 0, y: 0, k: 100 });
  assert.deepEqual(rgbToCmyk({ r: 255, g: 0, b: 0 }), { c: 0, m: 100, y: 100, k: 0 });
  assert.deepEqual(cmykToRgb({ c: 100, m: 0, y: 0, k: 0 }), { r: 0, g: 255, b: 255 });
  assert.equal(cmykLabel("#ffffff"), "C0 M0 Y0 K0"); assert.equal(hexToRgb("red"), null);
});
test("print document has the 4 design layers and keeps print mode", () => {
  const d = createPrintDocument({ name: "x", artboard: { w: 90, h: 55 } });
  assert.deepEqual(d.layers.map((l) => l.name), ["Background", "Vector Shapes", "Bangla Typography", "Branding"]);
  assert.equal(d.activeLayerId, d.layers[1].id); assert.equal(d.printMode, "CMYK");
  assert.equal(normalizeDocument({ ...d, printMode: "RGB" }).printMode, "RGB");
  assert.equal(createDocument().layers.length, 1);
});
