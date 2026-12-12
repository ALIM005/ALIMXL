/**
 * ALIMXL Advanced Formula Module 10 - Batch 2 (complex trig/log and Bessel K, Y)
 *
 * Excel functions: IMSIN, IMCOS, IMTAN, IMSINH, IMCOSH, IMSEC, IMCSC, IMCOT,
 * IMSECH, IMCSCH, IMLOG10, IMLOG2, BESSELK, BESSELY
 * (IMSIN etc. are listed in the Excel function reference; only the ones that
 * were missing from the engine are added here.)
 *
 * Synchronous. Complex text parsing and formatting come from module 6 so the
 * output looks the same as IMSUM, IMEXP and the other IM* functions.
 */

import { parseComplex, format, strictNumber } from "./formula-advanced-6.mjs";

function fail(code) {
  throw new Error(code);
}

const cplx = (re, im) => ({ re, im });

function divide(a, b) {
  const d = b.re * b.re + b.im * b.im;
  if (d === 0) fail("#NUM!");
  return cplx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}

const sinC = (z) => cplx(Math.sin(z.re) * Math.cosh(z.im), Math.cos(z.re) * Math.sinh(z.im));
const cosC = (z) => cplx(Math.cos(z.re) * Math.cosh(z.im), -Math.sin(z.re) * Math.sinh(z.im));
const sinhC = (z) => cplx(Math.sinh(z.re) * Math.cos(z.im), Math.cosh(z.re) * Math.sin(z.im));
const coshC = (z) => cplx(Math.cosh(z.re) * Math.cos(z.im), Math.sinh(z.re) * Math.sin(z.im));
const ONE = cplx(1, 0);

function lnC(z) {
  if (z.re === 0 && z.im === 0) fail("#NUM!");
  return cplx(Math.log(Math.hypot(z.re, z.im)), Math.atan2(z.im, z.re));
}

function wrap(fn) {
  return (args) => {
    const z = parseComplex(args[0]);
    const out = fn(z);
    return format(out.re, out.im, z.suffix ?? "i");
  };
}

const COMPLEX_FUNCTIONS = {
  IMSIN: ["Returns the sine of a complex number.", wrap(sinC)],
  IMCOS: ["Returns the cosine of a complex number.", wrap(cosC)],
  IMTAN: ["Returns the tangent of a complex number.", wrap((z) => divide(sinC(z), cosC(z)))],
  IMSINH: ["Returns the hyperbolic sine of a complex number.", wrap(sinhC)],
  IMCOSH: ["Returns the hyperbolic cosine of a complex number.", wrap(coshC)],
  IMSEC: ["Returns the secant of a complex number.", wrap((z) => divide(ONE, cosC(z)))],
  IMCSC: ["Returns the cosecant of a complex number.", wrap((z) => divide(ONE, sinC(z)))],
  IMCOT: ["Returns the cotangent of a complex number.", wrap((z) => divide(cosC(z), sinC(z)))],
  IMSECH: ["Returns the hyperbolic secant of a complex number.", wrap((z) => divide(ONE, coshC(z)))],
  IMCSCH: ["Returns the hyperbolic cosecant of a complex number.", wrap((z) => divide(ONE, sinhC(z)))],
  IMLOG10: ["Returns the base-10 logarithm of a complex number.", wrap((z) => { const l = lnC(z); return cplx(l.re / Math.LN10, l.im / Math.LN10); })],
  IMLOG2: ["Returns the base-2 logarithm of a complex number.", wrap((z) => { const l = lnC(z); return cplx(l.re / Math.LN2, l.im / Math.LN2); })],
};

// 16-point Gauss-Legendre nodes, computed once.
const GL_N = 16;
const GL_X = [];
const GL_W = [];
(() => {
  for (let i = 0; i < GL_N; i += 1) {
    let x = Math.cos((Math.PI * (i + 0.75)) / (GL_N + 0.5));
    let dp = 1;
    for (let iter = 0; iter < 100; iter += 1) {
      let p0 = 1;
      let p1 = x;
      for (let k = 2; k <= GL_N; k += 1) {
        const p2 = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      dp = (GL_N * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / dp;
      x -= dx;
      if (Math.abs(dx) < 1e-15) break;
    }
    GL_X.push(x);
    GL_W.push(2 / ((1 - x * x) * dp * dp));
  }
})();

function integrate(f, a, b, panels) {
  const h = (b - a) / panels;
  let total = 0;
  for (let p = 0; p < panels; p += 1) {
    const mid = a + (p + 0.5) * h;
    let sum = 0;
    for (let i = 0; i < GL_N; i += 1) sum += GL_W[i] * f(mid + (h / 2) * GL_X[i]);
    total += sum * (h / 2);
  }
  return total;
}

function besselArgs(args) {
  const x = strictNumber(args[0]);
  const n = Math.trunc(strictNumber(args[1]));
  if (n < 0 || x <= 0) fail("#NUM!");
  return { x, n };
}

// Upper limit where exp(-x*sinh(t) + n*t) is negligible.
function tailLimit(x, n) {
  let t = 1;
  while (x * Math.sinh(t) - n * t < 745 && t < 60) t += 0.5;
  return t;
}

function evalBesselK(args) {
  const { x, n } = besselArgs(args);
  let t = 1;
  while (x * Math.cosh(t) - n * t < 745 && t < 60) t += 0.5;
  const f = (s) => 0.5 * (Math.exp(n * s - x * Math.cosh(s)) + Math.exp(-n * s - x * Math.cosh(s)));
  const result = integrate(f, 0, t, Math.max(8, Math.ceil(t * 4)));
  if (!Number.isFinite(result)) fail("#NUM!");
  return result;
}

function evalBesselY(args) {
  const { x, n } = besselArgs(args);
  const sign = n % 2 === 0 ? 1 : -1;
  const panelsA = Math.ceil(((x + n) * Math.PI) / 12) + 2;
  const a = integrate((th) => Math.sin(x * Math.sin(th) - n * th), 0, Math.PI, panelsA) / Math.PI;
  const t = tailLimit(x, n);
  const b = integrate(
    (s) => (Math.exp(n * s) + sign * Math.exp(-n * s)) * Math.exp(-x * Math.sinh(s)),
    0,
    t,
    Math.max(8, Math.ceil(t * 4)),
  ) / Math.PI;
  const result = a - b;
  if (!Number.isFinite(result)) fail("#NUM!");
  return result;
}

function def(name, category, description, minArgs, maxArgs, evaluate) {
  return [name, { name, category, description, minArgs, maxArgs, evaluate }];
}

export const ADVANCED_FORMULA_FUNCTIONS_10 = Object.fromEntries([
  ...Object.entries(COMPLEX_FUNCTIONS).map(([name, [description, evaluate]]) =>
    def(name, "Engineering", description, 1, 1, evaluate)),
  def("BESSELK", "Engineering", "Returns the modified Bessel function Kn(x).", 2, 2, evalBesselK),
  def("BESSELY", "Engineering", "Returns the Bessel function Yn(x).", 2, 2, evalBesselY),
]);

export default ADVANCED_FORMULA_FUNCTIONS_10;
