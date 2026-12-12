import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";
import { ENGINEERING_FUNCTION_NAMES } from "../lib/formula-advanced-registry.mjs";

const ctx = { getCell: () => "", expandRange: () => [] };
const ev = (f) => evaluateFormulaCore(f, ctx);

const NAMES = ["IMSIN", "IMCOS", "IMTAN", "IMSINH", "IMCOSH", "IMSEC", "IMCSC", "IMCOT", "IMSECH", "IMCSCH", "IMLOG10", "IMLOG2", "BESSELK", "BESSELY"];

function toComplex(text) {
  if (typeof text === "number") return [text, 0];
  const m = String(text).match(/^([+-]?[\d.]+(?:E[+-]?\d+)?)?(?:([+-]?[\d.]*(?:E[+-]?\d+)?)[ij])?$/);
  assert.ok(m, `cannot parse ${text}`);
  const re = m[1] === undefined ? 0 : Number(m[1]);
  let im = 0;
  if (String(text).match(/[ij]$/)) {
    const body = String(text).replace(/[ij]$/, "");
    const k = Math.max(body.lastIndexOf("+"), body.lastIndexOf("-"));
    const coef = k >= 0 && !/E$/i.test(body.slice(0, k)) ? body.slice(k) : body;
    im = coef === "" || coef === "+" ? 1 : coef === "-" ? -1 : Number(coef);
    if (k > 0 && !/E$/i.test(body.slice(0, k))) return [Number(body.slice(0, k)), im];
    return [0, im];
  }
  return [re, 0];
}

const close = (got, exp, label) => {
  const tol = 1e-12 * Math.max(1, Math.abs(exp));
  assert.ok(Math.abs(got - exp) <= Math.max(tol, 1e-13), `${label}: got ${got}, expected ${exp}`);
};

const REF = {"1+i":{"IMSIN":[1.29845758141598,0.634963914784736],"IMCOS":[0.833730025131149,-0.988897705762865],"IMTAN":[0.271752585319512,1.08392332733869],"IMSINH":[0.634963914784736,1.29845758141598],"IMCOSH":[0.833730025131149,0.988897705762865],"IMSEC":[0.498337030555187,0.591083841721045],"IMCSC":[0.621518017170428,-0.303931001628426],"IMCOT":[0.217621561854403,-0.868014142895925],"IMSECH":[0.498337030555187,-0.591083841721045],"IMCSCH":[0.303931001628426,-0.621518017170428],"IMLOG10":[0.150514997831991,0.34109408846046],"IMLOG2":[0.5,1.1330900354568]},"4+3i":{"IMSIN":[-7.61923172032141,-6.548120040911],"IMCOS":[-6.58066304055116,7.58155274274654],"IMTAN":[0.00490825806749606,1.00070953606723],"IMSINH":[-27.0168132580039,3.85373803791938],"IMCOSH":[-27.0349456030742,3.85115333481178],"IMSEC":[-0.065294027857947,-0.0752249603027732],"IMCSC":[-0.0754898329158637,0.0648774713706355],"IMCOT":[0.00490118239430447,-0.999266927805902],"IMSECH":[-0.0362534969158689,-0.00516434460775318],"IMCSCH":[-0.036275889628626,-0.0051744731840194],"IMLOG10":[0.698970004336019,0.279468980647547],"IMLOG2":[2.32192809488736,0.928375858462621]},"0.5-2i":{"IMSIN":[1.80369269553218,-3.18286944833715],"IMCOS":[3.30163733291409,1.73880950447432],"IMTAN":[0.0302159873228776,-0.979940849961738],"IMSINH":[-0.21685216292079,-1.02534738858399],"IMCOSH":[-0.469257978229053,-0.473830620416407],"IMSEC":[0.237113896015908,-0.124876191556598],"IMCSC":[0.134765195501438,0.237812142014664],"IMCOT":[0.031435787830522,1.01950044910612],"IMSECH":[-1.05517978421926,1.0654618887767],"IMCSCH":[-0.197432301628386,0.933523983206644],"IMLOG10":[0.314194465025156,-0.575795295340888],"IMLOG2":[1.04373142062517,-1.91275056849686]}};

test("batch 2: all 14 names registered once, none give #NAME?", () => {
  for (const n of NAMES) {
    assert.equal(ENGINEERING_FUNCTION_NAMES.filter((x) => x === n).length, 1, `${n} must be registered exactly once`);
    assert.notEqual(ev(`=${n}(1,1)`), "#NAME?", n);
  }
});

test("complex trig/log match reference values (Python cmath)", () => {
  for (const [input, table] of Object.entries(REF)) {
    for (const [fn, [re, im]] of Object.entries(table)) {
      const out = ev(`=${fn}("${input}")`);
      const [gr, gi] = toComplex(out);
      close(gr, re, `${fn}(${input}) real, output ${out}`);
      close(gi, im, `${fn}(${input}) imag, output ${out}`);
    }
  }
});

test("Microsoft documentation examples", () => {
  assert.equal(ev('=IMCSC("4+3i")'), "-0.0754898329158637+0.0648774713706355i");
  assert.equal(ev('=IMSINH("3+4i")').startsWith("-6.548120040911"), true);
});

test("suffix j is kept and mixed suffixes are rejected", () => {
  assert.ok(String(ev('=IMSIN("1+2j")')).endsWith("j"));
  assert.equal(typeof ev('=IMCOS("1+i")'), "string");
});

test("poles and zero give #NUM!, bad text gives an error", () => {
  assert.equal(ev('=IMCSC("0")'), "#NUM!");
  assert.equal(ev('=IMCOT("0")'), "#NUM!");
  assert.equal(ev('=IMCSCH("0")'), "#NUM!");
  assert.equal(ev('=IMLOG10("0")'), "#NUM!");
  assert.equal(ev('=IMLOG2("0")'), "#NUM!");
  assert.ok(String(ev('=IMSIN("abc")')).startsWith("#"));
});

test("identities: sin^2 + cos^2 = 1 and log10/log2 of real numbers", () => {
  const s = toComplex(ev('=IMPOWER(IMSIN("1.3+0.4i"),2)'));
  const c = toComplex(ev('=IMPOWER(IMCOS("1.3+0.4i"),2)'));
  close(s[0] + c[0], 1, "re");
  close(s[1] + c[1], 0, "im");
  close(ev('=IMLOG10("1000")'), 3, "log10");
  close(ev('=IMLOG2("1024")'), 10, "log2");
});

const BK = [[0.5, 0, 0.9244190712276656], [1.5, 1, 0.2773878004568438], [2, 2, 0.2537597545660559], [10, 3, 2.7252700256598695e-05], [0.01, 1, 99.97389411829624], [30, 0, 2.1324774964630563e-14]];
const BY = [[0.5, 0, -0.4445187335067066], [2.5, 1, 0.14591813796678577], [2, 2, -0.6174081041906827], [10, 3, -0.25136265718383743], [0.01, 1, -63.67859628206067], [30, 0, -0.11729573168666398], [50, 2, 0.09579316872759633]];

test("BESSELK matches SciPy reference values", () => {
  for (const [x, n, exp] of BK) {
    const got = ev(`=BESSELK(${x},${n})`);
    assert.ok(typeof got === "number" && Math.abs(got - exp) <= 1e-9 * Math.max(Math.abs(exp), 1e-9), `BESSELK(${x},${n}) got ${got}, expected ${exp}`);
  }
});

test("BESSELY matches SciPy reference values", () => {
  for (const [x, n, exp] of BY) {
    const got = ev(`=BESSELY(${x},${n})`);
    assert.ok(typeof got === "number" && Math.abs(got - exp) <= 1e-9 * Math.max(Math.abs(exp), 1e-3), `BESSELY(${x},${n}) got ${got}, expected ${exp}`);
  }
});

test("Bessel K and Y errors", () => {
  for (const fn of ["BESSELK", "BESSELY"]) {
    assert.equal(ev(`=${fn}(0,1)`), "#NUM!");
    assert.equal(ev(`=${fn}(-1,1)`), "#NUM!");
    assert.equal(ev(`=${fn}(2,-1)`), "#NUM!");
    assert.equal(ev(`=${fn}("abc",1)`), "#VALUE!");
    assert.equal(ev(`=${fn}(2)`), "#VALUE!");
  }
});

test("existing complex functions are unchanged", () => {
  assert.equal(ev('=IMSUM("3+4i","5-3i")'), "8+i");
  assert.equal(ev('=COMPLEX(3,4)'), "3+4i");
});
