import { test } from "node:test";
import assert from "node:assert/strict";
import { runFeature } from "../lib/missing-features.mjs";

const inverse = (array) => {
  const result = runFeature("MINVERSE", { array });
  assert.equal(result.ok, true, result.error);
  return result.result;
};
const multiply = (array1, array2) => {
  const result = runFeature("MMULT", { array1, array2 });
  assert.equal(result.ok, true, result.error);
  return result.result;
};
const near = (actual, expected, tolerance = 1e-12) => {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};
const assertIdentity = (matrix) => {
  for (let i = 0; i < matrix.length; i += 1) {
    for (let j = 0; j < matrix.length; j += 1) {
      near(matrix[i][j], i === j ? 1 : 0);
    }
  }
};

test("MINVERSE calculates a 2x2 inverse", () => {
  const result = inverse([[4, 7], [2, 6]]);
  near(result[0][0], 0.6);
  near(result[0][1], -0.7);
  near(result[1][0], -0.2);
  near(result[1][1], 0.4);
});

test("a 2x2 inverse multiplied by its source gives identity", () => {
  const source = [[4, 7], [2, 6]];
  assertIdentity(multiply(inverse(source), source));
});

test("a 3x3 inverse multiplied by its source gives identity", () => {
  const source = [[1, 2, 3], [0, 1, 4], [5, 6, 0]];
  assertIdentity(multiply(inverse(source), source));
});

test("MINVERSE rejects a singular matrix", () => {
  const result = runFeature("MINVERSE", { array: [[1, 2], [2, 4]] });
  assert.equal(result.ok, false);
  assert.equal(result.error, "#NUM!");
});

test("MMULT rejects incompatible dimensions", () => {
  const result = runFeature("MMULT", { array1: [[1, 2], [3, 4]], array2: [[1], [2], [3]] });
  assert.equal(result.ok, false);
  assert.equal(result.error, "#VALUE!");
});
