import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";

const ctx = { getCell: () => "", expandRange: () => [] };
const ev = (f) => evaluateFormulaCore(f, ctx);
const near = (f, exp, tol = 1e-6) => {
  const got = ev(f);
  assert.ok(typeof got === "number" && Math.abs(got - exp) < tol, `${f}: got ${got}, expected ${exp}`);
};

const NAMES = ["CEILING.PRECISE", "FLOOR.PRECISE", "ISO.CEILING", "BETADIST", "LOGINV", "BINOM.DIST.RANGE"];

test("batch 1: all 6 names registered once, none give #NAME?", () => {
  for (const n of NAMES) {
    assert.equal(ENGINEERING_FUNCTION_NAMES.filter((x) => x === n).length, 1, `${n} must be registered exactly once`);
    assert.notEqual(ev(`=${n}(1,1,1)`), "#NAME?", n);
  }
});

test("CEILING.PRECISE (Microsoft examples)", () => {
  assert.equal(ev("=CEILING.PRECISE(4.3)"), 5);
  assert.equal(ev("=CEILING.PRECISE(-4.3)"), -4);
  assert.equal(ev("=CEILING.PRECISE(4.3,2)"), 6);
  assert.equal(ev("=CEILING.PRECISE(4.3,-2)"), 6);
  assert.equal(ev("=CEILING.PRECISE(-4.3,2)"), -4);
  assert.equal(ev("=CEILING.PRECISE(-4.3,-2)"), -4);
  assert.equal(ev("=CEILING.PRECISE(4.3,0)"), 0);
  assert.equal(ev("=CEILING.PRECISE(4.3,0.1)"), 4.3);
});

test("FLOOR.PRECISE (Microsoft examples)", () => {
  assert.equal(ev("=FLOOR.PRECISE(-3.2,-1)"), -4);
  assert.equal(ev("=FLOOR.PRECISE(3.2,1)"), 3);
  assert.equal(ev("=FLOOR.PRECISE(-3.2,1)"), -4);
  assert.equal(ev("=FLOOR.PRECISE(3.2,-1)"), 3);
  assert.equal(ev("=FLOOR.PRECISE(3.2,0)"), 0);
});

test("ISO.CEILING equals CEILING.PRECISE", () => {
  for (const f of ["(4.3)", "(-4.3)", "(4.3,2)", "(4.3,-2)", "(-4.3,2)", "(-4.3,-2)"]) {
    assert.equal(ev(`=ISO.CEILING${f}`), ev(`=CEILING.PRECISE${f}`));
  }
});

test("BETADIST (Microsoft example) and errors", () => {
  near("=BETADIST(2,8,10,1,3)", 0.6854706);
  near("=BETADIST(0.5,2,3)", ev("=BETA.DIST(0.5,2,3,TRUE)"));
  assert.equal(ev("=BETADIST(5,8,10,1,3)"), "#NUM!");
  assert.equal(ev("=BETADIST(2,8)"), "#VALUE!");
});

test("LOGINV (Microsoft example) and errors", () => {
  near("=LOGINV(0.039084,3.5,1.2)", 4.000025, 1e-5);
  assert.equal(ev("=LOGINV(0,3.5,1.2)"), "#NUM!");
  assert.equal(ev("=LOGINV(1,3.5,1.2)"), "#NUM!");
  assert.equal(ev("=LOGINV(0.5,3.5,0)"), "#NUM!");
  near("=LOGINV(0.5,0,1)", 1, 1e-9);
});

test("LOGINV is the inverse of LOGNORM.DIST", () => {
  const p = ev("=LOGNORM.DIST(4,3.5,1.2,TRUE)");
  near(`=LOGINV(${p},3.5,1.2)`, 4, 1e-6);
});

test("BINOM.DIST.RANGE (Microsoft examples) and errors", () => {
  near("=BINOM.DIST.RANGE(60,0.75,48)", 0.084, 5e-4);
  near("=BINOM.DIST.RANGE(60,0.75,45,50)", 0.524, 5e-4);
  near("=BINOM.DIST.RANGE(10,0.5,0,10)", 1, 1e-12);
  near("=BINOM.DIST.RANGE(10,0.5,3)", ev("=BINOM.DIST(3,10,0.5,FALSE)"), 1e-12);
  assert.equal(ev("=BINOM.DIST.RANGE(10,1.5,3)"), "#NUM!");
  assert.equal(ev("=BINOM.DIST.RANGE(10,0.5,11)"), "#NUM!");
  assert.equal(ev("=BINOM.DIST.RANGE(10,0.5,5,3)"), "#NUM!");
  assert.equal(ev("=BINOM.DIST.RANGE(10,0.5)"), "#VALUE!");
});

test("bad text arguments never crash", () => {
  for (const n of NAMES) {
    const out = ev(`=${n}("abc","x","y")`);
    assert.equal(typeof out, "string");
    assert.ok(out.startsWith("#"), `${n} -> ${out}`);
  }
});
