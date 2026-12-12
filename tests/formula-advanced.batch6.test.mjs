import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";

const EXCEL_EPOCH = Date.UTC(1899, 11, 30);
const DAY = 86400000;
const cells = {};
const pattern = [0, 5, 10, 15, 20, 15, 10, 5, 0, -5, -10, -5];

for (let i = 0; i < 24; i += 1) {
  const date = Date.UTC(2020, i, 1);
  cells[`A${i + 1}`] = Math.round((date - EXCEL_EPOCH) / DAY);
  cells[`B${i + 1}`] = 100 + 2 * i + pattern[i % 12];
  cells[`C${i + 1}`] = 50;
}

const ctx = {
  getCell: (key) => cells[key] ?? "",
  expandRange: () => [],
  sheet: null,
};
const ev = (formula) => evaluateFormulaCore(formula, ctx);

test("batch 6: all 4 ETS names are registered exactly once", () => {
  for (const name of ["FORECAST.ETS", "FORECAST.ETS.CONFINT", "FORECAST.ETS.SEASONALITY", "FORECAST.ETS.STAT"]) {
    assert.equal(ENGINEERING_FUNCTION_NAMES.filter((n) => n === name).length, 1, name);
  }
});

test("FORECAST.ETS returns a finite forecast", () => {
  const value = ev("=FORECAST.ETS(DATE(2022,1,1),B1:B24,A1:A24,12)");
  assert.equal(typeof value, "number");
  assert.ok(Number.isFinite(value));
  assert.ok(value > 100 && value < 200, `forecast ${value}`);
});

test("FORECAST.ETS.CONFINT returns a positive half-width", () => {
  const value = ev("=FORECAST.ETS.CONFINT(DATE(2022,1,1),B1:B24,A1:A24,0.95,12)");
  assert.equal(typeof value, "number");
  assert.ok(Number.isFinite(value) && value > 0, `half-width ${value}`);
});

test("FORECAST.ETS.SEASONALITY detects a positive pattern length", () => {
  const detected = ev("=FORECAST.ETS.SEASONALITY(B1:B24,A1:A24)");
  assert.ok(Number.isInteger(detected) && detected >= 1, `seasonality ${detected}`);
  assert.equal(ev("=FORECAST.ETS.SEASONALITY(C1:C24,A1:A24)"), 1);
});

test("FORECAST.ETS.STAT returns all seven statistics", () => {
  for (let stat = 1; stat <= 7; stat += 1) {
    const value = ev(`=FORECAST.ETS.STAT(B1:B24,A1:A24,${stat},12)`);
    assert.equal(typeof value, "number", `stat ${stat}: ${value}`);
    assert.ok(Number.isFinite(value), `stat ${stat}: ${value}`);
  }
});

test("mismatched values and timeline give #N/A", () => {
  assert.equal(ev("=FORECAST.ETS(DATE(2022,1,1),B1:B24,A1:A23,12)"), "#N/A");
});

test("invalid target, seasonality, statistic and confidence give #NUM!", () => {
  assert.equal(ev("=FORECAST.ETS(DATE(2021,1,1),B1:B24,A1:A24,12)"), "#NUM!");
  assert.equal(ev("=FORECAST.ETS(DATE(2022,1,1),B1:B24,A1:A24,99)"), "#NUM!");
  assert.equal(ev("=FORECAST.ETS.STAT(B1:B24,A1:A24,8,12)"), "#NUM!");
  assert.equal(ev("=FORECAST.ETS.CONFINT(DATE(2022,1,1),B1:B24,A1:A24,1.2,12)"), "#NUM!");
});

test("wrong argument counts give #VALUE!", () => {
  assert.equal(ev("=FORECAST.ETS(1,2)"), "#VALUE!");
  assert.equal(ev("=FORECAST.ETS.CONFINT(1,2)"), "#VALUE!");
  assert.equal(ev("=FORECAST.ETS.SEASONALITY(1)"), "#VALUE!");
  assert.equal(ev("=FORECAST.ETS.STAT(1,2)"), "#VALUE!");
});
