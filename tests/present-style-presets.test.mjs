import test from "node:test";
import assert from "node:assert/strict";
import {
  STYLE_PRESETS, STYLE_GROUPS, DRAWING_STYLES, findPreset, presetPatch, presetPreview, textMatches,
  drawingPatch, drawingMatches, captureTextPreset, captureDrawingStyle, cleanCustomStyles, buildRows,
} from "../lib/present-style-presets.mjs";
import { cleanTextStyle, setSlideTextStyle } from "../lib/present-style.mjs";
import { createDeck, createShapeElement, addElement, updateElement } from "../lib/present-model.mjs";

test("presets have unique ids and known groups, and parents exist", () => {
  const all = [...STYLE_PRESETS, ...DRAWING_STYLES];
  assert.equal(new Set(all.map((p) => p.id)).size, all.length);
  assert.ok(STYLE_PRESETS.every((p) => STYLE_GROUPS.includes(p.group)));
  assert.ok(all.every((p) => !p.parent || all.some((q) => q.id === p.parent)));
  assert.equal(STYLE_PRESETS.filter((p) => p.id.startsWith("outline")).length, 9);
});

test("a preset patch targets only the chosen frame and survives cleaning", () => {
  const quote = findPreset("quote");
  assert.deepEqual(cleanTextStyle(presetPatch(quote, "body")), { bodyFont: "georgia", bodySize: "lg", bodyItalic: "italic", bodyAlign: "center" });
  assert.deepEqual(cleanTextStyle(presetPatch(quote, "title")), { titleFont: "georgia", titleSize: "lg", titleItalic: "italic", titleAlign: "center" });
  assert.deepEqual(presetPatch(null, "body"), {});
  assert.deepEqual(presetPatch(quote, "other"), {});
});

test("bold maps to each frame's own default", () => {
  assert.equal(presetPatch(findPreset("strong"), "body").bodyBold, "bold");
  assert.equal(presetPatch(findPreset("strong"), "title").titleBold, null);
  assert.equal(presetPatch(findPreset("subtitle"), "title").titleBold, "normal");
});

test("applying Default clears an earlier style, and matching follows the slide", () => {
  let deck = createDeck("t");
  deck = setSlideTextStyle(deck, 0, presetPatch(findPreset("quote"), "body"));
  assert.ok(textMatches(findPreset("quote"), "body", deck.slides[0].textStyle));
  assert.ok(!textMatches(findPreset("default"), "body", deck.slides[0].textStyle));
  deck = setSlideTextStyle(deck, 0, presetPatch(findPreset("default"), "body"));
  assert.equal(deck.slides[0].textStyle, undefined);
  assert.ok(textMatches(findPreset("default"), "body", deck.slides[0].textStyle));
});

test("preview reflects the preset", () => {
  assert.equal(presetPreview(findPreset("strong")).fontWeight, 700);
  assert.equal(presetPreview(findPreset("emphasis")).fontStyle, "italic");
});

test("drawing styles change a shape's fill and outline", () => {
  let deck = createDeck("t");
  const el = createShapeElement("rect");
  deck = addElement(deck, 0, el);
  const id = deck.slides[0].elements[0].id;
  const green = DRAWING_STYLES.find((s) => s.id === "d-outlined-green");
  deck = updateElement(deck, 0, id, drawingPatch(green));
  const shape = deck.slides[0].elements[0];
  assert.equal(shape.fill, "#FFFFFF");
  assert.equal(shape.stroke, "#107C41");
  assert.equal(shape.strokeWidth, 3);
  assert.ok(drawingMatches(green, shape));
  const filled = DRAWING_STYLES.find((s) => s.id === "d-filled-red");
  deck = updateElement(deck, 0, id, drawingPatch(filled));
  const after = deck.slides[0].elements[0];
  assert.equal(after.fill, "#D93025");
  assert.equal(after.stroke, undefined);
  assert.ok(drawingMatches(filled, after));
  assert.ok(!drawingMatches(green, after));
});

test("custom styles are captured from the selection and cleaned on load", () => {
  const text = captureTextPreset({ bodyItalic: "italic", bodySize: "lg", textColor: "#112233" }, "body", "Mine", "c-1");
  assert.deepEqual(cleanTextStyle(presetPatch(text, "body")), { bodyItalic: "italic", bodySize: "lg", textColor: "#112233" });
  const draw = captureDrawingStyle({ fill: "#FFFFFF", stroke: "#107C41", strokeWidth: 5 }, "Box", "c-2");
  assert.deepEqual(drawingPatch(draw), { fill: "#FFFFFF", stroke: "#107C41", strokeWidth: 5 });
  const cleaned = cleanCustomStyles([text, draw, { id: "c-1", label: "dup" }, { id: "bad id", label: "x" }, null, { id: "c-3", label: " ", font: "arial" }, { id: "c-4", label: "Odd", font: "nope", fill: "x" }]);
  assert.deepEqual(cleaned.map((s) => s.id), ["c-1", "c-2", "c-4"]);
  assert.equal(cleaned[2].font, undefined);
  assert.deepEqual(cleanCustomStyles("nope"), []);
});

test("rows can be filtered, nested or sorted", () => {
  const custom = [{ id: "c-1", label: "Aaa", group: "Custom", custom: true }];
  const items = [...STYLE_PRESETS, ...custom];
  assert.deepEqual(buildRows(items, { filter: "custom" }).map((r) => r.item.id), ["c-1"]);
  assert.deepEqual(buildRows(items, { filter: "applied", isApplied: (i) => i.id === "title" }).map((r) => r.item.id), ["title"]);
  const flat = buildRows(items).map((r) => r.item.label);
  assert.deepEqual(flat, flat.slice().sort((a, b) => a.localeCompare(b)));
  const tree = buildRows(items, { hierarchical: true });
  assert.equal(tree.find((r) => r.item.id === "outline1").level, 0);
  assert.equal(tree.find((r) => r.item.id === "outline3").level, 2);
  assert.equal(tree.find((r) => r.item.id === "title").level, 0);
  const lone = buildRows([items.find((i) => i.id === "outline5")], { hierarchical: true });
  assert.equal(lone[0].level, 0);
});
