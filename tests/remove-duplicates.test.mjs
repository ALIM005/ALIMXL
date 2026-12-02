import test from "node:test";
import assert from "node:assert/strict";
import { removeDuplicateRows } from "../lib/remove-duplicates.mjs";

const grid = (rows) => {
  const cells = {};
  rows.forEach((row, r) => row.forEach((value, c) => { cells[`${String.fromCharCode(65 + c)}${r + 1}`] = { value }; }));
  return cells;
};

test("removes later duplicate rows and keeps the first", () => {
  const cells = grid([["a", 1], ["b", 2], ["a", 1], ["c", 3], ["b", 2]]);
  const out = removeDuplicateRows(cells, { r1: 0, c1: 0, r2: 4, c2: 1 });
  assert.deepEqual(out.removedRows, [2, 4]);
  assert.equal(out.keptRows, 3);
  assert.equal(out.cells.A3.value, "c");
  assert.equal(out.cells.A4, undefined);
  assert.equal(out.cells.A5, undefined);
});

test("header row is never removed or compared", () => {
  const cells = grid([["h", "h"], ["h", "h"], ["x", "y"]]);
  const out = removeDuplicateRows(cells, { r1: 0, c1: 0, r2: 2, c2: 1 }, { hasHeader: true });
  assert.deepEqual(out.removedRows, []);
  assert.equal(out.cells.A1.value, "h");
  assert.equal(out.cells.A2.value, "h");
});

test("default compare is case-insensitive and trims spaces", () => {
  const cells = grid([["Ali"], [" Ali "], ["ALI"]]);
  assert.deepEqual(removeDuplicateRows(cells, { r1: 0, c1: 0, r2: 2, c2: 0 }).removedRows, [1, 2]);
  assert.deepEqual(removeDuplicateRows(cells, { r1: 0, c1: 0, r2: 2, c2: 0 }, { caseSensitive: true }).removedRows, [1]);
});

test("only chosen key columns decide duplicates", () => {
  const cells = grid([["a", 1], ["a", 2], ["b", 2]]);
  const out = removeDuplicateRows(cells, { r1: 0, c1: 0, r2: 2, c2: 1 }, { keyColumns: [0] });
  assert.deepEqual(out.removedRows, [1]);
  assert.equal(out.cells.B2.value, 2);
  assert.equal(out.cells.A2.value, "b");
});

test("blank rows are kept and input is not mutated", () => {
  const cells = grid([["a"], [""], [""], ["a"]]);
  const snapshot = JSON.stringify(cells);
  const out = removeDuplicateRows(cells, { r1: 0, c1: 0, r2: 3, c2: 0 });
  assert.deepEqual(out.removedRows, [3]);
  assert.equal(out.keptRows, 3);
  assert.equal(JSON.stringify(cells), snapshot);
});

test("reversed range and 30 000 rows finish quickly", () => {
  const rows = Array.from({ length: 30000 }, (_, i) => [i % 1000, "x"]);
  const t = Date.now();
  const out = removeDuplicateRows(grid(rows), { r1: 29999, c1: 1, r2: 0, c2: 0 });
  assert.equal(out.keptRows, 1000);
  assert.ok(Date.now() - t < 2000);
});
