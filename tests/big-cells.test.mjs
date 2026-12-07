import test from "node:test";
import assert from "node:assert/strict";
import {
  createBigCellsBuilder,
  isBigCells,
  copyBigCells,
  bigCellsInfo,
  sumBigRange,
  parseBigKey,
  colToLetters,
} from "../lib/big-cells.mjs";

function build(rows) {
  const b = createBigCellsBuilder();
  for (const r of rows) b.addRow(r);
  return b.build();
}

test("key parsing and column letters", () => {
  assert.deepEqual(parseBigKey("A1"), { row: 0, col: 0 });
  assert.deepEqual(parseBigKey("H500001"), { row: 500000, col: 7 });
  assert.deepEqual(parseBigKey("AA2"), { row: 1, col: 26 });
  assert.equal(parseBigKey("A0"), null);
  assert.equal(parseBigKey("A01"), null);
  assert.equal(parseBigKey("1A"), null);
  assert.equal(parseBigKey("a1"), null);
  assert.equal(colToLetters(0), "A");
  assert.equal(colToLetters(25), "Z");
  assert.equal(colToLetters(26), "AA");
});

test("reads numbers, text and empty values exactly", () => {
  const cells = build([
    ["ID", "নাম", "ঘণ্টা"],
    ["1", "করিম", "8"],
    ["2", "রহিম", ""],
    ["007", "x", "1.50"],
  ]);
  assert.equal(isBigCells(cells), true);
  assert.equal(cells.A1.value, "ID");
  assert.equal(cells.B2.value, "করিম");
  assert.equal(cells.C3.value, "");
  assert.equal(cells.A4.value, "007");
  assert.equal(cells.C4.value, "1.50");
  assert.equal(cells.C2.value, "8");
  assert.deepEqual(cells.C2.style, { wrap: true });
  assert.equal(cells.Z1, undefined);
  assert.equal(cells.A5, undefined);
  assert.equal("A1" in cells, true);
  assert.equal("A99" in cells, false);
});

test("numeric column converts to text without losing values", () => {
  const cells = build([["1"], ["2.5"], ["-3"], [""], ["abc"], ["4"]]);
  assert.deepEqual(
    ["A1", "A2", "A3", "A4", "A5", "A6"].map((k) => cells[k].value),
    ["1", "2.5", "-3", "", "abc", "4"],
  );
});

test("ragged rows and later wider rows", () => {
  const cells = build([["a"], ["b", "c"], ["d", "e", "f"]]);
  assert.equal(cells.B1.value, "");
  assert.equal(cells.C2.value, "");
  assert.equal(cells.C3.value, "f");
  assert.equal(cells.B3.value, "e");
  assert.deepEqual(bigCellsInfo(cells), { rows: 3, cols: 3, edits: 0 });
});

test("edits live in overlay and copies are isolated", () => {
  const a = build([["1", "2"], ["3", "4"]]);
  const b = copyBigCells(a);
  b.A1 = { value: "99" };
  delete b.B2;
  assert.equal(a.A1.value, "1");
  assert.equal(b.A1.value, "99");
  assert.equal(b.B2, undefined);
  assert.equal(a.B2.value, "4");
  assert.equal(bigCellsInfo(b).edits, 2);
});

test("full scans only see edits and warn", () => {
  const cells = build([["1"]]);
  const orig = console.warn;
  console.warn = () => {};
  try {
    assert.deepEqual(Object.keys(cells), []);
    const e = copyBigCells(cells);
    e.B2 = { value: "x" };
    assert.deepEqual(Object.keys(e), ["B2"]);
  } finally {
    console.warn = orig;
  }
});

test("sumBigRange matches manual sum including overlay", () => {
  const cells = build([["1", "x"], ["2", "5"], ["3", ""]]);
  assert.equal(sumBigRange(cells, 0, 0, 2, 0), 6);
  assert.equal(sumBigRange(cells, 0, 1, 2, 1), 5);
  const e = copyBigCells(cells);
  e.A1 = { value: "10" };
  assert.equal(sumBigRange(e, 0, 0, 2, 0), 15);
});

test("300k x 12 smoke: values and sum are exact", () => {
  const b = createBigCellsBuilder();
  let expected = 0;
  const N = 300000;
  for (let r = 0; r < N; r++) {
    const v = (r * 7) % 11;
    expected += v;
    b.addRow([String(r + 1), "নাম" + (r % 400), String(v), "", "5", "6", "7", "8", "9", "10", "11", "12"]);
  }
  const cells = b.build();
  assert.equal(cells.A300000.value, "300000");
  assert.equal(cells.B300000.value, "নাম" + (299999 % 400));
  assert.equal(cells.L1.value, "12");
  assert.equal(sumBigRange(cells, 0, 2, N - 1, 2), expected);
});
