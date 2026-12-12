import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateSpillFunction } from "../lib/spill-functions.mjs";

const context = { getGrid: () => null, getValue: (value) => Number(value) };
const unit = (dimension) => evaluateSpillFunction("MUNIT", [dimension], context);

test("MUNIT returns a 1x1 identity matrix", () => {
  assert.deepEqual(unit("1").values, [[1]]);
});

test("MUNIT returns a 3x3 identity matrix", () => {
  assert.deepEqual(unit("3").values, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
});

test("MUNIT truncates positive dimensions and rejects non-positive dimensions", () => {
  assert.deepEqual(unit("2.9").values, [[1, 0], [0, 1]]);
  assert.equal(unit("0"), "#VALUE!");
  assert.equal(unit("-1"), "#VALUE!");
});
