import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";

const ctx = { getCell: () => "", expandRange: () => [] };
const ev = (f) => evaluateFormulaCore(f, ctx);
const near = (got, exp, tol = 1e-9) =>
  assert.ok(typeof got === "number" && Math.abs(got - exp) < tol, `got ${got}, expected ${exp}`);

const NAMES = [
  "COMPLEX", "IMABS", "IMAGINARY", "IMARGUMENT", "IMCONJUGATE", "IMDIV", "IMEXP", "IMLN",
  "IMPOWER", "IMPRODUCT", "IMREAL", "IMSQRT", "IMSUB", "IMSUM", "BESSELI", "BESSELJ",
];

test("complex module: all 16 names registered, none give #NAME?", () => {
  for (const n of NAMES) {
    assert.ok(ENGINEERING_FUNCTION_NAMES.includes(n), `${n} not registered`);
  }
  assert.ok(ENGINEERING_FUNCTION_NAMES.length >= 16);
  assert.equal(ev("=IMREAL(\"1+i\")") === "#NAME?", false);
});

test("COMPLEX", () => {
  assert.equal(ev("=COMPLEX(3,4)"), "3+4i");
  assert.equal(ev("=COMPLEX(3,4,\"j\")"), "3+4j");
  assert.equal(ev("=COMPLEX(0,1)"), "i");
  assert.equal(ev("=COMPLEX(0,-1)"), "-i");
  assert.equal(ev("=COMPLEX(5,0)"), "5");
  assert.equal(ev("=COMPLEX(3,-1)"), "3-i");
  assert.equal(ev("=COMPLEX(1,2,\"k\")"), "#VALUE!");
  assert.equal(ev("=COMPLEX(\"a\",2)"), "#VALUE!");
});

test("IMREAL / IMAGINARY / IMABS / IMARGUMENT (Microsoft examples)", () => {
  assert.equal(ev("=IMREAL(\"6-9i\")"), 6);
  assert.equal(ev("=IMAGINARY(\"3+4i\")"), 4);
  assert.equal(ev("=IMAGINARY(\"4\")"), 0);
  assert.equal(ev("=IMAGINARY(\"i\")"), 1);
  assert.equal(ev("=IMABS(\"5+12i\")"), 13);
  near(ev("=IMARGUMENT(\"3+4i\")"), 0.927295218001612);
  assert.equal(ev("=IMARGUMENT(\"0\")"), "#DIV/0!");
});

test("IMCONJUGATE / IMSUM / IMSUB / IMPRODUCT / IMDIV (Microsoft examples)", () => {
  assert.equal(ev("=IMCONJUGATE(\"3+4i\")"), "3-4i");
  assert.equal(ev("=IMSUM(\"3+4i\",\"5-3i\")"), "8+i");
  assert.equal(ev("=IMSUB(\"13+4i\",\"5+3i\")"), "8+i");
  assert.equal(ev("=IMPRODUCT(\"3+4i\",\"5-3i\")"), "27+11i");
  assert.equal(ev("=IMDIV(\"-238+240i\",\"10+24i\")"), "5+12i");
  assert.equal(ev("=IMDIV(\"1+i\",\"0\")"), "#NUM!");
  assert.equal(ev("=IMSUM(\"1+i\",\"2+3j\")"), "#VALUE!");
  assert.equal(ev("=IMSUM(\"1\",\"2\",\"3\")"), "6");
});

test("IMPOWER / IMSQRT / IMEXP / IMLN (Microsoft examples)", () => {
  assert.equal(ev("=IMPOWER(\"2+3i\",3)"), "-46+9i");
  assert.equal(ev("=IMPOWER(\"2+3i\",-1)"), "0.153846153846154-0.230769230769231i");
  assert.equal(ev("=IMPOWER(\"0\",2)"), "0");
  assert.equal(ev("=IMPOWER(\"0\",-1)"), "#NUM!");
  assert.equal(ev("=IMSQRT(\"-4\")"), "2i");
  assert.equal(ev("=IMSQRT(\"1+i\")"), "1.09868411346781+0.455089860562227i");
  assert.equal(ev("=IMEXP(\"1+i\")"), "1.46869393991589+2.28735528717884i");
  assert.equal(ev("=IMLN(\"3+4i\")"), "1.6094379124341+0.927295218001612i");
  assert.equal(ev("=IMLN(\"0\")"), "#NUM!");
});

test("bad complex text gives #NUM!, wrong argument count gives #VALUE!", () => {
  assert.equal(ev("=IMABS(\"abc\")"), "#NUM!");
  assert.equal(ev("=IMABS(\"1+2k\")"), "#NUM!");
  assert.equal(ev("=IMABS()"), "#VALUE!");
});

test("BESSELJ / BESSELI (Microsoft examples and identities)", () => {
  near(ev("=BESSELJ(1.9,2)"), 0.329925829, 1e-6);
  near(ev("=BESSELJ(1.9,2)"), 0.32992572769238715, 1e-12);
  near(ev("=BESSELI(1.5,1)"), 0.981666428, 1e-6);
  near(ev("=BESSELI(1.5,1)"), 0.9816664285779078, 1e-12);
  near(ev("=BESSELJ(0,0)"), 1, 1e-12);
  near(ev("=BESSELI(0,0)"), 1, 1e-12);
  near(ev("=BESSELJ(0,3)"), 0, 1e-12);
  near(ev("=BESSELJ(2,1)"), 0.5767248077568734, 1e-12);
  near(ev("=BESSELJ(10,0)"), -0.2459357644513483, 1e-12);
  near(ev("=BESSELI(1,0)"), 1.2660658777520084, 1e-12);
  assert.equal(ev("=BESSELJ(1,-1)"), "#NUM!");
  assert.equal(ev("=BESSELI(1,-1)"), "#NUM!");
  assert.equal(ev("=BESSELJ(\"x\",1)"), "#VALUE!");
  near(ev("=BESSELJ(1.9,2.9)"), 0.32992572769238715, 1e-12);
});
