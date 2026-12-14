import test from "node:test";
import assert from "node:assert/strict";
import { GALLERY_LAYOUTS, LAYOUT_DEFS, bodySlots, getLayoutDef } from "../lib/present-layouts.mjs";
import { LAYOUTS } from "../lib/present-model.mjs";

const overlaps = (a, b) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;

test("present layouts: the gallery has sixteen layouts with unique ids", () => {
  assert.equal(GALLERY_LAYOUTS.length, 16);
  const ids = LAYOUT_DEFS.map((def) => def.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const old of LAYOUTS) assert.ok(ids.includes(old), `old layout kept: ${old}`);
});

test("present layouts: regions stay on the slide and never overlap", () => {
  for (const def of LAYOUT_DEFS) {
    for (const r of def.regions) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0, def.id);
      assert.ok(r.x + r.w <= 1 + 1e-9 && r.y + r.h <= 1 + 1e-9, def.id);
    }
    for (let i = 0; i < def.regions.length; i += 1) {
      for (let j = i + 1; j < def.regions.length; j += 1) {
        assert.equal(overlaps(def.regions[i], def.regions[j]), false, `${def.id} ${i}/${j}`);
      }
    }
  }
});

test("present layouts: body slot counts and fallback", () => {
  assert.equal(bodySlots("blank"), 0);
  assert.equal(bodySlots("title-only"), 0);
  assert.equal(bodySlots("content"), 1);
  assert.equal(bodySlots("two-content"), 2);
  assert.equal(bodySlots("two-left-one-right"), 3);
  assert.equal(bodySlots("four"), 4);
  assert.equal(bodySlots("six"), 6);
  assert.equal(getLayoutDef("nope").id, "content");
});
