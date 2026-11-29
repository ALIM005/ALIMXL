
import { test } from "node:test";
import assert from "node:assert/strict";
import { runFeature, evalMissingFunction } from "../lib/missing-features.mjs";
const run = (id, p) => { const r = runFeature(id, p); assert.equal(r.ok, true, `${id}: ${r.error}`); return r.result; };
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("dates are timezone independent and accept Excel serials / numeric text", () => {
  assert.equal(run("COUPNCD", { settlement: "2008-01-25", maturity: "2008-11-15", frequency: 2, basis: 1 }), 39583);
  assert.equal(run("COUPNCD", { settlement: 39472, maturity: 39767, frequency: 2, basis: 1 }), 39583);
  assert.equal(run("COUPNCD", { settlement: "39472", maturity: "39767", frequency: 2, basis: 1 }), 39583);
  assert.equal(run("GREGORIAN_TO_BANGLA", { date: "2026-04-14" }).day, 1);
  assert.equal(runFeature("COUPNCD", { settlement: "2008-02-31", maturity: "2008-11-15", frequency: 2 }).ok, false);
});
test("bond: Microsoft documented examples", () => {
  close(run("DURATION", { settlement: "2018-07-01", maturity: "2048-01-01", coupon: 0.08, yld: 0.09, frequency: 2, basis: 1 }), 10.9191453, 1e-7);
  close(run("PRICEDISC", { settlement: "2008-02-16", maturity: "2008-03-01", discount: 0.0525, redemption: 100, basis: 2 }), 99.79583, 1e-5);
  close(run("INTRATE", { settlement: "2008-02-15", maturity: "2008-05-15", investment: 1000000, redemption: 1014420, basis: 2 }), 0.05768, 1e-6);
  close(run("RECEIVED", { settlement: "2008-02-15", maturity: "2008-05-15", investment: 1000000, discount: 0.0575, basis: 2 }), 1014584.654, 1e-2);
  close(run("YIELDDISC", { settlement: "2008-02-16", maturity: "2008-03-01", pr: 99.795, redemption: 100, basis: 2 }), 0.052823, 1e-6);
  close(run("ACCRINT", { issue: "2008-03-01", first_interest: "2008-08-31", settlement: "2008-05-01", rate: 0.1, par: 1000, frequency: 2, basis: 0 }), 16.666667, 1e-5);
  // two quasi-coupon periods (180/180 + 178/180) -> 50 * 1.98889 ; regression value (not an Excel-published example)
  close(run("ACCRINT", { issue: "2008-03-01", first_interest: "2008-08-31", settlement: "2009-02-28", rate: 0.1, par: 1000, frequency: 2, basis: 0 }), 50 * (1 + 178 / 180), 1e-9);
});
test("YEARFRAC-style year length for discount securities (basis 1)", () => {
  // within one year and no 29 Feb -> 365 ; includes 29 Feb 2024 -> 366
  close(run("DISC", { settlement: "2024-10-20", maturity: "2025-09-24", pr: 96.5, redemption: 100, basis: 1 }), 3.5 / 100 * 365 / 339, 1e-12);
  close(run("DISC", { settlement: "2024-01-10", maturity: "2024-06-10", pr: 96.5, redemption: 100, basis: 1 }), 3.5 / 100 * 366 / 152, 1e-12);
});
test("regex safety guards", () => {
  assert.equal(runFeature("REGEXTEST", { text: "a".repeat(40) + "!", pattern: "(a+)+$" }).ok, false);
  assert.equal(runFeature("REGEXTEST", { text: "x", pattern: "a".repeat(400) }).ok, false);
  assert.equal(runFeature("REGEXTEST", { text: "x".repeat(60000), pattern: "x" }).ok, false);
  assert.equal(run("REGEXTEST", { text: "abc123", pattern: "^[a-z]+\\d+$" }), true);
  assert.equal(run("REGEXEXTRACT", { text: "a(b)c", pattern: "\\((\\w)\\)", group: 1 }), "b");
});
test("export: CSV quoting, tab delimiter, injection guard", () => {
  assert.equal(run("EXPORT_CSV", { rows: [["=1+1", "a,b"], [5, "q\"r"]] }), '=1+1,"a,b"\r\n5,"q""r"');
  assert.equal(run("EXPORT_CSV", { rows: [["=1+1", "-5", -5]], guard: true }), "'=1+1,'-5,-5");
  assert.equal(run("EXPORT_CSV", { rows: [["a\tb", "c"]], delimiter: "\t" }), '"a\tb"\tc');
  assert.equal(run("EXPORT_CSV", { rows: [["x"]], bom: true }).charCodeAt(0), 0xfeff);
});
test("flash fill refuses oversized text; tables validate names", () => {
  assert.equal(runFeature("FLASH_FILL", { examples: [{ input: "x".repeat(300), output: "y" }], inputs: ["a"] }).ok, false);
  assert.equal(runFeature("CREATE_TABLE", { name: "1bad name", data: [["a"], [1]] }).ok, false);
  assert.equal(run("CREATE_TABLE", { name: "Good_1", data: [["a", "a"], [1, 2]] }).headers[1], "a2");
});
test("sheet-function bridge returns Excel error codes, never throws", () => {
  const mk = (name, vals) => ({ node: { name }, helpers: { args: vals.map((_, i) => i), ev: (i) => vals[i], readGrid: () => null, getCell: () => "", ctx: null } });
  for (const [n, v] of [["PRICE", ["x", "y", 1, 1, 100, 2]], ["TAKAWORDS", [1e15]], ["REGEXTEST", ["a", "("]], ["DURATION", [1, 2, 3, 4, 5]], ["BANGLAMONTH", [13]]]) {
    const { node, helpers } = mk(n, v); const r = evalMissingFunction(node, helpers);
    assert.ok(typeof r === "string" && r.startsWith("#"), `${n} -> ${r}`);
  }
  assert.equal(evalMissingFunction({ name: "NOSUCH" }, { args: [] }), undefined);
});
