import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const cells = { A1: 1, A2: 2, A3: 3, B1: 2, B2: 4, B3: 6 };
const colRow = (key) => [key.match(/[A-Z]+/)[0], Number(key.match(/\d+/)[0])];
const sheet = {
  name: "Sheet1",
  cells: Object.fromEntries(Object.entries(cells).map(([key, value]) => [key, { value }])),
};
const ctx = {
  sheet,
  allSheets: [sheet],
  getCell: (key) => cells[key] ?? "",
  expandRange: (range) => {
    const [start, end] = range.split(":");
    const [c1, r1] = colRow(start);
    const [c2, r2] = colRow(end);
    const out = [];
    for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c += 1) {
      for (let r = r1; r <= r2; r += 1) out.push(cells[String.fromCharCode(c) + r] ?? "");
    }
    return out;
  },
};
const ev = (formula) => evaluateFormulaCore(formula, ctx);
const near = (actual, expected, tolerance = 1e-12) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};

test("NORMSDIST agrees with NORM.S.DIST", () => {
  near(ev("=NORMSDIST(1.96)"), ev("=NORM.S.DIST(1.96,TRUE)"));
});

test("NORMSINV agrees with NORM.S.INV", () => {
  near(ev("=NORMSINV(0.975)"), ev("=NORM.S.INV(0.975)"));
});

test("BINOMDIST agrees with BINOM.DIST", () => {
  near(ev("=BINOMDIST(3,10,0.5,FALSE)"), ev("=BINOM.DIST(3,10,0.5,FALSE)"));
});

test("EXPONDIST agrees with EXPON.DIST", () => {
  near(ev("=EXPONDIST(2,0.5,TRUE)"), ev("=EXPON.DIST(2,0.5,TRUE)"));
});

test("COVAR agrees with COVARIANCE.P", () => {
  near(ev("=COVAR(A1:A3,B1:B3)"), ev("=COVARIANCE.P(A1:A3,B1:B3)"));
  near(ev("=COVAR(A1:A3,B1:B3)"), 4 / 3);
});

test("TINV agrees with T.INV.2T", () => {
  near(ev("=TINV(0.05,10)"), ev("=T.INV.2T(0.05,10)"));
});

test("LOGNORMDIST agrees with LOGNORM.DIST", () => {
  near(ev("=LOGNORMDIST(2,0,1)"), ev("=LOGNORM.DIST(2,0,1,TRUE)"));
});
