import test from "node:test";
import assert from "node:assert/strict";
import {
  PAPER_SIZES, LABEL_PRESETS, paperFor, presetFor, layoutSlots,
  pageCount, buildSheets, sheetSizePoints,
} from "../lib/labels-engine.mjs";

test("paper sizes are known and validated", () => {
  assert.equal(paperFor("A4").widthMm, 210);
  assert.throws(() => paperFor("b5"));
});

test("L7160 yields 21 slots of 63.5 x 38.1", () => {
  const layout = layoutSlots(presetFor("avery-l7160"));
  assert.equal(layout.perPage, 21);
  assert.equal(layout.slots[0].widthMm, 63.5);
  assert.equal(layout.slots[20].row, 6);
});

test("every preset fits inside its paper", () => {
  for (const preset of LABEL_PRESETS) {
    const { paper, slots } = layoutSlots(preset);
    const last = slots[slots.length - 1];
    assert.ok(last.xMm + last.widthMm <= paper.widthMm + 0.01, preset.id);
    assert.ok(last.yMm + last.heightMm <= paper.heightMm + 0.01, preset.id);
    assert.equal(slots.length, preset.columns * preset.rows, preset.id);
  }
});

test("pageCount rounds up and rejects nonsense", () => {
  assert.equal(pageCount(0, 21), 0);
  assert.equal(pageCount(21, 21), 1);
  assert.equal(pageCount(22, 21), 2);
  assert.throws(() => pageCount(-1, 21));
});

test("buildSheets splits items page by page", () => {
  const sheets = buildSheets(Array.from({ length: 25 }, (_, i) => i + 1), presetFor("avery-l7160"));
  assert.equal(sheets.length, 2);
  assert.equal(sheets[0].slots.length, 21);
  assert.equal(sheets[1].slots.length, 4);
  assert.equal(sheets[1].slots[0].item, 22);
});

test("startSlot continues on a partly used sheet", () => {
  const sheets = buildSheets([1, 2, 3], presetFor("avery-l7160"), { startSlot: 20 });
  assert.equal(sheets[0].slots[0].index, 20);
  assert.equal(sheets.length, 2);
  assert.equal(sheets[1].slots[0].item, 2);
});

test("points conversion matches 210mm = 595.28pt", () => {
  const size = sheetSizePoints(presetFor("avery-l7160"));
  assert.ok(Math.abs(size.width - 595.28) < 0.1);
});
