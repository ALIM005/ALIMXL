import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";

const ctx = { getCell: () => "", expandRange: () => [] };
const ev = (f) => evaluateFormulaCore(f, ctx);

const CUBE = {
  CUBEKPIMEMBER: '"c","kpi",1',
  CUBEMEMBER: '"c","[Measures].[Sales]"',
  CUBEMEMBERPROPERTY: '"c","[Measures].[Sales]","caption"',
  CUBERANKEDMEMBER: '"c","set",1',
  CUBESET: '"c","{[Time].[2020]}"',
  CUBESETCOUNT: '"set"',
  CUBEVALUE: '"c"',
};

test("batch 5: all 10 names registered exactly once", () => {
  for (const n of [...Object.keys(CUBE), "RTD", "CALL", "REGISTER.ID"]) {
    assert.equal(ENGINEERING_FUNCTION_NAMES.filter((x) => x === n).length, 1, `${n} must be registered exactly once`);
  }
});

test("CUBE functions return #NAME? when no OLAP connection exists (Microsoft behaviour)", () => {
  for (const [name, args] of Object.entries(CUBE)) {
    assert.equal(ev(`=${name}(${args})`), "#NAME?", name);
  }
  assert.equal(ev('=CUBEVALUE("c","a","b","c")'), "#NAME?");
});

test("RTD returns #N/A without a real-time data server (Microsoft behaviour)", () => {
  assert.equal(ev('=RTD("mycomaddin.progid","","Server_name","Price")'), "#N/A");
});

test("CALL and REGISTER.ID are blocked with #VALUE!", () => {
  assert.equal(ev('=CALL("kernel32","GetTickCount","J")'), "#VALUE!");
  assert.equal(ev('=REGISTER.ID("kernel32","GetTickCount")'), "#VALUE!");
});

test("wrong argument counts give #VALUE!", () => {
  assert.equal(ev("=CUBEMEMBER()"), "#VALUE!");
  assert.equal(ev('=CUBESETCOUNT("a","b")'), "#VALUE!");
  assert.equal(ev('=RTD("a","b")'), "#VALUE!");
  assert.equal(ev("=REGISTER.ID()"), "#VALUE!");
});
