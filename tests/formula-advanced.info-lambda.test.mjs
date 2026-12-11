import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore, getCellValueInSheet } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";

const cells = { A1: 1, A2: 2, A3: 3, B1: 10, B2: 20, B3: 30, C1: 1, D1: 2, C2: 3, D2: 4, A5: "hi" };
const colRow = (k) => [k.match(/[A-Z]+/)[0], Number(k.match(/\d+/)[0])];
const ctx = {
  getCell: (k) => cells[String(k).replace(/\$/g, "").split("!").pop().toUpperCase()] ?? "",
  expandRange: (r) => {
    const [a, b] = r.replace(/\$/g, "").split("!").pop().toUpperCase().split(":");
    const [c1, r1] = colRow(a);
    const [c2, r2] = colRow(b);
    const out = [];
    for (let row = r1; row <= r2; row += 1)
      for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c += 1) out.push(cells[String.fromCharCode(c) + row] ?? "");
    return out;
  },
};
const ev = (f) => evaluateFormulaCore(f, ctx);

const NAMES = [
  "AREAS", "SHEET", "CELL", "INFO", "PERCENTOF", "FILTERXML", "IMAGE", "WEBSERVICE", "GETPIVOTDATA",
  "LAMBDA", "ISOMITTED", "MAP", "REDUCE", "SCAN", "BYROW", "BYCOL", "MAKEARRAY", "TRIMRANGE", "GROUPBY", "PIVOTBY",
];

test("module 8: all 20 names registered, none give #NAME?", () => {
  for (const n of NAMES) {
    assert.ok(ENGINEERING_FUNCTION_NAMES.includes(n), `${n} not registered`);
    assert.notEqual(ev(`=${n}()`), "#NAME?", n);
  }
});

test("AREAS / CELL / INFO / PERCENTOF", () => {
  assert.equal(ev("=AREAS(A1:B3)"), 1);
  assert.equal(ev("=AREAS(5)"), "#VALUE!");
  assert.equal(ev('=CELL("address",B2)'), "$B$2");
  assert.equal(ev('=CELL("row",B2)'), 2);
  assert.equal(ev('=CELL("col",B2)'), 2);
  assert.equal(ev('=CELL("contents",A5)'), "hi");
  assert.equal(ev('=CELL("type",A5)'), "l");
  assert.equal(ev('=CELL("type",B2)'), "v");
  assert.equal(ev('=CELL("type",Z9)'), "b");
  assert.equal(ev('=CELL("bogus",B2)'), "#VALUE!");
  assert.equal(ev('=INFO("recalc")'), "Automatic");
  assert.equal(ev('=INFO("memavail")'), "#N/A");
  assert.equal(ev('=INFO("nope")'), "#VALUE!");
  assert.equal(ev("=PERCENTOF(A1:A2,A1:A3)"), 0.5);
  assert.equal(ev("=PERCENTOF(A1:A3,A1:A3)"), 1);
  assert.equal(ev("=PERCENTOF(A1,Z1:Z2)"), "#DIV/0!");
});

test("SHEET and INFO(numfile) use the workbook context", () => {
  const s1 = { name: "Sheet1", cells: { A1: { value: "=SHEET()" }, A2: { value: "=SHEET(Data!A1)" }, A3: { value: '=SHEET("Data")' }, A4: { value: '=SHEET("zz")' }, A5: { value: '=INFO("numfile")' } } };
  const s2 = { name: "Data", cells: {} };
  const all = [s1, s2];
  assert.equal(getCellValueInSheet(s1, "A1", undefined, all), 1);
  assert.equal(getCellValueInSheet(s1, "A2", undefined, all), 2);
  assert.equal(getCellValueInSheet(s1, "A3", undefined, all), 2);
  assert.equal(getCellValueInSheet(s1, "A4", undefined, all), "#N/A");
  assert.equal(getCellValueInSheet(s1, "A5", undefined, all), 2);
});

test("FILTERXML", () => {
  assert.equal(ev('=FILTERXML("<a><b>5</b><b>7</b></a>","//b")'), 5);
  assert.equal(ev('=FILTERXML("<a><b>5</b><b>7</b></a>","/a/b[2]")'), 7);
  assert.equal(ev('=FILTERXML("<a><b>1</b><b>2</b></a>","//b[last()]")'), 2);
  assert.equal(ev(`=FILTERXML("<a><b id='x'>hi &amp; bye</b></a>","//b[@id='x']")`), "hi & bye");
  assert.equal(ev(`=FILTERXML("<a><b id='x'>t</b></a>","//b/@id")`), "x");
  assert.equal(ev('=FILTERXML("<a><b>1</b></a>","//c")'), "#VALUE!");
  assert.equal(ev('=FILTERXML("<a><b>1</a>","//b")'), "#VALUE!");
});

test("IMAGE / WEBSERVICE / GETPIVOTDATA / LAMBDA / ISOMITTED (documented limits)", () => {
  assert.equal(ev('=IMAGE("https://x.com/a.png")'), "https://x.com/a.png");
  assert.equal(ev('=IMAGE("ftp://x")'), "#VALUE!");
  assert.equal(ev('=WEBSERVICE("https://x.com")'), "#VALUE!");
  assert.equal(ev('=WEBSERVICE("not a url")'), "#VALUE!");
  assert.equal(ev('=GETPIVOTDATA("Sales",A1)'), "#REF!");
  assert.equal(ev("=LAMBDA(x,x+1)"), "#CALC!");
  assert.equal(ev("=ISOMITTED(A1)"), false);
});

test("lambda family in scalar context returns the first value", () => {
  assert.equal(ev("=MAP(A1:A3,LAMBDA(x,x*2))"), 2);
  assert.equal(ev("=REDUCE(0,A1:A3,LAMBDA(a,b,a+b))"), 6);
  assert.equal(ev("=REDUCE(A1:A3,LAMBDA(a,b,a*b))"), 6);
  assert.equal(ev("=SCAN(0,A1:A3,LAMBDA(a,b,a+b))"), 1);
  assert.equal(ev("=BYROW(C1:D2,LAMBDA(r,SUM(r)))"), 3);
  assert.equal(ev("=BYCOL(C1:D2,LAMBDA(c,MAX(c)))"), 3);
  assert.equal(ev("=MAKEARRAY(2,3,LAMBDA(r,c,r*c))"), 1);
  assert.equal(ev("=MAP(A1:A3)"), "#VALUE!");
});
