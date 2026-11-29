
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateSpillFunction, isSpillFunction } from "../lib/spill-functions.mjs";
const grids = { A: [[1,2],[3,4]], B: [[5,6],[7,8]], S: [[4,7],[2,6]], Z: [[1,2],[2,4]] };
const context = { getGrid: (a) => grids[a], getValue: (a) => Number(a) };
test("spill bridge: MMULT / MINVERSE / MUNIT", () => {
  assert.ok(isSpillFunction("MMULT") && isSpillFunction("MINVERSE") && isSpillFunction("MUNIT"));
  assert.deepEqual(evaluateSpillFunction("MMULT", ["A","B"], context).values, [[19,22],[43,50]]);
  assert.ok(Math.abs(evaluateSpillFunction("MINVERSE", ["S"], context).values[0][0] - 0.6) < 1e-9);
  assert.deepEqual(evaluateSpillFunction("MUNIT", ["2"], context).values, [[1,0],[0,1]]);
  assert.equal(evaluateSpillFunction("MINVERSE", ["Z"], context), "#NUM!");
  assert.equal(evaluateSpillFunction("MMULT", ["A"], context), "#VALUE!");
});
