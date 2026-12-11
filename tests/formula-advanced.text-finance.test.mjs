import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";
import { setDbcsMode } from "../lib/formula-advanced-7.mjs";

const ctx = { getCell: () => "", expandRange: () => [] };
const ev = (f) => evaluateFormulaCore(f, ctx);
const near = (got, exp, tol = 1e-9) =>
  assert.ok(typeof got === "number" && Math.abs(got - exp) < tol, `got ${got}, expected ${exp}`);

const NAMES = [
  "LEFTB", "RIGHTB", "MIDB", "LENB", "FINDB", "SEARCHB", "REPLACEB", "ASC", "DBCS", "JIS",
  "PHONETIC", "ENCODEURL", "BAHTTEXT", "TBILLPRICE", "VDB", "EUROCONVERT",
];

test("text/finance module: all 16 names registered, none give #NAME?", () => {
  for (const n of NAMES) {
    assert.ok(ENGINEERING_FUNCTION_NAMES.includes(n), `${n} not registered`);
    assert.notEqual(ev(`=${n}()`), "#NAME?", n);
  }
});

test("byte functions behave like LEFT/RIGHT/MID/LEN when DBCS is off (Excel default)", () => {
  assert.equal(ev('=LEFTB("abcdef",3)'), "abc");
  assert.equal(ev('=LEFTB("abcdef")'), "a");
  assert.equal(ev('=RIGHTB("abcdef",2)'), "ef");
  assert.equal(ev('=MIDB("abcdef",2,3)'), "bcd");
  assert.equal(ev('=LENB("abcdef")'), 6);
  assert.equal(ev('=LENB("আলিম")'), 4);
  assert.equal(ev('=FINDB("c","abcabc")'), 3);
  assert.equal(ev('=FINDB("c","abcabc",4)'), 6);
  assert.equal(ev('=FINDB("C","abc")'), "#VALUE!");
  assert.equal(ev('=SEARCHB("C?","abcabc")'), 3);
  assert.equal(ev('=SEARCHB("b*c","xabbbc")'), 3);
  assert.equal(ev('=SEARCHB("z","abc")'), "#VALUE!");
  assert.equal(ev('=REPLACEB("abcdef",2,3,"XY")'), "aXYef");
  assert.equal(ev('=LEFTB("abc",-1)'), "#VALUE!");
  assert.equal(ev('=MIDB("abc",0,1)'), "#VALUE!");
});

test("byte functions count wide characters as 2 bytes when DBCS mode is on", () => {
  setDbcsMode(true);
  try {
    assert.equal(ev('=LENB("日本語abc")'), 9);
    assert.equal(ev('=LEFTB("日本語abc",3)'), "日 ");
    assert.equal(ev('=MIDB("日本語abc",2,3)'), " 本");
    assert.equal(ev('=RIGHTB("日本語abc",4)'), " abc");
    assert.equal(ev('=FINDB("a","日本語abc")'), 7);
    assert.equal(ev('=REPLACEB("日本語abc",3,2,"X")'), "日X語abc");
  } finally {
    setDbcsMode(false);
  }
  assert.equal(ev('=LENB("日本語abc")'), 6);
});

test("ASC / DBCS / JIS / PHONETIC", () => {
  assert.equal(ev('=ASC("ＡＢＣ１２３　ｱ")'), "ABC123 ｱ");
  assert.equal(ev('=ASC("ガギ")'), "ｶﾞｷﾞ");
  assert.equal(ev('=DBCS("ABC 123")'), "ＡＢＣ　１２３");
  assert.equal(ev('=JIS("ｶﾞｷﾞ")'), "ガギ");
  assert.equal(ev('=DBCS(ASC("ＡＢＣ"))'), "ＡＢＣ");
  assert.equal(ev('=PHONETIC("abc")'), "abc");
});

test("ENCODEURL (Microsoft example)", () => {
  assert.equal(
    ev('=ENCODEURL("http://contoso.sharepoint.com/Finance/Profit and Loss Statement.xlsx")'),
    "http%3A%2F%2Fcontoso.sharepoint.com%2FFinance%2FProfit%20and%20Loss%20Statement.xlsx",
  );
  assert.equal(ev('=ENCODEURL("a-b_c.d~e")'), "a-b_c.d~e");
  assert.equal(ev('=ENCODEURL("(x)*!")'), "%28x%29%2A%21");
});

test("BAHTTEXT", () => {
  assert.equal(ev("=BAHTTEXT(0)"), "ศูนย์บาทถ้วน");
  assert.equal(ev("=BAHTTEXT(1)"), "หนึ่งบาทถ้วน");
  assert.equal(ev("=BAHTTEXT(11)"), "สิบเอ็ดบาทถ้วน");
  assert.equal(ev("=BAHTTEXT(21)"), "ยี่สิบเอ็ดบาทถ้วน");
  assert.equal(ev("=BAHTTEXT(101)"), "หนึ่งร้อยเอ็ดบาทถ้วน");
  assert.equal(ev("=BAHTTEXT(1234)"), "หนึ่งพันสองร้อยสามสิบสี่บาทถ้วน");
  assert.equal(ev("=BAHTTEXT(1000000)"), "หนึ่งล้านบาทถ้วน");
  assert.equal(ev("=BAHTTEXT(1000001)"), "หนึ่งล้านเอ็ดบาทถ้วน");
  assert.equal(ev("=BAHTTEXT(1000000000000)"), "หนึ่งล้านล้านบาทถ้วน");
  assert.equal(ev("=BAHTTEXT(0.5)"), "ห้าสิบสตางค์");
  assert.equal(ev("=BAHTTEXT(25.25)"), "ยี่สิบห้าบาทยี่สิบห้าสตางค์");
  assert.equal(ev("=BAHTTEXT(-1)"), "ลบหนึ่งบาทถ้วน");
  assert.equal(ev('=BAHTTEXT("abc")'), "#VALUE!");
});

test("TBILLPRICE (Microsoft example) and errors", () => {
  near(ev("=TBILLPRICE(DATE(2008,3,31),DATE(2008,6,1),0.09)"), 98.45, 1e-9);
  assert.equal(ev("=TBILLPRICE(DATE(2008,6,1),DATE(2008,3,31),0.09)"), "#NUM!");
  assert.equal(ev("=TBILLPRICE(DATE(2008,3,31),DATE(2008,6,1),0)"), "#NUM!");
  assert.equal(ev("=TBILLPRICE(DATE(2008,1,1),DATE(2009,6,1),0.09)"), "#NUM!");
});

test("VDB (Microsoft examples)", () => {
  near(ev("=VDB(2400,300,10*365,0,1)"), 1.32, 0.01);
  near(ev("=VDB(2400,300,10*12,0,1)"), 40, 1e-9);
  near(ev("=VDB(2400,300,10,0,1)"), 480, 1e-9);
  near(ev("=VDB(2400,300,10*12,6,18)"), 396.31, 0.01);
  near(ev("=VDB(2400,300,10*12,6,18,1.5)"), 311.81, 0.01);
  near(ev("=VDB(2400,300,10,0,0.875,1.5)"), 315, 1e-9);
  assert.equal(ev("=VDB(2400,300,10,5,3)"), "#NUM!");
  assert.equal(ev("=VDB(2400,300,0,0,1)"), "#NUM!");
  assert.equal(ev("=VDB(2400,300,10,0,11)"), "#NUM!");
});

test("EUROCONVERT", () => {
  assert.equal(ev('=EUROCONVERT(1,"DEM","EUR")'), 0.51);
  assert.equal(ev('=EUROCONVERT(1,"EUR","DEM")'), 1.96);
  assert.equal(ev('=EUROCONVERT(100,"EUR","ITL")'), 193627);
  assert.equal(ev('=EUROCONVERT(100,"eur","dem")'), 195.58);
  near(ev('=EUROCONVERT(1,"EUR","DEM",TRUE)'), 1.95583, 1e-12);
  near(ev('=EUROCONVERT(1,"FRF","DEM",TRUE,3)'), 0.152 * 1.95583, 1e-9);
  assert.equal(ev('=EUROCONVERT(1,"XXX","EUR")'), "#VALUE!");
  assert.equal(ev('=EUROCONVERT(1,"FRF","DEM",TRUE,2)'), "#NUM!");
});
