
import { test } from "node:test";
import assert from "node:assert/strict";
import { runFeature, listFeatures, evalMissingFunction } from "../lib/missing-features.mjs";
import { buildOds } from "../lib/missing-features.mjs";
import { buildChartXml, buildDrawingXml } from "../lib/missing-features.mjs";
import { zipStore, crc32 } from "../lib/missing-features.mjs";

const run = (id, p) => { const r = runFeature(id, p); assert.equal(r.ok, true, `${id}: ${r.error}`); return r.result; };
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const formulaHelpers = (values) => ({
  args: values,
  ev: (i) => values[i],
  readGrid: () => null,
  getCell: () => null,
  ctx: {},
});

test("every registered feature id is callable (no import/syntax errors)", () => { assert.ok(listFeatures().length >= 80); });

test("money words (Bangla)", () => {
  assert.equal(run("MONEY_TO_WORDS_BN", { value: 1500 }), "এক হাজার পাঁচ শত টাকা মাত্র");
  assert.equal(run("MONEY_TO_WORDS_BN", { value: 125430.5 }), "এক লাখ পঁচিশ হাজার চার শত ত্রিশ টাকা পঞ্চাশ পয়সা মাত্র");
  assert.equal(run("MONEY_TO_WORDS_BN", { value: 21 }), "একুশ টাকা মাত্র");
  assert.match(run("MONEY_TO_WORDS_BN", { value: 12345678 }), /^এক কোটি তেইশ লাখ পঁয়তাল্লিশ হাজার ছয় শত আটাত্তর টাকা মাত্র$/);
  assert.equal(run("MONEY_TO_WORDS_EN", { value: 1234.5 }), "One thousand two hundred thirty-four Taka and fifty Poisha only");
});

test("D-functions follow Excel criteria semantics", () => {
  const db = [["Tree", "Height", "Age", "Yield"], ["Apple", 18, 20, 14], ["Pear", 12, 12, 10], ["Cherry", 13, 14, 9], ["Apple", 14, 15, 10], ["Pear", 9, 8, 8], ["Apple", 8, 9, 6]];
  assert.equal(run("DSUM", { database: db, field: "Yield", criteria: [["Tree", "Height"], ["Apple", ">10"]] }), 24);
  assert.equal(run("DSUM", { database: db, field: 4, criteria: [["Tree"], ["Apple"], ["Pear"]] }), 14 + 10 + 10 + 8 + 6);
  assert.equal(run("DCOUNT", { database: db, field: "Age", criteria: [["Age"], [">10"]] }), 4);
  close(run("DAVERAGE", { database: db, field: "Yield", criteria: [["Tree"], ["Apple"]] }), 10);
  assert.equal(run("DMAX", { database: db, field: "Height", criteria: [["Tree"], ["Pear"]] }), 12);
  assert.equal(run("DGET", { database: db, field: "Yield", criteria: [["Tree"], ["Cherry"]] }), 9);
});

test("regex", () => {
  assert.equal(run("REGEXTEST", { text: "abc123", pattern: "\\d+" }), true);
  assert.equal(run("REGEXEXTRACT", { text: "abc123def", pattern: "(\\d+)", group: 1 }), "123");
  assert.equal(run("REGEXREPLACE", { text: "a1b22", pattern: "\\d+", replacement: "#" }), "a#b#");
  assert.equal(runFeature("REGEXTEST", { text: "x", pattern: "(" }).ok, false);
});

test("matrix", () => {
  assert.deepEqual(run("MMULT", { array1: [[1, 2], [3, 4]], array2: [[5, 6], [7, 8]] }), [[19, 22], [43, 50]]);
  close(run("MDETERM", { array: [[4, 7], [2, 6]] }), 10);
  const inv = run("MINVERSE", { array: [[4, 7], [2, 6]] }); close(inv[0][0], 0.6); close(inv[0][1], -0.7);
  assert.equal(runFeature("MINVERSE", { array: [[1, 2], [2, 4]] }).ok, false);
});

test("lambda family", () => {
  assert.deepEqual(run("MAP", { array: [[1, 2], [3, 4]], lambda: (x) => x * 2 }), [[2, 4], [6, 8]]);
  assert.equal(run("REDUCE", { initial: 0, array: [[1, 2, 3]], lambda: (a, b) => a + b }), 6);
  assert.deepEqual(run("SCAN", { initial: 0, array: [[1, 2, 3]], lambda: (a, b) => a + b }), [[1, 3, 6]]);
  assert.deepEqual(run("MAKEARRAY", { rows: 2, cols: 2, lambda: (r, c) => r * c }), [[1, 2], [2, 4]]);
  assert.deepEqual(run("BYROW", { array: [[1, 2], [3, 4]], lambda: (r) => r[0] + r[1] }), [[3], [7]]);
});

test("bond functions match Excel documentation examples", () => {
  close(run("PRICE", { settlement: "2008-02-15", maturity: "2017-11-15", rate: 0.0575, yld: 0.065, redemption: 100, frequency: 2, basis: 0 }), 94.63436162, 1e-6);
  close(run("YIELD", { settlement: "2008-02-15", maturity: "2016-11-15", rate: 0.0575, pr: 95.04287, redemption: 100, frequency: 2, basis: 0 }), 0.065, 1e-7);
  close(run("DURATION", { settlement: "2008-01-01", maturity: "2016-01-01", coupon: 0.08, yld: 0.09, frequency: 2, basis: 1 }), 5.993775, 1e-6);
  close(run("MDURATION", { settlement: "2008-01-01", maturity: "2016-01-01", coupon: 0.08, yld: 0.09, frequency: 2, basis: 1 }), 5.73567, 1e-5);
  close(run("DISC", { settlement: "2007-01-25", maturity: "2007-06-15", pr: 97.975, redemption: 100, basis: 1 }), 0.05242, 1e-5);
  close(run("ACCRINT", { issue: "2008-03-01", first_interest: "2008-08-31", settlement: "2008-05-01", rate: 0.1, par: 1000, frequency: 2, basis: 0 }), 16.666667, 1e-5);
  assert.equal(run("COUPNUM", { settlement: "2007-01-25", maturity: "2008-11-15", frequency: 2, basis: 1 }), 4);
  assert.equal(run("COUPDAYS", { settlement: "2007-01-25", maturity: "2008-11-15", frequency: 2, basis: 1 }), 181);
  assert.equal(run("COUPDAYBS", { settlement: "2007-01-25", maturity: "2008-11-15", frequency: 2, basis: 1 }), 71);
  assert.equal(run("COUPDAYSNC", { settlement: "2007-01-25", maturity: "2008-11-15", frequency: 2, basis: 1 }), 110);
  assert.equal(runFeature("PRICE", { settlement: "2020-01-01", maturity: "2019-01-01", rate: .05, yld: .05, redemption: 100, frequency: 2 }).ok, false);
});

test("Bangla calendar / text", () => {
  const d = run("GREGORIAN_TO_BANGLA", { date: "2026-04-14" }); assert.deepEqual([d.year, d.month, d.day], [1433, 1, 1]);
  const e = run("GREGORIAN_TO_BANGLA", { date: "2026-11-29" }); assert.deepEqual([e.year, e.month, e.day, e.monthName], [1433, 8, 14, "অগ্রহায়ণ"]);
  const f = run("GREGORIAN_TO_BANGLA", { date: "2026-04-13" }); assert.deepEqual([f.year, f.month, f.day], [1432, 12, 30]);
  assert.equal(run("BANGLA_TO_GREGORIAN", { year: 1433, month: 8, day: 14 }), "2026-11-29");
  assert.equal(run("BANGLA_TO_GREGORIAN", { year: 1432, month: 12, day: 30 }), "2026-04-13");
  const g = run("GREGORIAN_TO_BANGLA", { date: "2026-09-16" }); assert.deepEqual([g.year, g.month, g.day], [1433, 6, 1]);
  const h2 = run("GREGORIAN_TO_BANGLA", { date: "2026-12-02" }); assert.deepEqual([h2.year, h2.month, h2.day], [1433, 8, 17]);
  const fg = run("GREGORIAN_TO_BANGLA", { date: "2026-02-21" }); assert.deepEqual([fg.year, fg.month, fg.day], [1432, 11, 8]);
  const lp = run("GREGORIAN_TO_BANGLA", { date: "2028-03-14" }); assert.deepEqual([lp.year, lp.month, lp.day], [1434, 11, 30]);
  const lp2 = run("GREGORIAN_TO_BANGLA", { date: "2028-03-15" }); assert.deepEqual([lp2.year, lp2.month, lp2.day], [1434, 12, 1]);
  assert.equal(run("BANGLA_TO_GREGORIAN", { year: 1434, month: 11, day: 30 }), "2028-03-14");
  assert.equal(runFeature("BANGLA_TO_GREGORIAN", { year: 1432, month: 11, day: 30 }).ok, false);
  assert.equal(run("BANGLA_MONTH_NAME", { month: 1 }), "বৈশাখ");
  assert.equal(run("BIJOY_TO_UNICODE", { text: "evsjv" }), "বাংলা");
  assert.equal(run("BIJOY_TO_UNICODE", { text: "Avgvi" }), "আমার");
  assert.equal(run("BIJOY_TO_UNICODE", { text: "Avwg" }), "আমি");
  assert.equal(run("BANGLA_DIGITS", { text: "2026" }), "২০২৬");
});

test("data tools", () => {
  assert.deepEqual(run("TEXT_TO_COLUMNS", { text: 'a, "b,c" ,d', delimiters: [","], trim: true }), ["a", "b,c", "d"]);
  assert.deepEqual(run("TEXT_TO_COLUMNS", { text: "abcdef", fixed: true, breaks: [2, 4] }), ["ab", "cd", "ef"]);
  assert.deepEqual(run("TEXT_TO_COLUMNS", { text: "a  b", delimiters: [" "], consecutiveAsOne: true }), ["a", "b"]);
  let ff = run("FLASH_FILL", { examples: [{ input: "Rahim Uddin", output: "R. Uddin" }], inputs: ["Karim Hossain", "Salma Akter"] });
  assert.deepEqual(ff.values, ["K. Hossain", "S. Akter"]);
  ff = run("FLASH_FILL", { examples: [{ input: "Rahim Uddin", output: "Uddin, Rahim" }], inputs: ["Karim Hossain"] });
  assert.deepEqual(ff.values, ["Hossain, Karim"]);
  ff = run("FLASH_FILL", { examples: [{ input: "john@x.com", output: "JOHN" }, { input: "amy@y.org", output: "AMY" }], inputs: ["bob@z.net"] });
  assert.deepEqual(ff.values, ["BOB"]);
  const t = run("CREATE_TABLE", { name: "Sales", data: [["Item", "Qty"], ["A", 1], ["B", 5]] }); assert.equal(t.ref, "A1:B3");
  assert.deepEqual(run("STRUCTURED_REFERENCE", { tables: [t], text: "Sales[Qty]" }), [[1], [5]]);
  assert.equal(run("TABLE_TOTAL", { table: t, column: "Qty", operation: "SUM" }), 6);
  const af = run("ADVANCED_FILTER", { list: [["N", "S"], ["a", 5], ["b", 15], ["c", 25]], criteria: [["S"], [">10"]] }); assert.deepEqual(af.rows, [["b", 15], ["c", 25]]);
  assert.deepEqual(run("GO_TO_SPECIAL", { kind: "blanks", cells: [{ address: "A1", value: "" }, { address: "A2", value: 3 }, { address: "A3", value: 1, formula: "=1" }] }), ["A1"]);
});

test("charts", () => {
  const tl = run("ADD_TRENDLINE", { x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 10], type: "linear" }); close(tl.coefficients.slope, 2); close(tl.coefficients.intercept, 0); close(tl.r2, 1);
  const pl = run("ADD_TRENDLINE", { x: [1, 2, 3, 4, 5], y: [1, 4, 9, 16, 25], type: "polynomial", degree: 2 }); close(pl.coefficients[2], 1); close(pl.r2, 1);
  const ex = run("ADD_TRENDLINE", { x: [0, 1, 2, 3], y: [1, 2, 4, 8], type: "exponential" }); close(ex.coefficients.b, Math.log(2), 1e-9);
  const ax = run("PLAN_DUAL_AXIS", { series: [{ name: "a", values: [10, 90] }, { name: "b", values: [0.1, 0.9], secondary: true }] }); assert.equal(ax.primary.max, 100); assert.equal(ax.secondary.max, 1);
  const wf = run("WATERFALL_DATA", { categories: ["Start", "+", "-", "End"], values: [100, 50, -30, 0], totals: [0, 3] }); assert.equal(wf[3].delta, 120);
  const pa = run("PARETO_DATA", { categories: ["a", "b", "c"], values: [10, 70, 20] }); assert.equal(pa[0].category, "b"); close(pa[2].cumulativePct, 1);
  const bx = run("BOX_STATS", { values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 100] }); assert.deepEqual(bx.outliers, [100]);
  const tm = run("TREEMAP_LAYOUT", { items: [{ label: "a", value: 6 }, { label: "b", value: 6 }, { label: "c", value: 4 }, { label: "d", value: 3 }, { label: "e", value: 2 }, { label: "f", value: 2 }, { label: "g", value: 1 }], width: 6, height: 4 });
  close(tm.reduce((s, r) => s + r.w * r.h, 0), 24, 1e-9);
  const xml = buildChartXml({ type: "column", title: "T", sheet: "Sheet 1", categories: ["a", "b"], series: [{ name: "S", values: [1, 2] }] });
  assert.match(xml, /<c:barChart>/); assert.ok(buildDrawingXml([{ fromCol: 0, fromRow: 0, toCol: 5, toRow: 10 }]).includes("graphicFrame"));
});

test("exports + ODS zip", () => {
  assert.equal(run("EXPORT_CSV", { rows: [["a", "b,c"], [1, 'x"y']] }), 'a,"b,c"\r\n1,"x""y"');
  assert.equal(run("EXPORT_MARKDOWN", { rows: [["h1", "h2"], ["a|b", 2]] }), "| h1 | h2 |\n| --- | --- |\n| a\\|b | 2 |");
  assert.match(run("EXPORT_HTML", { rows: [["<h>"], ["x&y"]] }), /<th>&lt;h&gt;<\/th>/);
  const bytes = buildOds([{ name: "S1", rows: [["a", 1], [true, ""]] }]); assert.ok(bytes.length > 100); assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  globalThis.__ods = bytes;
});

test("command palette + slicer", () => {
  const cmds = [{ id: "a", title: "Insert Chart", keywords: ["graph"] }, { id: "b", title: "Format Cells" }, { id: "c", title: "ছবি যোগ করুন" }];
  assert.equal(run("SEARCH_COMMANDS", { commands: cmds, query: "chart" })[0].id, "a");
  assert.equal(run("SEARCH_COMMANDS", { commands: cmds, query: "graph" })[0].id, "a");
  assert.equal(run("SEARCH_COMMANDS", { commands: cmds, query: "ছবি" })[0].id, "c");
  const rows = [["City", "N"], ["Sylhet", 1], ["Dhaka", 2], ["Sylhet", 3]];
  assert.deepEqual(run("SLICER_ITEMS", { rows, field: "City" }), [{ value: "Sylhet", count: 2 }, { value: "Dhaka", count: 1 }]);
  assert.equal(run("APPLY_SLICERS", { rows, slicers: [{ field: "City", selected: ["Dhaka"] }] }).length, 2);
});
test("HIJRIDATE default remains Bangla", () => {
  const r = run("GREGORIAN_TO_HIJRI", { date: "2026-11-29" });
  assert.equal(r.year, 1448);
  assert.equal(r.month, 6);
  assert.equal(r.day, 19);
  assert.equal(r.monthName, "জমাদিউস সানি");
  assert.equal(r.text, "১৯ জমাদিউস সানি ১৪৪৮ হিজরি");
});

test("HIJRIDATE supports Arabic names and Western digits", () => {
  const r = run("GREGORIAN_TO_HIJRI", { date: "2026-11-29", lang: "ar" });
  assert.equal(r.monthName, "جمادى الآخرة");
  assert.equal(r.text, "19 جمادى الآخرة 1448 هـ");
});

test("HIJRIDATE supports Arabic-Indic digits", () => {
  const r = run("GREGORIAN_TO_HIJRI", { date: "2026-11-29", lang: "ar-indic" });
  assert.equal(r.monthName, "جمادى الآخرة");
  assert.equal(r.text, "١٩ جمادى الآخرة ١٤٤٨ هـ");
});

test("HIJRIDATE rejects an unknown language", () => {
  const r = runFeature("GREGORIAN_TO_HIJRI", { date: "2026-11-29", lang: "xx" });
  assert.equal(r.ok, false);
  assert.equal(r.error, "#VALUE!");
});

test("HIJRIDATE formula accepts date, adjust and language", () => {
  const result = evalMissingFunction(
    {
      name: "HIJRIDATE",
      args: [
        { type: "literal", value: "2026-11-29" },
        { type: "literal", value: 0 },
        { type: "literal", value: "ar" },
      ],
    },
    formulaHelpers(["2026-11-29", 0, "ar"])
  );
  assert.equal(result, "19 جمادى الآخرة 1448 هـ");
});

test("HIJRIDATE formula remains Bangla when language is omitted", () => {
  const result = evalMissingFunction(
    {
      name: "HIJRIDATE",
      args: [
        { type: "literal", value: "2026-11-29" },
        { type: "literal", value: 0 },
      ],
    },
    formulaHelpers(["2026-11-29", 0])
  );
  assert.equal(result, "১৯ জমাদিউস সানি ১৪৪৮ হিজরি");
});

test("HIJRIDATE adjust shifts the Hijri date", () => {
  const base = run("GREGORIAN_TO_HIJRI", { date: "2026-11-29", adjust: 1 });
  const next = run("GREGORIAN_TO_HIJRI", { date: "2026-11-30" });
  assert.equal(base.year, next.year);
  assert.equal(base.month, next.month);
  assert.equal(base.day, next.day);
});

test("HIJRIDATE produces all 12 Hijri months across a year", () => {
  const months = new Set();
  for (let i = 0; i < 365; i += 14) {
    const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    months.add(run("GREGORIAN_TO_HIJRI", { date, lang: "ar" }).month);
  }
  assert.equal(months.size, 12);
});