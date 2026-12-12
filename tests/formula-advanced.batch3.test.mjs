import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";

const ctx = { getCell: () => "", expandRange: () => [] };
const ev = (f) => evaluateFormulaCore(f, ctx);
const near = (f, exp, tol = 1e-8) => {
  const got = ev(f);
  assert.ok(typeof got === "number" && Math.abs(got - exp) < tol, `${f}: got ${got}, expected ${exp}`);
};

const NAMES = ["ACCRINTM", "PRICEMAT", "YIELDMAT", "TBILLEQ", "TBILLYIELD", "AMORDEGRC", "AMORLINC"];

test("batch 3: all 7 names registered once, none give #NAME?", () => {
  for (const n of NAMES) {
    assert.equal(ENGINEERING_FUNCTION_NAMES.filter((x) => x === n).length, 1, `${n} must be registered exactly once`);
    assert.notEqual(ev(`=${n}(1,2,3,4,5,6)`), "#NAME?", n);
  }
});

test("ACCRINTM (Microsoft example)", () => {
  near("=ACCRINTM(DATE(2008,4,1),DATE(2008,6,15),0.1,1000,3)", 20.54794521);
  near('=ACCRINTM("2008-04-01","2008-06-15",0.1,1000,3)', 20.54794521);
  assert.equal(ev("=ACCRINTM(DATE(2008,6,15),DATE(2008,4,1),0.1,1000,3)"), "#NUM!");
  assert.equal(ev("=ACCRINTM(DATE(2008,4,1),DATE(2008,6,15),0,1000,3)"), "#NUM!");
  assert.equal(ev("=ACCRINTM(DATE(2008,4,1),DATE(2008,6,15),0.1,1000,7)"), "#NUM!");
});

test("PRICEMAT (Microsoft example)", () => {
  near("=PRICEMAT(DATE(2008,2,15),DATE(2008,4,13),DATE(2007,11,11),0.061,0.061,0)", 99.98449888);
  assert.equal(ev("=PRICEMAT(DATE(2008,4,13),DATE(2008,2,15),DATE(2007,11,11),0.061,0.061,0)"), "#NUM!");
  assert.equal(ev("=PRICEMAT(DATE(2008,2,15),DATE(2008,4,13),DATE(2007,11,11),-0.01,0.061,0)"), "#NUM!");
});

test("YIELDMAT (Microsoft example)", () => {
  near("=YIELDMAT(DATE(2008,3,15),DATE(2008,11,3),DATE(2007,11,8),0.0625,100.0123,0)", 0.060954333);
  assert.equal(ev("=YIELDMAT(DATE(2008,3,15),DATE(2008,11,3),DATE(2007,11,8),0.0625,0,0)"), "#NUM!");
});

test("PRICEMAT and YIELDMAT are inverses", () => {
  const price = ev("=PRICEMAT(DATE(2008,2,15),DATE(2008,4,13),DATE(2007,11,11),0.061,0.07,1)");
  near(`=YIELDMAT(DATE(2008,2,15),DATE(2008,4,13),DATE(2007,11,11),0.061,${price},1)`, 0.07, 1e-10);
});

test("TBILLEQ and TBILLYIELD (Microsoft examples)", () => {
  near("=TBILLEQ(DATE(2008,3,31),DATE(2008,6,1),0.0914)", 0.094151494);
  near("=TBILLYIELD(DATE(2008,3,31),DATE(2008,6,1),98.45)", 0.091417, 5e-7);
  assert.equal(ev("=TBILLEQ(DATE(2008,3,31),DATE(2009,6,1),0.0914)"), "#NUM!");
  assert.equal(ev("=TBILLYIELD(DATE(2008,6,1),DATE(2008,3,31),98.45)"), "#NUM!");
  assert.equal(ev("=TBILLYIELD(DATE(2008,3,31),DATE(2008,6,1),0)"), "#NUM!");
});

test("AMORDEGRC and AMORLINC (Microsoft examples)", () => {
  assert.equal(ev("=AMORDEGRC(2400,DATE(2008,8,19),DATE(2008,12,31),300,1,0.15,1)"), 776);
  near("=AMORLINC(2400,DATE(2008,8,19),DATE(2008,12,31),300,1,0.15,1)", 360);
});

test("AMORLINC: first, full, last and later periods add up to cost - salvage", () => {
  let total = 0;
  for (let p = 0; p <= 8; p += 1) total += ev(`=AMORLINC(2400,DATE(2008,8,19),DATE(2008,12,31),300,${p},0.15,1)`);
  near(`=${total}`, 2100, 1e-6);
  assert.equal(ev("=AMORLINC(2400,DATE(2008,8,19),DATE(2008,12,31),300,20,0.15,1)"), 0);
});

test("AMORDEGRC: full schedule follows the French degressive rule and ends at 0", () => {
  const got = [];
  for (let p = 0; p <= 8; p += 1) got.push(ev(`=AMORDEGRC(2400,DATE(2008,8,19),DATE(2008,12,31),300,${p},0.15,1)`));
  assert.deepEqual(got, [330, 776, 485, 303, 190, 158, 0, 0, 0]);
});

test("amortisation errors", () => {
  assert.equal(ev("=AMORDEGRC(2400,DATE(2008,8,19),DATE(2008,12,31),300,1,0.15,2)"), "#NUM!");
  assert.equal(ev("=AMORDEGRC(2400,DATE(2008,12,31),DATE(2008,8,19),300,1,0.15,1)"), "#NUM!");
  assert.equal(ev("=AMORLINC(2400,DATE(2008,8,19),DATE(2008,12,31),3000,1,0.15,1)"), "#NUM!");
  assert.equal(ev("=AMORLINC(2400,DATE(2008,8,19),DATE(2008,12,31),300,-1,0.15,1)"), "#NUM!");
});

test("bad text arguments never crash", () => {
  for (const n of NAMES) {
    const out = ev(`=${n}("abc","x","y","z","w","v")`);
    assert.equal(typeof out, "string");
    assert.ok(out.startsWith("#"), `${n} -> ${out}`);
  }
});
