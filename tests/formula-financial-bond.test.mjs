import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const ctx = {
  getCell: () => "",
  expandRange: () => [],
  namedRanges: {},
  sheets: {},
  currentSheet: "Sheet1",
};

const ev = (formula) => evaluateFormulaCore(formula, ctx);
const near = (actual, expected, tolerance = 1e-9) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};

test("PRICE matches the Microsoft bond example", () => {
  near(ev("=PRICE(DATE(2008,2,15),DATE(2017,11,15),0.0575,0.065,100,2,0)"), 94.6343616213221);
});

test("YIELD matches the Microsoft bond example", () => {
  near(ev("=YIELD(DATE(2008,2,15),DATE(2016,11,15),0.0575,95.04287,100,2,0)"), 0.0650000068807314);
});

test("DURATION matches the Microsoft bond example", () => {
  near(ev("=DURATION(DATE(2018,7,1),DATE(2048,1,1),0.08,0.09,2,1)"), 10.9191452815919);
});

test("MDURATION matches the Microsoft bond example", () => {
  near(ev("=MDURATION(DATE(2008,1,1),DATE(2016,1,1),0.08,0.09,2,1)"), 5.73566981391884);
});

test("ACCRINT counts a full February coupon period as one period", () => {
  near(ev("=ACCRINT(DATE(2007,3,1),DATE(2008,8,31),DATE(2008,5,1),0.1,1000,2,0)"), 116.944444444444);
});

test("ACCRINT rejects issue on or after settlement", () => {
  assert.equal(ev("=ACCRINT(DATE(2008,5,1),DATE(2008,8,31),DATE(2008,5,1),0.1,1000,2,0)"), "#NUM!");
});
