import { test } from "node:test";
import assert from "node:assert/strict";
import { isSpillFunction } from "../lib/spill-functions.mjs";
import { makeSheet } from "./helpers/spill-sheet.mjs";

const cells = {
  A1: 1, A2: 2, A3: 3, B1: 10, B2: 20, B3: 30, C1: 1, D1: 2, C2: 3, D2: 4,
  A10: "Region", B10: "Sales", C10: "Qtr",
  A11: "North", B11: 10, C11: "Q1", A12: "South", B12: 20, C12: "Q1", A13: "North", B13: 30, C13: "Q2",
  A14: "East", B14: 40, C14: "Q1", A15: "South", B15: 50, C15: "Q2", A16: "North", B16: 60, C16: "Q2",
  E3: "x", F2: 5,
};
const { run } = makeSheet(cells);

test("lambda / array functions are registered as spill functions", () => {
  for (const n of ["MAP", "REDUCE", "SCAN", "BYROW", "BYCOL", "MAKEARRAY", "TRIMRANGE", "GROUPBY", "PIVOTBY"]) {
    assert.ok(isSpillFunction(n), n);
  }
});

test("MAP", () => {
  assert.deepEqual(run("=MAP(A1:A3,LAMBDA(x,x*2))"), [[2], [4], [6]]);
  assert.deepEqual(run("=MAP(A1:A3,B1:B3,LAMBDA(x,y,x+y))"), [[11], [22], [33]]);
  assert.deepEqual(run("=MAP(C1:D2,LAMBDA(v,v^2))"), [[1, 4], [9, 16]]);
  assert.deepEqual(run('=MAP(A1:A3,LAMBDA(x,IF(x>1,"big","small")))'), [["small"], ["big"], ["big"]]);
  assert.deepEqual(run("=MAP(A1:A3,LAMBDA(x,x/0))"), [["#DIV/0!"], ["#DIV/0!"], ["#DIV/0!"]]);
  assert.equal(run("=MAP(A1:A3)"), "#VALUE!");
  assert.equal(run("=MAP(A1:A3,LAMBDA(x,y,x))"), "#VALUE!");
});

test("REDUCE / SCAN", () => {
  assert.equal(run("=REDUCE(0,A1:A3,LAMBDA(a,b,a+b))"), 6);
  assert.equal(run("=REDUCE(A1:A3,LAMBDA(a,b,a*b))"), 6);
  assert.deepEqual(run("=SCAN(0,A1:A3,LAMBDA(a,b,a+b))"), [[1], [3], [6]]);
  assert.deepEqual(run("=SCAN(A1:A3,LAMBDA(a,b,a*b))"), [[1], [2], [6]]);
});

test("BYROW / BYCOL / MAKEARRAY", () => {
  assert.deepEqual(run("=BYROW(C1:D2,LAMBDA(r,SUM(r)))"), [[3], [7]]);
  assert.deepEqual(run("=BYCOL(C1:D2,LAMBDA(c,MAX(c)))"), [[3, 4]]);
  assert.deepEqual(run("=MAKEARRAY(2,3,LAMBDA(r,c,r*c))"), [[1, 2, 3], [2, 4, 6]]);
  assert.equal(run("=MAKEARRAY(0,3,LAMBDA(r,c,r))"), "#VALUE!");
});

test("TRIMRANGE", () => {
  assert.deepEqual(run("=TRIMRANGE(E1:G3)"), [["", 5], ["x", ""]]);
  assert.deepEqual(run("=TRIMRANGE(E1:G3,1,1)"), [["", 5, ""], ["x", "", ""]]);
  assert.equal(run("=TRIMRANGE(G1:G3)"), "#CALC!");
});

test("GROUPBY", () => {
  assert.deepEqual(run("=GROUPBY(A11:A16,B11:B16,SUM)"), [["East", 40], ["North", 100], ["South", 70], ["Total", 210]]);
  assert.deepEqual(run("=GROUPBY(A10:A16,B10:B16,SUM)"), [["Region", "Sales"], ["East", 40], ["North", 100], ["South", 70], ["Total", 210]]);
  assert.deepEqual(run("=GROUPBY(A11:A16,B11:B16,COUNT,0,0,0)"), [["North", 3], ["South", 2], ["East", 1]]);
  const top = run("=GROUPBY(A11:A16,B11:B16,AVERAGE,0,-1,-2)");
  assert.deepEqual(top.map((r) => r[0]), ["Total", "East", "South", "North"]);
  assert.equal(top[0][1], 35);
  const pct = run("=GROUPBY(A11:A16,B11:B16,PERCENTOF,0,0)");
  assert.ok(Math.abs(pct[1][1] - 100 / 210) < 1e-12);
  assert.equal(run("=GROUPBY(A11:A16,B11:B16,FOO)"), "#VALUE!");
});

test("PIVOTBY", () => {
  const expected = [["", "Q1", "Q2", "Total"], ["East", 40, "", 40], ["North", 10, 90, 100], ["South", 20, 50, 70], ["Total", 70, 140, 210]];
  assert.deepEqual(run("=PIVOTBY(A11:A16,C11:C16,B11:B16,SUM)"), expected);
  assert.deepEqual(run("=PIVOTBY(A10:A16,C10:C16,B10:B16,SUM)")[0], ["Region", "Q1", "Q2", "Total"]);
});

test("page serialization form: bare names arrive as NAME() and operators are parenthesised", () => {
  assert.deepEqual(run("=MAP(A1:A3,LAMBDA(X(),(X()*2)))"), [[2], [4], [6]]);
  assert.deepEqual(run("=MAP(A1:A3,B1:B3,LAMBDA(X(),Y(),(X()+Y())))"), [[11], [22], [33]]);
  assert.equal(run("=REDUCE(0,A1:A3,LAMBDA(A(),B(),(A()+B())))"), 6);
  assert.deepEqual(run("=BYROW(C1:D2,LAMBDA(R(),SUM(R())))"), [[3], [7]]);
  assert.deepEqual(run("=MAKEARRAY(2,2,LAMBDA(R(),C(),(R()+C())))"), [[2, 3], [3, 4]]);
  assert.deepEqual(run("=GROUPBY(A11:A16,B11:B16,SUM())"), [["East", 40], ["North", 100], ["South", 70], ["Total", 210]]);
  assert.deepEqual(run("=PIVOTBY(A11:A16,C11:C16,B11:B16,SUM())")[4], ["Total", 70, 140, 210]);
});
