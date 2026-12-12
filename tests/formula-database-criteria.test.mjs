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

const run = (id, field, criteria) => runFeature(id, { database, field, criteria });

test("database criteria combine multiple columns with AND", () => {
  const result = run("DSUM", "Yield", [["Tree", "Height"], ["Apple", ">10"]]);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.result, 30);
});

test("database criteria combine rows with OR", () => {
  const result = run("DSUM", "Yield", [
    ["Tree", "Height"],
    ["Apple", ">10"],
    ["Pear", "<10"],
  ]);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.result, 38);
});

test("database count uses matching rows and numeric values", () => {
  const result = run("DCOUNT", "Height", [["Tree", "Height"], ["Apple", ">10"]]);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.result, 2);
});

test("database criteria support wildcards", () => {
  const result = run("DSUM", "Yield", [["Tree"], ["A*"]]);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.result, 36);
});

test("database average returns #DIV/0! when no records match", () => {
  const result = run("DAVERAGE", "Profit", [["Tree"], ["Banana"]]);
  assert.equal(result.ok, false);
  assert.equal(result.error, "#DIV/0!");
});
