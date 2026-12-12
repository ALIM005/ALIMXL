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

test("IMCOSH evaluates a complex number", () => {
  assert.equal(ev('=IMCOSH("1+2i")'), "-0.64214812471552+1.06860742138278i");
});

test("IMSEC evaluates a complex number", () => {
  assert.equal(ev('=IMSEC("1+2i")'), "0.151176298265577+0.226973675393722i");
});

test("IMSECH evaluates a complex number", () => {
  assert.equal(ev('=IMSECH("1+2i")'), "-0.41314934426694-0.687527438655479i");
});

test("IMTAN evaluates a complex number", () => {
  assert.equal(ev('=IMTAN("1+2i")'), "0.0338128260798966+1.01479361614663i");
});

test("complex trigonometric functions preserve the suffix", () => {
  assert.equal(ev('=IMCOSH("1+2j")'), "-0.64214812471552+1.06860742138278j");
});

test("complex trigonometric identities hold at zero", () => {
  assert.equal(ev('=IMCOSH("0")'), "1");
  assert.equal(ev('=IMSEC("0")'), "1");
  assert.equal(ev('=IMSECH("0")'), "1");
  assert.equal(ev('=IMTAN("0")'), "0");
});
