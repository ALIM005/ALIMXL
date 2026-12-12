import { test } from "node:test";
import assert from "node:assert/strict";
import { runFeature } from "../lib/missing-features.mjs";

const determinant = (array) => {
  const result = runFeature("MDETERM", { array });
  assert.equal(result.ok, true, result.error);
  return result.result;
};

test("MDETERM returns one for an identity matrix", () => {
  assert.equal(determinant([[1, 0], [0, 1]]), 1);
});

test("MDETERM calculates a 3x3 determinant", () => {
  assert.equal(determinant([[6, 1, 1], [4, -2, 5], [2, 8, 7]]), -306);
});

test("MDETERM returns zero for a singular matrix", () => {
  assert.equal(determinant([[1, 2], [2, 4]]), 0);
});

test("MDETERM rejects a non-square matrix", () => {
  const result = runFeature("MDETERM", { array: [[1, 2, 3], [4, 5, 6]] });
  assert.equal(result.ok, false);
  assert.equal(result.error, "#VALUE!");
});
