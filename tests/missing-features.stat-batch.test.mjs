import test from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

function makeContext(data) {
  return {
    getCell: (ref) => data[ref] ?? "",
    expandRange: (range) => {
      const m = String(range).match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
      if (!m) return [];
      const [, c1, r1s, c2, r2s] = m;
      const r1 = Number(r1s);
      const r2 = Number(r2s);
      const out = [];
      for (let r = r1; r <= r2; r++) {
        for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c++) {
          out.push(data[String.fromCharCode(c) + r] ?? "");
        }
      }
      return out;
    },
    namedRanges: {},
    sheets: {},
    currentSheet: "S",
  };
}

test("missing-features: 9 stat functions and VARPA coercion", () => {
  const numeric = makeContext({ A1: 2, A2: 4, A3: 4, A4: 4, A5: 5 });
  const mixed = makeContext({ A1: 2, A2: "x", A3: true });

  const cases = [
    ["BINOM.INV(6,0.5,0.75)", 4, numeric],
    ["CRITBINOM(6,0.5,0.75)", 4, numeric],
    ["HYPGEOM.DIST(1,4,8,20,FALSE)", 0.36326109391124867, numeric],
    ["HYPGEOMDIST(1,4,8,20)", 0.36326109391124867, numeric],
    ["NEGBINOM.DIST(10,5,0.25,FALSE)", 0.05504866037517788, numeric],
    ["NEGBINOMDIST(10,5,0.25)", 0.05504866037517788, numeric],
    ["SKEW.P(A1:A5)", -0.8675276172357085, numeric],
    ["VARPA(A1:A5)", 0.96, numeric],
    ["CONFIDENCE.T(0.05,1,10)", 0.71535690598834, numeric],
    ["VARPA(A1:A3)", 0.6666666666666666, mixed],
  ];

  for (const [formula, expected, ctx] of cases) {
    const actual = evaluateFormulaCore(`=${formula}`, ctx);
    assert.equal(typeof actual, "number", formula);
    assert.ok(
      Math.abs(actual - expected) <= 1e-9,
      `${formula}: ${actual} !== ${expected}`
    );
  }
});
