import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";

const ctx = { getCell: () => "", expandRange: () => [] };
const ev = (f) => evaluateFormulaCore(f, ctx);
const near = (f, exp, tol = 1e-9) => {
  const got = ev(f);
  assert.ok(typeof got === "number" && Math.abs(got - exp) < tol, `${f}: got ${got}, expected ${exp}`);
};

const NAMES = ["ODDFPRICE", "ODDFYIELD", "ODDLPRICE", "ODDLYIELD"];
const F = "DATE(2008,11,11),DATE(2021,3,1),DATE(2008,10,15),DATE(2009,3,1)";

test("batch 3b: all 4 names registered once, none give #NAME?", () => {
  for (const n of NAMES) {
    assert.equal(ENGINEERING_FUNCTION_NAMES.filter((x) => x === n).length, 1, `${n} must be registered exactly once`);
    assert.notEqual(ev(`=${n}(1,2,3,4,5,6,7,8)`), "#NAME?", n);
  }
});

test("ODDFPRICE (Microsoft example)", () => {
  near(`=ODDFPRICE(${F},0.0785,0.0625,100,2,1)`, 113.597717474079, 1e-9);
});

test("ODDFYIELD (Microsoft example)", () => {
  near(`=ODDFYIELD(${F},0.0575,84.5,100,2,0)`, 0.0772455415972989, 1e-9);
});

test("ODDLPRICE (Microsoft example)", () => {
  near("=ODDLPRICE(DATE(2008,2,7),DATE(2008,6,15),DATE(2007,10,15),0.0375,0.0405,100,2,0)", 99.8782860147213, 1e-9);
});

test("ODDLYIELD (Microsoft example)", () => {
  near("=ODDLYIELD(DATE(2008,4,20),DATE(2008,6,15),DATE(2007,12,24),0.0375,99.875,100,2,0)", 0.0451922356291692, 1e-9);
});

test("ODDFPRICE and ODDFYIELD are inverses for every basis and frequency", () => {
  for (const basis of [0, 1, 2, 3, 4]) {
    for (const freq of [1, 2, 4]) {
      const price = ev(`=ODDFPRICE(${F},0.06,0.07,100,${freq},${basis})`);
      assert.equal(typeof price, "number", `price basis ${basis} freq ${freq}: ${price}`);
      near(`=ODDFYIELD(${F},0.06,${price},100,${freq},${basis})`, 0.07, 1e-8);
    }
  }
});

test("ODDLPRICE and ODDLYIELD are inverses for every basis and frequency", () => {
  for (const basis of [0, 1, 2, 3, 4]) {
    for (const freq of [1, 2, 4]) {
      const price = ev(`=ODDLPRICE(DATE(2008,2,7),DATE(2008,6,15),DATE(2007,10,15),0.0375,0.05,100,${freq},${basis})`);
      assert.equal(typeof price, "number", `price basis ${basis} freq ${freq}: ${price}`);
      near(`=ODDLYIELD(DATE(2008,2,7),DATE(2008,6,15),DATE(2007,10,15),0.0375,${price},100,${freq},${basis})`, 0.05, 1e-10);
    }
  }
});

test("yield equal to coupon rate prices near par for a short odd period", () => {
  const price = ev("=ODDLPRICE(DATE(2008,3,1),DATE(2008,4,15),DATE(2008,1,15),0.06,0.06,100,2,0)");
  assert.ok(typeof price === "number" && Math.abs(price - 100) < 1, `price ${price}`);
});

test("date order, frequency, basis and sign errors give #NUM!", () => {
  assert.equal(ev(`=ODDFPRICE(DATE(2009,4,1),DATE(2021,3,1),DATE(2008,10,15),DATE(2009,3,1),0.0785,0.0625,100,2,1)`), "#NUM!");
  assert.equal(ev(`=ODDFPRICE(${F},0.0785,0.0625,100,3,1)`), "#NUM!");
  assert.equal(ev(`=ODDFPRICE(${F},0.0785,0.0625,100,2,9)`), "#NUM!");
  assert.equal(ev(`=ODDFPRICE(${F},-0.01,0.0625,100,2,1)`), "#NUM!");
  assert.equal(ev(`=ODDFPRICE(${F},0.0785,-0.0625,100,2,1)`), "#NUM!");
  assert.equal(ev(`=ODDFYIELD(${F},0.0575,0,100,2,0)`), "#NUM!");
  assert.equal(ev("=ODDLPRICE(DATE(2008,6,15),DATE(2008,2,7),DATE(2007,10,15),0.0375,0.0405,100,2,0)"), "#NUM!");
  assert.equal(ev("=ODDLPRICE(DATE(2007,9,1),DATE(2008,6,15),DATE(2007,10,15),0.0375,0.0405,100,2,0)"), "#NUM!");
  assert.equal(ev("=ODDLYIELD(DATE(2008,4,20),DATE(2008,6,15),DATE(2007,12,24),0.0375,0,100,2,0)"), "#NUM!");
});

test("wrong argument counts give #VALUE!, bad text never crashes", () => {
  assert.equal(ev("=ODDFPRICE(1,2,3)"), "#VALUE!");
  assert.equal(ev("=ODDLPRICE(1,2,3)"), "#VALUE!");
  for (const n of NAMES) {
    const out = ev(`=${n}("abc","x","y","z","w","v","u","t","s")`);
    assert.equal(typeof out, "string");
    assert.ok(out.startsWith("#"), `${n} -> ${out}`);
  }
});
