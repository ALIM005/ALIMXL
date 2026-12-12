/**
 * ALIMXL Advanced Formula Module 12 - Batch 3b (odd first / odd last coupon bonds)
 *
 * Excel functions: ODDFPRICE, ODDFYIELD, ODDLPRICE, ODDLYIELD
 *
 * Synchronous, single-value arguments. Dates may be Excel serial numbers, ISO
 * text (2008-04-01) or US text (4/1/2008). Odd periods are measured in
 * "quasi-coupon periods" of 12/frequency months, as in the Excel/OpenFormula
 * definition. Yields are solved by bisection on the price function.
 */

const NUM_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);
const DAY = 86400000;

function fail(code) {
  throw new Error(code);
}

function toNumber(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    return value;
  }
  if (typeof value === "boolean") fail("#VALUE!");
  const text = String(value ?? "").trim();
  if (!NUM_RE.test(text)) fail("#VALUE!");
  return Number(text);
}

function toDate(value) {
  let serial;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    serial = Math.floor(value);
  } else if (typeof value === "boolean") {
    fail("#VALUE!");
  } else {
    const text = String(value ?? "").trim();
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
    const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
    if (NUM_RE.test(text)) serial = Math.floor(Number(text));
    else if (iso) serial = Math.round((Date.UTC(+iso[1], +iso[2] - 1, +iso[3]) - EXCEL_EPOCH_MS) / DAY);
    else if (us) serial = Math.round((Date.UTC(+us[3], +us[1] - 1, +us[2]) - EXCEL_EPOCH_MS) / DAY);
    else fail("#VALUE!");
  }
  if (serial < 0) fail("#NUM!");
  return new Date(EXCEL_EPOCH_MS + serial * DAY);
}

const lastDay = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const isEom = (d) => d.getUTCDate() === lastDay(d.getUTCFullYear(), d.getUTCMonth());
const actual = (a, b) => Math.round((b - a) / DAY);

function addMonths(d, n, eom) {
  const t = d.getUTCFullYear() * 12 + d.getUTCMonth() + n;
  const y = Math.floor(t / 12);
  const m = ((t % 12) + 12) % 12;
  return new Date(Date.UTC(y, m, eom ? lastDay(y, m) : Math.min(d.getUTCDate(), lastDay(y, m))));
}

function days360(a, b, european) {
  let d1 = a.getUTCDate();
  let d2 = b.getUTCDate();
  const m1 = a.getUTCMonth() + 1;
  const m2 = b.getUTCMonth() + 1;
  if (european) {
    if (d1 === 31) d1 = 30;
    if (d2 === 31) d2 = 30;
  } else {
    const aFeb = m1 === 2 && isEom(a);
    const bFeb = m2 === 2 && isEom(b);
    if (aFeb && bFeb) d2 = 30;
    if (aFeb) d1 = 30;
    if (d2 === 31 && d1 >= 30) d2 = 30;
    if (d1 === 31) d1 = 30;
  }
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 360 + (m2 - m1) * 30 + (d2 - d1);
}

function countDays(a, b, basis) {
  if (basis === 0) return days360(a, b, false);
  if (basis === 4) return days360(a, b, true);
  return actual(a, b);
}

function periodLength(start, end, frequency, basis) {
  if (basis === 1) return actual(start, end);
  if (basis === 3) return 365 / frequency;
  return 360 / frequency;
}

function frequencyOf(value) {
  const f = Math.trunc(toNumber(value));
  if (![1, 2, 4].includes(f)) fail("#NUM!");
  return f;
}

function basisOf(value) {
  const b = value === undefined || value === "" ? 0 : Math.trunc(toNumber(value));
  if (b < 0 || b > 4) fail("#NUM!");
  return b;
}

// Quasi-coupon dates around an anchor date: direction -1 goes backwards, +1 forwards.
function quasiDate(anchor, frequency, k, direction) {
  return addMonths(anchor, direction * (12 / frequency) * k, isEom(anchor));
}

// Length of [from, to] in quasi-coupon periods. Periods are anchored at `anchor`:
// direction -1 means the anchor is the latest date (periods run backwards),
// direction +1 means the anchor is the earliest date (periods run forwards).
function periodUnits(from, to, anchor, frequency, basis, direction) {
  if (to <= from) return 0;
  let total = 0;
  for (let j = 0; j < 2000; j += 1) {
    const a = quasiDate(anchor, frequency, j, direction);
    const b = quasiDate(anchor, frequency, j + 1, direction);
    const start = direction === -1 ? b : a;
    const end = direction === -1 ? a : b;
    if (direction === -1 && end <= from) break;
    if (direction === 1 && start >= to) break;
    if (end <= from || start >= to) continue;
    const lo = start > from ? start : from;
    const hi = end < to ? end : to;
    total += countDays(lo, hi, basis) / periodLength(start, end, frequency, basis);
  }
  return total;
}

function oddFirstTerms(args, withPrice) {
  const settlement = toDate(args[0]);
  const maturity = toDate(args[1]);
  const issue = toDate(args[2]);
  const first = toDate(args[3]);
  const rate = toNumber(args[4]);
  const x = toNumber(args[5]);
  const redemption = toNumber(args[6]);
  const frequency = frequencyOf(args[7]);
  const basis = basisOf(args[8]);
  if (!(maturity > first && first > settlement && settlement > issue)) fail("#NUM!");
  if (rate < 0 || redemption <= 0) fail("#NUM!");
  if (withPrice ? x < 0 : x <= 0) fail("#NUM!");
  const c = (100 * rate) / frequency;
  const dfc = periodUnits(issue, first, first, frequency, basis, -1);
  const accrued = periodUnits(issue, settlement, first, frequency, basis, -1);
  const t0 = periodUnits(settlement, first, first, frequency, basis, -1);
  let n = 0;
  while (quasiDate(first, frequency, n, 1) < maturity) n += 1;
  n += 1;
  return { x, redemption, frequency, c, dfc, accrued, t0, n };
}

function oddFirstPrice(t, yld) {
  const base = 1 + yld / t.frequency;
  let value = t.redemption / base ** (t.n - 1 + t.t0);
  for (let k = 1; k <= t.n; k += 1) {
    const coupon = k === 1 ? t.c * t.dfc : t.c;
    value += coupon / base ** (k - 1 + t.t0);
  }
  return value - t.accrued * t.c;
}

function oddLastTerms(args, withPrice) {
  const settlement = toDate(args[0]);
  const maturity = toDate(args[1]);
  const last = toDate(args[2]);
  const rate = toNumber(args[3]);
  const x = toNumber(args[4]);
  const redemption = toNumber(args[5]);
  const frequency = frequencyOf(args[6]);
  const basis = basisOf(args[7]);
  if (!(maturity > settlement && settlement > last)) fail("#NUM!");
  if (rate < 0 || redemption <= 0) fail("#NUM!");
  if (withPrice ? x < 0 : x <= 0) fail("#NUM!");
  const c = (100 * rate) / frequency;
  return {
    x,
    redemption,
    frequency,
    c,
    dc: periodUnits(last, maturity, last, frequency, basis, 1),
    dsm: periodUnits(settlement, maturity, last, frequency, basis, 1),
    accrued: periodUnits(last, settlement, last, frequency, basis, 1),
  };
}

function oddLastPrice(t, yld) {
  return (t.redemption + t.dc * t.c) / (1 + (t.dsm * yld) / t.frequency) - t.accrued * t.c;
}

function solveYield(priceOf, target, frequency) {
  let lo = -frequency + 1e-9;
  let hi = 1;
  while (priceOf(hi) > target && hi < 1e6) hi *= 2;
  if (priceOf(lo) < target) fail("#NUM!");
  for (let i = 0; i < 300; i += 1) {
    const mid = (lo + hi) / 2;
    if (priceOf(mid) > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function evalOddFPrice(args) {
  const t = oddFirstTerms(args, true);
  return oddFirstPrice(t, t.x);
}

function evalOddFYield(args) {
  const t = oddFirstTerms(args, false);
  return solveYield((y) => oddFirstPrice(t, y), t.x, t.frequency);
}

function evalOddLPrice(args) {
  const t = oddLastTerms(args, true);
  return oddLastPrice(t, t.x);
}

function evalOddLYield(args) {
  const t = oddLastTerms(args, false);
  return ((t.redemption + t.dc * t.c) / (t.x + t.accrued * t.c) - 1) * (t.frequency / t.dsm);
}

const def = (name, description, minArgs, maxArgs, evaluate) => ({
  name, category: "Financial", description, minArgs, maxArgs, evaluate,
});

export const ADVANCED_FORMULA_FUNCTIONS_12 = {
  ODDFPRICE: def("ODDFPRICE", "Returns the price per $100 face value of a security with an odd first period.", 8, 9, evalOddFPrice),
  ODDFYIELD: def("ODDFYIELD", "Returns the yield of a security with an odd first period.", 8, 9, evalOddFYield),
  ODDLPRICE: def("ODDLPRICE", "Returns the price per $100 face value of a security with an odd last period.", 7, 8, evalOddLPrice),
  ODDLYIELD: def("ODDLYIELD", "Returns the yield of a security with an odd last period.", 7, 8, evalOddLYield),
};

export default ADVANCED_FORMULA_FUNCTIONS_12;
