
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
const cells = { A1:{value:"Tree"},B1:{value:"Yield"},A2:{value:"Apple"},B2:{value:10},A3:{value:"Pear"},B3:{value:20},A4:{value:"Apple"},B4:{value:5}, D1:{value:"Tree"}, D2:{value:"Apple"} };
const sheet = { id: "s", name: "Sheet1", cells };
const ctx = { sheet, allSheets: [sheet], getCell: (k) => { const r = k.includes("!") ? k.split("!")[1] : k; return cells[r]?.value ?? ""; }, expandRange: () => [] };
const ev = (f) => evaluateFormulaCore(f, ctx);
test("formula-core -> missing-features bridge", () => {
  assert.equal(ev('=DSUM(A1:B4,"Yield",D1:D2)'), 15);
  assert.equal(ev('=TAKAWORDS(1500)'), "এক হাজার পাঁচ শত টাকা মাত্র");
  assert.equal(ev('=REGEXTEST("abc123","\\d+")'), true);
  assert.equal(ev('=BANGLAMONTH(8)'), "অগ্রহায়ণ");
  assert.equal(ev('=BIJOY2UNICODE("evsjv")'), "বাংলা");
  assert.equal(ev('=REGEXTEST("x","(")'), "#VALUE!");
  assert.equal(ev('=NOSUCHFUNCTION(1)'), "#NAME?");
});
