import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const grid = {
  A1: 1345, A2: 1301, A3: 1368, A4: 1322, A5: 1310, A6: 1370, A7: 1318, A8: 1350, A9: 1303, A10: 1299,
};
const ctx = {
  getCell: (a) => (a in grid ? grid[a] : ""),
  expandRange: (r) => {
    const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(r);
    if (!m) return [];
    const out = [];
    for (let row = Number(m[2]); row <= Number(m[4]); row += 1) out.push(grid[`A${row}`] ?? "");
    return out;
  },
};
const ev = (f) => evaluateFormulaCore(f, ctx);

test("STDEVPA matches the Microsoft example (population standard deviation)", () => {
  const got = ev("=STDEVPA(A1:A10)");
  assert.ok(typeof got === "number" && Math.abs(got - 26.05455814) < 1e-7, `got ${got}`);
});

test("STDEVPA equals STDEVP for numeric data and SQRT(VARPA)", () => {
  assert.ok(Math.abs(ev("=STDEVPA(A1:A10)") - ev("=STDEVP(A1:A10)")) < 1e-9);
  assert.ok(Math.abs(ev("=STDEVPA(A1:A10)") - Math.sqrt(ev("=VARPA(A1:A10)"))) < 1e-9);
});

test("STDEVPA counts text as 0 and TRUE as 1 in direct arguments", () => {
  assert.equal(ev("=STDEVPA(5,5,5)"), 0);
  assert.ok(Math.abs(ev("=STDEVPA(TRUE,FALSE)") - 0.5) < 1e-12);
});

test("STDEVPA errors", () => {
  assert.equal(ev("=STDEVPA()"), "#VALUE!");
});

test("existing VARPA unchanged", () => {
  assert.ok(Math.abs(ev("=VARPA(1,2,3)") - 0.6666666666666666) < 1e-12);
});
