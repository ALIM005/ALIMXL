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
const run = (id, field) => {
  const result = runFeature(id, { database, field, criteria });
  assert.equal(result.ok, true, `${id}: ${result.error}`);
  return result.result;
};

test("DSUM adds the selected field for matching rows", () => {
  assert.equal(run("DSUM", "Yield"), 36);
});

test("DAVERAGE averages the selected field for matching rows", () => {
  assert.equal(run("DAVERAGE", "Profit"), 75);
});

test("DCOUNT counts numeric values in the selected field", () => {
  assert.equal(run("DCOUNT", "Height"), 3);
});

test("DCOUNTA counts non-empty values in the selected field", () => {
  assert.equal(run("DCOUNTA", "Tree"), 3);
});

test("DMAX returns the largest matching value", () => {
  assert.equal(run("DMAX", "Profit"), 105);
});

test("DMIN returns the smallest matching value", () => {
  assert.equal(run("DMIN", "Profit"), 45);
});

test("database functions return no matches without an error for sum", () => {
  const result = runFeature("DSUM", { database, field: "Yield", criteria: [["Tree"], ["Banana"]] });
  assert.equal(result.ok, true);
  assert.equal(result.result, 0);
});
