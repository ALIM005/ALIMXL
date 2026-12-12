import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const cells = {
  A1: 1, A2: 2, A3: 3, A4: 4,
  B1: 1, B2: 2, B3: "x", B4: 4,
  C1: 2, C2: 2, C3: 3, C4: 3,
  D1: 5, D2: 5, D3: 7,
  E1: 1, E2: 2,
  F1: 1,
  H1: 1, H2: 2, H3: "", H4: 4,
};

const ranges = {
  "A1:A4": [1, 2, 3, 4],
  "B1:B4": [1, 2, "x", 4],
  "C1:C4": [2, 2, 3, 3],
  "D1:D3": [5, 5, 7],
  "E1:E2": [1, 2],
  "F1:F1": [1],
  "H1:H4": [1, 2, "", 4],
};

const ctx = {
  getCell: (key) => cells[key] ?? "",
  expandRange: (ref) => ranges[ref] ?? [],
  namedRanges: {},
  sheets: {},
  currentSheet: "Sheet1",
};

const ev = (formula) => evaluateFormulaCore(formula, ctx);
const near = (actual, expected) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);
};

test("STDEV.P and STDEV.S match sample and population semantics", () => {
  near(ev("=STDEV.P(A1:A4)"), Math.sqrt(1.25));
  near(ev("=STDEV.S(A1:A4)"), Math.sqrt(5 / 3));
  near(ev("=STDEV.P(B1:B4)"), Math.sqrt(14 / 9));
  near(ev("=STDEV.S(B1:B4)"), Math.sqrt(7 / 3));
});

test("VAR.P and VAR.S match sample and population semantics", () => {
  near(ev("=VAR.P(A1:A4)"), 1.25);
  near(ev("=VAR.S(A1:A4)"), 5 / 3);
  near(ev("=VAR.P(B1:B4)"), 14 / 9);
  near(ev("=VAR.S(B1:B4)"), 7 / 3);
});

test("period and sample aliases agree", () => {
  near(ev("=STDEV.P(A1:A4)"), ev("=STDEVP(A1:A4)"));
  near(ev("=STDEV.S(A1:A4)"), ev("=STDEV(A1:A4)"));
  near(ev("=VAR.P(A1:A4)"), ev("=VARP(A1:A4)"));
  near(ev("=VAR.S(A1:A4)"), ev("=VAR(A1:A4)"));
});

test("single-value edge cases follow Excel behavior", () => {
  assert.equal(ev("=STDEV.P(F1:F1)"), 0);
  assert.equal(ev("=VAR.P(F1:F1)"), 0);
  assert.equal(ev("=STDEV.S(F1:F1)"), "#DIV/0!");
  assert.equal(ev("=VAR.S(F1:F1)"), "#DIV/0!");
});

test("text and blank cells in ranges are ignored", () => {
  near(ev("=STDEV.P(H1:H4)"), Math.sqrt(14 / 9));
  near(ev("=VAR.P(H1:H4)"), 14 / 9);
});

test("MODE.MULT returns the first mode in single-cell mode", () => {
  assert.equal(ev("=MODE.MULT(C1:C4)"), 2);
  assert.equal(ev("=MODE.MULT(D1:D3)"), 5);
  assert.equal(ev("=MODE.MULT(C1:C4,D1:D3)"), 2);
});

test("MODE.MULT returns #N/A when no value repeats", () => {
  assert.equal(ev("=MODE.MULT(A1:A4)"), "#N/A");
  assert.equal(ev("=MODE.MULT(E1:E2)"), "#N/A");
});

test("MODE.MULT rejects a missing argument", () => {
  assert.equal(ev("=MODE.MULT()"), "#VALUE!");
});

test("statistical errors propagate through ranges", () => {
  assert.equal(ev("=STDEV.P(1/0)"), "#DIV/0!");
  assert.equal(ev("=VAR.S(1/0)"), "#DIV/0!");
});
