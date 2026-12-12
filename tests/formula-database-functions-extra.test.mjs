import { test } from "node:test";
import assert from "node:assert/strict";
import { runFeature } from "../lib/missing-features.mjs";

const database = [
  ["Tree", "Height", "Yield", "Profit"],
  ["Apple", 18, 20, 105],
  ["Pear", 12, 10, 96],
  ["Cherry", 13, 9, 105],
  ["Apple", 14, 10, 75],
  ["Pear", 9, 8, 76],
  ["Apple", 8, 6, 45],
];

const criteria = [["Tree"], ["Apple"]];
const run = (id, field, selectedCriteria = criteria) => {
  const result = runFeature(id, { database, field, criteria: selectedCriteria });
  assert.equal(result.ok, true, `${id}: ${result.error}`);
  return result.result;
};
const near = (actual, expected, tolerance = 1e-12) => {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};

test("DPRODUCT multiplies the selected field for matching rows", () => {
  assert.equal(run("DPRODUCT", "Yield"), 1200);
});

test("DSTDEV calculates sample standard deviation", () => {
  near(run("DSTDEV", "Height"), 5.033222956847166);
});

test("DSTDEVP calculates population standard deviation", () => {
  near(run("DSTDEVP", "Height"), 4.109609335312651);
});

test("DVAR calculates sample variance", () => {
  near(run("DVAR", "Height"), 25.333333333333332);
});

test("DVARP calculates population variance", () => {
  near(run("DVARP", "Height"), 16.88888888888889);
});

test("DGET returns a single matching record", () => {
  assert.equal(run("DGET", "Profit", [["Tree", "Profit"], ["Apple", 75]]), 75);
});

test("DGET rejects multiple matching records", () => {
  const result = runFeature("DGET", { database, field: "Profit", criteria });
  assert.equal(result.ok, false);
  assert.equal(result.error, "#NUM!");
});
