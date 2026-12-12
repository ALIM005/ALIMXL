/**
 * ALIMXL Advanced Formula Module 11 - Batch 3 (maturity-bond, T-bill and depreciation)
 *
 * Excel functions: ACCRINTM, PRICEMAT, YIELDMAT, TBILLEQ, TBILLYIELD,
 * AMORDEGRC, AMORLINC
 *
 * Synchronous, single-value arguments. Dates may be Excel serial numbers,
 * ISO text (2008-04-01) or US text (4/1/2008). Day counts follow Excel's
 * YEARFRAC rules for basis 0 (US 30/360), 1 (actual/actual), 2 (actual/360),
 * 3 (actual/365) and 4 (European 30/360).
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
const isLeapYear = (y) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
const actual = (a, b) => Math.round((b - a) / DAY);

function days360(a, b, european = false) {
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

function yearLength(a, b) {
  const y1 = a.getUTCFullYear();
  const y2 = b.getUTCFullYear();
  const oneYearLater = new Date(Date.UTC(y1 + 1, a.getUTCMonth(), Math.min(a.getUTCDate(), lastDay(y1 + 1, a.getUTCMonth()))));
  if (b <= oneYearLater) {
    for (let y = y1; y <= y2; y += 1) {
      if (isLeapYear(y)) {
        const feb29 = new Date(Date.UTC(y, 1, 29));
        if (feb29 >= a && feb29 <= b) return 366;
      }
    }
    return 365;
  }
  let total = 0;
  let count = 0;
  for (let y = y1; y <= y2; y += 1) {
    total += isLeapYear(y) ? 366 : 365;
    count += 1;
  }
  return total / count;
}

function basisOf(value) {
  const b = value === undefined || value === "" ? 0 : Math.trunc(toNumber(value));
  if (b < 0 || b > 4) fail("#NUM!");
  return b;
}

function yearFrac(a, b, basis) {
  if (a > b) [a, b] = [b, a];
  if (basis === 0) return days360(a, b) / 360;
  if (basis === 4) return days360(a, b, true) / 360;
  const days = actual(a, b);
  if (basis === 1) return days / yearLength(a, b);
  if (basis === 2) return days / 360;
  return days / 365;
}

function evalAccrintm(args) {
  const issue = toDate(args[0]);
  const settlement = toDate(args[1]);
  const rate = toNumber(args[2]);
  const par = args.length > 3 && args[3] !== "" ? toNumber(args[3]) : 1000;
  const basis = basisOf(args[4]);
  if (rate <= 0 || par <= 0 || issue >= settlement) fail("#NUM!");
  return par * rate * yearFrac(issue, settlement, basis);
}

function maturityTerms(args) {
  const settlement = toDate(args[0]);
  const maturity = toDate(args[1]);
  const issue = toDate(args[2]);
  const rate = toNumber(args[3]);
  const x = toNumber(args[4]);
  const basis = basisOf(args[5]);
  if (rate < 0 || settlement >= maturity || issue > settlement) fail("#NUM!");
  return {
    rate,
    x,
    issMat: yearFrac(issue, maturity, basis),
    issSet: yearFrac(issue, settlement, basis),
    setMat: yearFrac(settlement, maturity, basis),
  };
}

function evalPriceMat(args) {
  const t = maturityTerms(args);
  if (t.x < 0) fail("#NUM!");
  return 100 * ((1 + t.issMat * t.rate) / (1 + t.setMat * t.x) - t.issSet * t.rate);
}

function evalYieldMat(args) {
  const t = maturityTerms(args);
  if (t.x <= 0) fail("#NUM!");
  return ((1 + t.issMat * t.rate) / (t.x / 100 + t.issSet * t.rate) - 1) / t.setMat;
}

function billDays(settlementValue, maturityValue) {
  const settlement = toDate(settlementValue);
  const maturity = toDate(maturityValue);
  if (settlement >= maturity) fail("#NUM!");
  const days = actual(settlement, maturity);
  if (days > 365) fail("#NUM!");
  return days;
}

function evalTBillEq(args) {
  const days = billDays(args[0], args[1]);
  const discount = toNumber(args[2]);
  if (discount <= 0) fail("#NUM!");
  const den = 360 - discount * days;
  if (den <= 0) fail("#NUM!");
  return (365 * discount) / den;
}

function evalTBillYield(args) {
  const days = billDays(args[0], args[1]);
  const price = toNumber(args[2]);
  if (price <= 0) fail("#NUM!");
  return ((100 - price) / price) * (360 / days);
}

function amortArgs(args) {
  const cost = toNumber(args[0]);
  const purchased = toDate(args[1]);
  const first = toDate(args[2]);
  const salvage = toNumber(args[3]);
  const period = Math.trunc(toNumber(args[4]));
  const rate = toNumber(args[5]);
  const basis = basisOf(args[6]);
  if (basis === 2) fail("#NUM!");
  if (cost <= 0 || salvage < 0 || salvage > cost || period < 0 || rate <= 0 || purchased > first) fail("#NUM!");
  return { cost, purchased, first, salvage, period, rate, basis };
}

function evalAmorDegrc(args) {
  const a = amortArgs(args);
  const life = 1 / a.rate;
  if (life > 0 && life < 1) fail("#NUM!");
  const coefficient = life < 3 ? 1 : life < 5 ? 1.5 : life <= 6 ? 2 : 2.5;
  const rate = a.rate * coefficient;
  let current = Math.round(yearFrac(a.purchased, a.first, a.basis) * rate * a.cost);
  let cost = a.cost - current;
  let rest = cost - a.salvage;
  for (let n = 0; n < a.period; n += 1) {
    current = Math.round(rate * cost);
    rest -= current;
    if (rest < 0) {
      const left = a.period - n;
      return left <= 1 ? Math.round(cost * 0.5) : 0;
    }
    cost -= current;
  }
  return current;
}

function evalAmorLinc(args) {
  const a = amortArgs(args);
  const full = a.cost * a.rate;
  const firstAmount = yearFrac(a.purchased, a.first, a.basis) * a.rate * a.cost;
  const fullPeriods = Math.floor((a.cost - a.salvage - firstAmount) / full);
  if (a.period === 0) return firstAmount;
  if (a.period <= fullPeriods) return full;
  if (a.period === fullPeriods + 1) return a.cost - a.salvage - full * fullPeriods - firstAmount;
  return 0;
}

const def = (name, category, description, minArgs, maxArgs, evaluate) => ({
  name, category, description, minArgs, maxArgs, evaluate,
});

export const ADVANCED_FORMULA_FUNCTIONS_11 = {
  ACCRINTM: def("ACCRINTM", "Financial", "Returns the accrued interest for a security that pays interest at maturity.", 3, 5, evalAccrintm),
  PRICEMAT: def("PRICEMAT", "Financial", "Returns the price per $100 face value of a security that pays interest at maturity.", 5, 6, evalPriceMat),
  YIELDMAT: def("YIELDMAT", "Financial", "Returns the annual yield of a security that pays interest at maturity.", 5, 6, evalYieldMat),
  TBILLEQ: def("TBILLEQ", "Financial", "Returns the bond-equivalent yield for a Treasury bill.", 3, 3, evalTBillEq),
  TBILLYIELD: def("TBILLYIELD", "Financial", "Returns the yield for a Treasury bill.", 3, 3, evalTBillYield),
  AMORDEGRC: def("AMORDEGRC", "Financial", "Returns the depreciation for each accounting period (French degressive system).", 6, 7, evalAmorDegrc),
  AMORLINC: def("AMORLINC", "Financial", "Returns the depreciation for each accounting period (French linear system).", 6, 7, evalAmorLinc),
};

export default ADVANCED_FORMULA_FUNCTIONS_11;
