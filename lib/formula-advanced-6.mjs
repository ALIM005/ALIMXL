/**
 * ALIMXL Advanced Formula Module 6 (v2) - complex numbers and Bessel functions
 *
 * Excel functions: COMPLEX, IMABS, IMAGINARY, IMARGUMENT, IMCONJUGATE, IMDIV,
 * IMEXP, IMLN, IMPOWER, IMPRODUCT, IMREAL, IMSQRT, IMSUB, IMSUM,
 * BESSELI, BESSELJ
 *
 * Synchronous. Arguments arrive as single values (ranges collapse to the first
 * cell, like the other advanced modules). Errors are thrown as "#CODE!" messages;
 * formula-advanced-registry.mjs turns them into Excel error values.
 */

const NUM_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function fail(code) {
  throw new Error(code);
}

export function strictNumber(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    return value;
  }
  if (typeof value === "boolean") fail("#VALUE!");
  const text = String(value ?? "").trim();
  if (text === "") return 0;
  if (!NUM_RE.test(text)) fail("#VALUE!");
  return Number(text);
}

function parseCoefficient(text) {
  if (text === "" || text === "+") return 1;
  if (text === "-") return -1;
  if (!NUM_RE.test(text)) fail("#NUM!");
  return Number(text);
}

export function parseComplex(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    return { re: value, im: 0, suffix: null };
  }
  if (typeof value === "boolean") fail("#VALUE!");
  const text = String(value ?? "").trim();
  if (text === "") return { re: 0, im: 0, suffix: null };

  const m = text.match(/^(.*)([ij])$/);
  if (!m) {
    if (!NUM_RE.test(text)) fail("#NUM!");
    return { re: Number(text), im: 0, suffix: null };
  }

  const body = m[1];
  const suffix = m[2];
  let split = -1;
  for (let k = body.length - 1; k >= 1; k -= 1) {
    const ch = body[k];
    if ((ch === "+" || ch === "-") && !/[eE]/.test(body[k - 1])) {
      split = k;
      break;
    }
  }

  if (split === -1) return { re: 0, im: parseCoefficient(body), suffix };
  const realText = body.slice(0, split);
  if (!NUM_RE.test(realText)) fail("#NUM!");
  return { re: Number(realText), im: parseCoefficient(body.slice(split)), suffix };
}

function commonSuffix(list) {
  const found = new Set(list.map((c) => c.suffix).filter(Boolean));
  if (found.size > 1) fail("#VALUE!");
  return found.size === 1 ? [...found][0] : "i";
}

function numText(x) {
  if (Object.is(x, -0)) x = 0;
  return String(Number(x.toPrecision(15))).replace("e", "E");
}

export function format(re, im, suffix = "i") {
  if (!Number.isFinite(re) || !Number.isFinite(im)) fail("#NUM!");
  if (Object.is(re, -0)) re = 0;
  if (Object.is(im, -0)) im = 0;
  if (im === 0) return numText(re);
  const abs = Math.abs(im);
  const imagText = (abs === 1 ? "" : numText(abs)) + suffix;
  const sign = im < 0 ? "-" : "+";
  if (re === 0) return (im < 0 ? "-" : "") + imagText;
  return numText(re) + sign + imagText;
}

function mul(a, b) {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function evalComplex(args) {
  const re = strictNumber(args[0]);
  const im = strictNumber(args[1]);
  let suffix = "i";
  if (args.length === 3 && args[2] !== "" && args[2] !== undefined) {
    suffix = args[2];
    if (suffix !== "i" && suffix !== "j") fail("#VALUE!");
  }
  return format(re, im, suffix);
}

function evalImAbs(args) {
  const z = parseComplex(args[0]);
  return Math.hypot(z.re, z.im);
}

function evalImReal(args) {
  return parseComplex(args[0]).re;
}

function evalImaginary(args) {
  return parseComplex(args[0]).im;
}

function evalImArgument(args) {
  const z = parseComplex(args[0]);
  if (z.re === 0 && z.im === 0) fail("#DIV/0!");
  return Math.atan2(z.im, z.re);
}

function evalImConjugate(args) {
  const z = parseComplex(args[0]);
  return format(z.re, -z.im, z.suffix ?? "i");
}

function evalImSum(args) {
  const list = args.map(parseComplex);
  const suffix = commonSuffix(list);
  let re = 0;
  let im = 0;
  for (const z of list) {
    re += z.re;
    im += z.im;
  }
  return format(re, im, suffix);
}

function evalImSub(args) {
  const a = parseComplex(args[0]);
  const b = parseComplex(args[1]);
  const suffix = commonSuffix([a, b]);
  return format(a.re - b.re, a.im - b.im, suffix);
}

function evalImProduct(args) {
  const list = args.map(parseComplex);
  const suffix = commonSuffix(list);
  let acc = { re: 1, im: 0 };
  for (const z of list) acc = mul(acc, z);
  return format(acc.re, acc.im, suffix);
}

function evalImDiv(args) {
  const a = parseComplex(args[0]);
  const b = parseComplex(args[1]);
  const suffix = commonSuffix([a, b]);
  const d = b.re * b.re + b.im * b.im;
  if (d === 0) fail("#NUM!");
  return format((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d, suffix);
}

function evalImExp(args) {
  const z = parseComplex(args[0]);
  const m = Math.exp(z.re);
  return format(m * Math.cos(z.im), m * Math.sin(z.im), z.suffix ?? "i");
}

function evalImLn(args) {
  const z = parseComplex(args[0]);
  if (z.re === 0 && z.im === 0) fail("#NUM!");
  return format(Math.log(Math.hypot(z.re, z.im)), Math.atan2(z.im, z.re), z.suffix ?? "i");
}

function evalImSqrt(args) {
  const z = parseComplex(args[0]);
  const mod = Math.hypot(z.re, z.im);
  const re = Math.sqrt((mod + z.re) / 2);
  const im = Math.sqrt(Math.max(0, (mod - z.re) / 2));
  return format(re, z.im < 0 ? -im : im, z.suffix ?? "i");
}

function evalImPower(args) {
  const z = parseComplex(args[0]);
  const n = strictNumber(args[1]);
  const suffix = z.suffix ?? "i";
  if (z.re === 0 && z.im === 0) {
    if (n > 0) return "0";
    fail("#NUM!");
  }
  if (Number.isInteger(n) && Math.abs(n) <= 1024) {
    let result = { re: 1, im: 0 };
    let base = { re: z.re, im: z.im };
    let k = Math.abs(n);
    while (k > 0) {
      if (k & 1) result = mul(result, base);
      base = mul(base, base);
      k = Math.floor(k / 2);
    }
    if (n < 0) {
      const d = result.re * result.re + result.im * result.im;
      if (d === 0) fail("#NUM!");
      result = { re: result.re / d, im: -result.im / d };
    }
    return format(result.re, result.im, suffix);
  }
  const mod = Math.hypot(z.re, z.im);
  const theta = Math.atan2(z.im, z.re);
  const r = Math.pow(mod, n);
  return format(r * Math.cos(n * theta), r * Math.sin(n * theta), suffix);
}

function besselOrder(value) {
  const n = Math.trunc(strictNumber(value));
  if (n < 0) fail("#NUM!");
  return n;
}

function evalBesselJ(args) {
  const x = strictNumber(args[0]);
  const n = besselOrder(args[1]);
  const steps = Math.max(64, Math.ceil(2 * (Math.abs(x) + n)) + 64);
  let sum = 0;
  for (let k = 0; k < steps; k += 1) {
    const t = (2 * Math.PI * k) / steps;
    sum += Math.cos(n * t - x * Math.sin(t));
  }
  const result = sum / steps;
  return Math.abs(result) < 1e-16 ? 0 : result;
}

function evalBesselI(args) {
  const x = strictNumber(args[0]);
  const n = besselOrder(args[1]);
  const steps = Math.max(64, Math.ceil(2 * (Math.abs(x) + n)) + 64);
  let sum = 0;
  for (let k = 0; k < steps; k += 1) {
    const t = (2 * Math.PI * k) / steps;
    sum += Math.exp(x * Math.cos(t)) * Math.cos(n * t);
  }
  const result = sum / steps;
  if (!Number.isFinite(result)) fail("#NUM!");
  return result;
}

function def(name, category, description, minArgs, maxArgs, evaluate) {
  return [name, { name, category, description, minArgs, maxArgs, evaluate }];
}

export const ADVANCED_FORMULA_FUNCTIONS_6 = Object.fromEntries([
  def("COMPLEX", "Engineering", "Converts real and imaginary coefficients into a complex number.", 2, 3, evalComplex),
  def("IMABS", "Engineering", "Returns the absolute value (modulus) of a complex number.", 1, 1, evalImAbs),
  def("IMAGINARY", "Engineering", "Returns the imaginary coefficient of a complex number.", 1, 1, evalImaginary),
  def("IMARGUMENT", "Engineering", "Returns the argument theta, an angle expressed in radians.", 1, 1, evalImArgument),
  def("IMCONJUGATE", "Engineering", "Returns the complex conjugate of a complex number.", 1, 1, evalImConjugate),
  def("IMDIV", "Engineering", "Returns the quotient of two complex numbers.", 2, 2, evalImDiv),
  def("IMEXP", "Engineering", "Returns the exponential of a complex number.", 1, 1, evalImExp),
  def("IMLN", "Engineering", "Returns the natural logarithm of a complex number.", 1, 1, evalImLn),
  def("IMPOWER", "Engineering", "Returns a complex number raised to a power.", 2, 2, evalImPower),
  def("IMPRODUCT", "Engineering", "Returns the product of complex numbers.", 1, 255, evalImProduct),
  def("IMREAL", "Engineering", "Returns the real coefficient of a complex number.", 1, 1, evalImReal),
  def("IMSQRT", "Engineering", "Returns the square root of a complex number.", 1, 1, evalImSqrt),
  def("IMSUB", "Engineering", "Returns the difference of two complex numbers.", 2, 2, evalImSub),
  def("IMSUM", "Engineering", "Returns the sum of complex numbers.", 1, 255, evalImSum),
  def("BESSELI", "Engineering", "Returns the modified Bessel function In(x).", 2, 2, evalBesselI),
  def("BESSELJ", "Engineering", "Returns the Bessel function Jn(x).", 2, 2, evalBesselJ),
]);

export default ADVANCED_FORMULA_FUNCTIONS_6;
