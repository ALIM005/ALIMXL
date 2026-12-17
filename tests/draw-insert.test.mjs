import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const present = readFileSync(new URL("../components/PresentEditor.tsx", import.meta.url), "utf8");
const write = readFileSync(new URL("../components/WriteEditor.tsx", import.meta.url), "utf8");
const picker = readFileSync(new URL("../components/DrawingPicker.tsx", import.meta.url), "utf8");

test("Present offers Drawing in both Insert menus and opens the picker", () => {
  assert.ok(present.includes('import DrawingPicker from "./DrawingPicker";'));
  assert.equal((present.match(/label: "Drawing…"/g) || []).length, 1);
  assert.equal((present.match(/label="Drawing…"/g) || []).length, 1);
  assert.ok(present.includes("<DrawingPicker onPick={insertDrawing}"));
});

test("Write offers Drawing next to Image and keeps the image plan check", () => {
  assert.ok(write.includes('import DrawingPicker from "./DrawingPicker";'));
  assert.ok(write.includes('label="Insert drawing"'));
  const gate = write.slice(write.indexOf('label="Insert drawing"'), write.indexOf('label="Insert drawing"') + 260);
  assert.ok(gate.includes('requireFeature("write-image-insert"'));
  assert.ok(write.includes("<DrawingPicker onPick={insertDrawing}"));
});

test("the picker sits on top of the page and keeps its key presses to itself", () => {
  assert.ok(picker.includes("createPortal("));
  assert.ok(picker.includes("document.body"));
  assert.ok(picker.includes("e.stopPropagation()"));
});
