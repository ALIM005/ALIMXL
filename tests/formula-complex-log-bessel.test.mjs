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
const near = (actual, expected, tolerance = 1e-12) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};

test("IMLOG10 evaluates real and complex logarithms", () => {
  assert.equal(ev('=IMLOG10("10+0i")'), "1");
  assert.equal(ev('=IMLOG10("1+2i")'), "0.349485002168009+0.480828578784234i");
});

test("IMLOG2 evaluates real and complex logarithms", () => {
  assert.equal(ev('=IMLOG2("8+0i")'), "3");
  assert.equal(ev('=IMLOG2("1+2i")'), "1.16096404744368+1.59727796468811i");
});

test("BESSELK evaluates integer and non-integer orders", () => {
  near(ev("=BESSELK(1.5,1)"), 0.2773878004568438, 1e-12);
  near(ev("=BESSELK(1,0)"), 0.42102443824070834, 1e-12);
});

test("BESSELY evaluates integer and non-integer orders", () => {
  near(ev("=BESSELY(1.5,1)"), -0.4123086269739113, 1e-12);
  near(ev("=BESSELY(1,0)"), 0.088256964215677, 1e-12);
});

test("Bessel functions reject invalid arguments", () => {
  assert.equal(ev("=BESSELK(0,1)"), "#NUM!");
  assert.equal(ev("=BESSELY(1.5,-1)"), "#NUM!");
});
