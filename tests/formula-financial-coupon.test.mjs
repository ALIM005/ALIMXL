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

test("COUPPCD, COUPNCD and COUPNUM handle a semiannual bond", () => {
  assert.equal(ev("=COUPPCD(DATE(2024,2,15),DATE(2026,1,15),2,0)"), 45306);
  assert.equal(ev("=COUPNCD(DATE(2024,2,15),DATE(2026,1,15),2,0)"), 45488);
  assert.equal(ev("=COUPNUM(DATE(2024,2,15),DATE(2026,1,15),2,0)"), 4);
});

test("coupon day counts use the 30/360 basis", () => {
  assert.equal(ev("=COUPDAYBS(DATE(2024,2,15),DATE(2026,1,15),2,0)"), 30);
  assert.equal(ev("=COUPDAYS(DATE(2024,2,15),DATE(2026,1,15),2,0)"), 180);
  assert.equal(ev("=COUPDAYSNC(DATE(2024,2,15),DATE(2026,1,15),2,0)"), 150);
});

test("coupon day counts use actual days for basis 1", () => {
  assert.equal(ev("=COUPDAYBS(DATE(2024,2,15),DATE(2026,1,15),2,1)"), 31);
  assert.equal(ev("=COUPDAYS(DATE(2024,2,15),DATE(2026,1,15),2,1)"), 182);
  assert.equal(ev("=COUPDAYSNC(DATE(2024,2,15),DATE(2026,1,15),2,1)"), 151);
});

test("settlement on a coupon date starts the current coupon period", () => {
  assert.equal(ev("=COUPPCD(DATE(2024,1,15),DATE(2026,1,15),2,0)"), 45306);
  assert.equal(ev("=COUPDAYBS(DATE(2024,1,15),DATE(2026,1,15),2,0)"), 0);
  assert.equal(ev("=COUPDAYSNC(DATE(2024,1,15),DATE(2026,1,15),2,0)"), 180);
});

test("coupon functions reject invalid frequency and date order", () => {
  assert.equal(ev("=COUPPCD(DATE(2024,1,15),DATE(2026,1,15),3,0)"), "#NUM!");
  assert.equal(ev("=COUPNUM(DATE(2024,1,15),DATE(2024,1,15),2,0)"), "#NUM!");
  assert.equal(ev("=COUPDAYS(DATE(2026,1,15),DATE(2024,1,15),2,0)"), "#NUM!");
});
