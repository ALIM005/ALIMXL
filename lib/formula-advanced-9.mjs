/**
 * ALIMXL Advanced Formula Module 9 - Batch 1 (rounding, legacy stat, binomial range)
 *
 * Excel functions: CEILING.PRECISE, FLOOR.PRECISE, ISO.CEILING, BETADIST,
 * LOGINV, BINOM.DIST.RANGE
 *
 * Synchronous, single-value arguments. Errors are thrown as "#CODE!" messages;
 * formula-advanced-registry.mjs turns them into Excel error values.
 */

import ADVANCED_FORMULA_FUNCTIONS_4 from "./formula-advanced-4.mjs";
import ADVANCED_FORMULA_FUNCTIONS_5 from "./formula-advanced-5.mjs";

function fail(code) {
  throw new Error(code);
}

function num(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    return value;
  }
  if (typeof value === "boolean") return value ? 1 : 0;
  const text = String(value ?? "").trim();
  if (text === "") return 0;
  const parsed = Number(text);
  if (!Number.isFinite(parsed)) fail("#VALUE!");
  return parsed;
}

function snap(q) {
  const r = Math.round(q);
  return Math.abs(q - r) < 1e-9 * Math.max(1, Math.abs(q)) ? r : q;
}

function clean(x) {
  return Number(x.toPrecision(15));
}

function roundToMultiple(values, direction) {
  const x = num(values[0]);
  const sig = values.length > 1 ? Math.abs(num(values[1])) : 1;
  if (sig === 0 || x === 0) return 0;
  const q = snap(x / sig);
  const n = direction === "up" ? Math.ceil(q) : Math.floor(q);
  return clean(n * sig) + 0;
}

function evalBetaDist(values) {
  const x = num(values[0]);
  const alpha = num(values[1]);
  const beta = num(values[2]);
  const lo = values.length > 3 ? num(values[3]) : 0;
  const hi = values.length > 4 ? num(values[4]) : 1;
  return ADVANCED_FORMULA_FUNCTIONS_5["BETA.DIST"].evaluate([x, alpha, beta, true, lo, hi]);
}

function evalLogInv(values) {
  const p = num(values[0]);
  const mean = num(values[1]);
  const sd = num(values[2]);
  if (sd <= 0) fail("#NUM!");
  if (!(p > 0 && p < 1)) fail("#NUM!");
  const z = ADVANCED_FORMULA_FUNCTIONS_4["NORM.S.INV"].evaluate([p]);
  if (typeof z !== "number") fail("#NUM!");
  return Math.exp(mean + sd * z);
}

function evalBinomRange(values) {
  const n = Math.trunc(num(values[0]));
  const p = num(values[1]);
  const s = Math.trunc(num(values[2]));
  const s2 = values.length > 3 && values[3] !== "" ? Math.trunc(num(values[3])) : s;
  if (n < 0 || p < 0 || p > 1) fail("#NUM!");
  if (s < 0 || s > n || s2 < s || s2 > n) fail("#NUM!");
  if (p === 0) return s === 0 ? 1 : 0;
  if (p === 1) return s2 === n ? 1 : 0;
  const ratio = Math.log(p) - Math.log(1 - p);
  let logPmf = n * Math.log(1 - p);
  let total = 0;
  for (let k = 0; k <= s2; k += 1) {
    if (k > 0) logPmf += Math.log((n - k + 1) / k) + ratio;
    if (k >= s) total += Math.exp(logPmf);
  }
  return Math.min(1, total);
}

const def = (name, minArgs, maxArgs, description, evaluate) => ({
  name, category: "Math", description, minArgs, maxArgs, evaluate,
});

export const ADVANCED_FORMULA_FUNCTIONS_9 = {
  "CEILING.PRECISE": def("CEILING.PRECISE", 1, 2, "Rounds a number up to the nearest multiple of significance, regardless of sign.", (v) => roundToMultiple(v, "up")),
  "FLOOR.PRECISE": def("FLOOR.PRECISE", 1, 2, "Rounds a number down to the nearest multiple of significance, regardless of sign.", (v) => roundToMultiple(v, "down")),
  "ISO.CEILING": def("ISO.CEILING", 1, 2, "Rounds a number up to the nearest multiple of significance, regardless of sign.", (v) => roundToMultiple(v, "up")),
  BETADIST: def("BETADIST", 3, 5, "Legacy cumulative beta distribution.", evalBetaDist),
  LOGINV: def("LOGINV", 3, 3, "Legacy inverse of the lognormal cumulative distribution.", evalLogInv),
  "BINOM.DIST.RANGE": def("BINOM.DIST.RANGE", 3, 4, "Probability of a trial result using a binomial distribution.", evalBinomRange),
};

export default ADVANCED_FORMULA_FUNCTIONS_9;
