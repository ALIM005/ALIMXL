/**
 * ALIMXL — Missing Features Engine (একটিমাত্র ফাইল)
 *
 * page.tsx = ম্যানেজার, এই ফাইল = সেক্রেটারি/কর্মচারী।
 * ব্যবহার:  import { runFeature } from "./missing-features.mjs";
 * শিট-ফর্মুলা: formula-core.mjs → evalMissingFunction, spill-functions.mjs → evaluateMissingSpill
 *
 * সূচিপত্র (এই ফাইলে সেকশনগুলো যে ক্রমে আছে) নিচে "SECTION:" দিয়ে খুঁজুন।
 * প্রতিটি সেকশন নিজস্ব scope-এ চলে, তাই নামের সংঘর্ষ হয় না।
 */
import { createArrayResult } from "./spill-engine.mjs";

// ======================================================================
// SECTION: core/helpers.mjs
// ======================================================================
const M_core_helpers = (() => {

  // Shared helpers. Errors are thrown as Error("#CODE!") so lib/formula-registry can map them to Excel errors.
  const fail = (code = "#VALUE!") => { throw new Error(code); };
  const isNum = (v) => typeof v === "number" && Number.isFinite(v);
  const toNum = (v) => {
    if (isNum(v)) return v;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v.trim().replace(/,/g, ""));
      if (Number.isFinite(n)) return n;
    }
    return fail("#VALUE!");
  };
  const toText = (v) => (v === null || v === undefined ? "" : String(v));
  const matrix = (a) => (Array.isArray(a) ? (Array.isArray(a[0]) ? a : [a]) : [[a]]);
  const colLetter = (n) => { let s = ""; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
  const unique = (arr) => [...new Set(arr)];
  const escXml = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const headerIndex = (headers, field) => {
    if (typeof field === "number" || (typeof field === "string" && field.trim() !== "" && Number.isFinite(Number(field)))) {
      const i = Math.trunc(Number(field)) - 1; // Excel: 1-based
      return i >= 0 && i < headers.length ? i : fail("#VALUE!");
    }
    const i = headers.findIndex((h) => String(h).trim().toLowerCase() === String(field).trim().toLowerCase());
    return i >= 0 ? i : fail("#VALUE!");
  };
  const toDate = (v) => {
    if (v instanceof Date) { if (Number.isNaN(v.getTime())) fail("#VALUE!"); return new Date(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate())); }
    const fromSerial = (n) => { if (!Number.isFinite(n) || n < 0 || n > 2958465) fail("#NUM!"); return new Date(Date.UTC(1899, 11, 30) + Math.trunc(n) * 86400000); }; // Excel serial
    if (typeof v === "number") return fromSerial(v);
    const s = String(v ?? "").trim();
    if (/^-?\d+(\.\d+)?$/.test(s)) return fromSerial(Number(s));
    const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/); // timezone-independent
    if (iso) { const d = new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3])); if (d.getUTCMonth() !== +iso[2] - 1) fail("#VALUE!"); return d; }
    const d = new Date(s); if (Number.isNaN(d.getTime())) fail("#VALUE!");
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  };
  const serial = (d) => Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(1899, 11, 30)) / 86400000);
  return { fail, isNum, toNum, toText, matrix, colLetter, unique, escXml, headerIndex, toDate, serial };
})();

// ======================================================================
// SECTION: bangla-calendar.mjs
// ======================================================================
const M_bangla_calendar = (() => {
  const { fail, toDate } = M_core_helpers;
  const BN_MONTHS = ["বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"];
  const BN_DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
  const BN_SEASONS = ["গ্রীষ্ম", "গ্রীষ্ম", "বর্ষা", "বর্ষা", "শরৎ", "শরৎ", "হেমন্ত", "হেমন্ত", "শীত", "শীত", "বসন্ত", "বসন্ত"];
  const DIG = "০১২৩৪৫৬৭৮৯";
  const bnNum = (n) => String(n).replace(/\d/g, (d) => DIG[+d]);
  const isLeap = (y) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const monthLengths = (leapGregorianYear) => [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, leapGregorianYear ? 30 : 29, 30]; // Bangladesh revised calendar (2019): Boishakh-Ashwin 31, Falgun 29/30
  function gregorianToBangla(date) {
    const d = toDate(date); const gy = d.getUTCFullYear();
    const startYear = d >= new Date(Date.UTC(gy, 3, 14)) ? gy : gy - 1;
    const start = new Date(Date.UTC(startYear, 3, 14));
    let rem = Math.round((d - start) / 86400000); const lens = monthLengths(isLeap(startYear + 1));
    let m = 0; while (rem >= lens[m]) { rem -= lens[m]; m++; }
    const year = startYear - 593;
    return { year, month: m + 1, day: rem + 1, monthName: BN_MONTHS[m], season: BN_SEASONS[m], weekday: BN_DAYS[d.getUTCDay()], text: `${bnNum(rem + 1)} ${BN_MONTHS[m]} ${bnNum(year)} বঙ্গাব্দ` };
  }
  function banglaToGregorian(year, month, day) {
    const y = Math.trunc(Number(year)), m = Math.trunc(Number(month)), dd = Math.trunc(Number(day));
    if (![y, m, dd].every(Number.isFinite) || m < 1 || m > 12 || dd < 1) fail("#NUM!");
    const startYear = y + 593; const lens = monthLengths(isLeap(startYear + 1)); if (dd > lens[m - 1]) fail("#NUM!");
    let off = dd - 1; for (let i = 0; i < m - 1; i++) off += lens[i];
    return new Date(Date.UTC(startYear, 3, 14 + off));
  }
  // Hijri via ICU "islamic-umalqura" (Saudi Umm al-Qura); adjust = +/- days to follow local moon sighting.
  // lang: "bn" (default, Bangla names/digits) | "ar" (Arabic names, Western digits) | "ar-indic" (Arabic names, Arabic-Indic digits)
  const HIJRI_NAMES = {
    bn: ["মুহাররম", "সফর", "রবিউল আউয়াল", "রবিউস সানি", "জমাদিউল আউয়াল", "জমাদিউস সানি", "রজব", "শা'বান", "রমজান", "শাওয়াল", "জিলকদ", "জিলহজ"],
    ar: ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"],
  };
  const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
  const arNum = (n) => String(n).replace(/\d/g, (d) => ARABIC_INDIC[+d]);
  function gregorianToHijri(date, adjust = 0, lang = "bn") {
    const code = lang === undefined || lang === null || lang === "" ? "bn" : String(lang).trim().toLowerCase();
    if (code !== "bn" && code !== "ar" && code !== "ar-indic") fail("#VALUE!");
    const d = toDate(date); d.setUTCDate(d.getUTCDate() + Math.trunc(Number(adjust) || 0));
    let parts;
    try { parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }).formatToParts(d); }
    catch { return fail("#VALUE!"); }
    const g = (t) => Number(parts.find((p) => p.type === t)?.value.replace(/\D/g, ""));
    const year = g("year"), month = g("month"), day = g("day");
    if (![year, month, day].every(Number.isFinite)) fail("#VALUE!");
    const monthName = (code === "bn" ? HIJRI_NAMES.bn : HIJRI_NAMES.ar)[month - 1];
    const text = code === "bn" ? `${bnNum(day)} ${monthName} ${bnNum(year)} হিজরি`
      : code === "ar-indic" ? `${arNum(day)} ${monthName} ${arNum(year)} هـ`
        : `${day} ${monthName} ${year} هـ`;
    return { year, month, day, monthName, text };
  }
  const BANGLA_MONTH_NAME = (n) => { const i = Math.trunc(Number(n)); if (!(i >= 1 && i <= 12)) fail("#NUM!"); return BN_MONTHS[i - 1]; };
  const BANGLA_WEEKDAY = (date) => BN_DAYS[toDate(date).getUTCDay()];
  const actions = {
    BANGLA_MONTH_NAME: ({ month }) => BANGLA_MONTH_NAME(month),
    BANGLA_WEEKDAY: ({ date }) => BANGLA_WEEKDAY(date),
    GREGORIAN_TO_BANGLA: ({ date }) => gregorianToBangla(date),
    BANGLA_TO_GREGORIAN: ({ year, month, day }) => banglaToGregorian(year, month, day).toISOString().slice(0, 10),
    GREGORIAN_TO_HIJRI: ({ date, adjust, lang }) => gregorianToHijri(date, adjust, lang),
  };
  return { BN_MONTHS, BN_DAYS, BN_SEASONS, bnNum, gregorianToBangla, banglaToGregorian, gregorianToHijri, BANGLA_MONTH_NAME, BANGLA_WEEKDAY, actions };
})();

// ======================================================================
// SECTION: bangla-text.mjs
// ======================================================================
const M_bangla_text = (() => {
  const { toText } = M_core_helpers;
  // Bijoy (ANSI) -> Unicode. Covers consonants, vowels, kars, digits, ya/ra-phala and pre-base kar reordering.
  // NOT covered: the full set of Bijoy conjunct (juktakkhar) glyphs; check output of conjunct-heavy text manually.
  const MAP = {
    A: "অ", B: "ই", C: "ঈ", D: "উ", E: "ঊ", F: "ঋ", G: "এ", H: "ঐ", I: "ও", J: "ঔ",
    K: "ক", L: "খ", M: "গ", N: "ঘ", O: "ঙ", P: "চ", Q: "ছ", R: "জ", S: "ঝ", T: "ঞ", U: "ট", V: "ঠ", W: "ড", X: "ঢ", Y: "ণ", Z: "ত", "_": "থ", "`": "দ",
    a: "ধ", b: "ন", c: "প", d: "ফ", e: "ব", f: "ভ", g: "ম", h: "য", i: "র", j: "ল", k: "শ", l: "ষ", m: "স", n: "হ", o: "ড়", p: "ঢ়", q: "য়", r: "ৎ", s: "ং", t: "ঃ", u: "ঁ",
    v: "া", x: "ী", y: "ু", z: "ু", "~": "ূ", "\u201e": "ূ", "\u2026": "ৃ", "\u0160": "ৗ", "|": "।", "\u00a8": "্য", "\u00aa": "্র", "\u00ab": "্র",
    0: "০", 1: "১", 2: "২", 3: "৩", 4: "৪", 5: "৫", 6: "৬", 7: "৭", 8: "৮", 9: "৯",
  };
  const PRE = { w: "ি", "\u2021": "ে", "\u2030": "ৈ" };
  const CONS = new Set("KLMNOPQRSTUVWXYZ_`abcdefghijklmnopq".split(""));
  const ASCII_BN = new Set(Object.keys(MAP).concat(Object.keys(PRE)));
  function bijoyToUnicode(input) {
    const s = toText(input); let out = "";
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (PRE[ch]) {
        if (i + 1 < s.length && CONS.has(s[i + 1])) {
          let cluster = MAP[s[i + 1]]; i++;
          while (i + 1 < s.length && (s[i + 1] === "\u00a8" || s[i + 1] === "\u00aa" || s[i + 1] === "\u00ab")) { cluster += MAP[s[i + 1]]; i++; }
          let kar = PRE[ch];
          if (ch === "\u2021" && s[i + 1] === "v") { kar = "ো"; i++; }
          else if (ch === "\u2021" && s[i + 1] === "\u0160") { kar = "ৌ"; i++; }
          out += cluster + kar;
        } else out += PRE[ch];
        continue;
      }
      out += MAP[ch] ?? ch;
    }
    return out.replace(/অা/g, "আ");
  }
  const looksLikeBijoy = (t) => { const s = toText(t); if (/[\u0980-\u09FF]/.test(s)) return false; let n = 0, k = 0; for (const c of s) { if (/\S/.test(c)) { k++; if (ASCII_BN.has(c)) n++; } } return k > 0 && n / k > 0.8; };
  const actions = {
    BIJOY_TO_UNICODE: ({ text }) => bijoyToUnicode(text),
    BANGLA_DIGITS: ({ text }) => toText(text).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]),
    ENGLISH_DIGITS: ({ text }) => toText(text).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))),
  };
  return { bijoyToUnicode, looksLikeBijoy, actions };
})();

// ======================================================================
// SECTION: chart-secondary-axis.mjs
// ======================================================================
const M_chart_secondary_axis = (() => {
  const { fail } = M_core_helpers;
  function niceScale(min, max, ticks = 5) {
    if (!Number.isFinite(min) || !Number.isFinite(max)) fail("#VALUE!");
    if (min === max) { if (min === 0) return { min: 0, max: 1, step: 0.2 }; min = Math.min(min, 0); max = Math.max(max, 0); }
    const raw = (max - min) / ticks; const mag = 10 ** Math.floor(Math.log10(raw)); const f = raw / mag;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
    return { min: Math.floor(min / step) * step, max: Math.ceil(max / step) * step, step };
  }
  // series: [{ name, values:number[], secondary?:boolean }] -> separate nice scales for primary and secondary axes
  function planDualAxis(series, { zeroBased = true } = {}) {
    const range = (list) => { const v = list.flatMap((s) => s.values).filter(Number.isFinite); if (!v.length) return null; let lo = Math.min(...v), hi = Math.max(...v); if (zeroBased) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } return niceScale(lo, hi); };
    const primary = series.filter((s) => !s.secondary), secondary = series.filter((s) => s.secondary);
    return { primary: range(primary), secondary: range(secondary), hasSecondary: secondary.length > 0 };
  }
  const actions = { PLAN_DUAL_AXIS: ({ series, zeroBased }) => planDualAxis(series, { zeroBased }), NICE_SCALE: ({ min, max, ticks }) => niceScale(min, max, ticks) };
  return { niceScale, planDualAxis, actions };
})();

// ======================================================================
// SECTION: chart-special-types.mjs
// ======================================================================
const M_chart_special_types = (() => {
  const { fail, toNum } = M_core_helpers;
  // A "total" point uses its own value when non-zero (e.g. opening balance, and then becomes the running total); a zero/blank total is computed from the running sum.
  function waterfall(categories, values, totalIdx = []) {
    let run = 0;
    return categories.map((c, i) => {
      const v = toNum(values[i] === "" || values[i] == null ? 0 : values[i]);
      if (totalIdx.includes(i)) { if (v !== 0) run = v; return { category: c, delta: run, start: 0, end: run, kind: "total" }; }
      const start = run; run += v; return { category: c, delta: v, start, end: run, kind: v >= 0 ? "increase" : "decrease" };
    });
  }
  const funnel = (stages, values) => { const v = values.map(toNum); const top = v[0] || 0; return stages.map((s, i) => ({ stage: s, value: v[i], pctOfTop: top ? v[i] / top : 0, pctOfPrev: i && v[i - 1] ? v[i] / v[i - 1] : 1 })); };
  function pareto(categories, values) {
    const rows = categories.map((c, i) => ({ category: c, value: toNum(values[i]) })).sort((a, b) => b.value - a.value); const total = rows.reduce((s, r) => s + r.value, 0); let run = 0;
    return rows.map((r) => { run += r.value; return { ...r, cumulative: run, cumulativePct: total ? run / total : 0 }; });
  }
  const quantile = (sorted, p, inclusive) => {
    const n = sorted.length; const pos = inclusive ? (n - 1) * p : (n + 1) * p - 1;
    if (pos <= 0) return sorted[0]; if (pos >= n - 1) return sorted[n - 1]; const lo = Math.floor(pos); return sorted[lo] + (sorted[lo + 1] - sorted[lo]) * (pos - lo);
  };
  function boxStats(values, { inclusive = false } = {}) {
    const v = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b); if (v.length < 2) fail("#NUM!");
    const q1 = quantile(v, 0.25, inclusive), q2 = quantile(v, 0.5, inclusive), q3 = quantile(v, 0.75, inclusive), iqr = q3 - q1;
    const loF = q1 - 1.5 * iqr, hiF = q3 + 1.5 * iqr; const inside = v.filter((x) => x >= loF && x <= hiF);
    return { q1, median: q2, q3, iqr, mean: v.reduce((a, b) => a + b, 0) / v.length, lowerWhisker: inside[0], upperWhisker: inside.at(-1), outliers: v.filter((x) => x < loF || x > hiF) };
  }
  // Squarified treemap. items:[{label,value}] -> rects inside {w,h}
  function treemap(items, w = 1, h = 1) {
    const list = items.map((i) => ({ ...i, value: toNum(i.value) })).filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
    const total = list.reduce((s, i) => s + i.value, 0); if (!total) return []; const scale = (w * h) / total; const out = [];
    let x = 0, y = 0, W = w, H = h, row = [];
    const worst = (r, side) => { const s = r.reduce((a, i) => a + i.area, 0); const mx = Math.max(...r.map((i) => i.area)), mn = Math.min(...r.map((i) => i.area)); return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn)); };
    const layout = (r) => {
      const s = r.reduce((a, i) => a + i.area, 0);
      if (W >= H) { const rw = s / H; let yy = y; for (const i of r) { const hh = i.area / rw; out.push({ label: i.label, value: i.value, x, y: yy, w: rw, h: hh }); yy += hh; } x += rw; W -= rw; }
      else { const rh = s / W; let xx = x; for (const i of r) { const ww = i.area / rh; out.push({ label: i.label, value: i.value, x: xx, y, w: ww, h: rh }); xx += ww; } y += rh; H -= rh; }
    };
    for (const it of list.map((i) => ({ ...i, area: i.value * scale }))) {
      const side = Math.min(W, H); if (row.length && worst([...row, it], side) > worst(row, side)) { layout(row); row = []; } row.push(it);
    }
    if (row.length) layout(row); return out;
  }
  const actions = {
    WATERFALL_DATA: ({ categories, values, totals }) => waterfall(categories, values, totals),
    FUNNEL_DATA: ({ stages, values }) => funnel(stages, values),
    PARETO_DATA: ({ categories, values }) => pareto(categories, values),
    BOX_STATS: ({ values, inclusive }) => boxStats(values, { inclusive }),
    TREEMAP_LAYOUT: ({ items, width, height }) => treemap(items, width, height),
  };
  return { waterfall, funnel, pareto, boxStats, treemap, actions };
})();

// ======================================================================
// SECTION: chart-trendline.mjs
// ======================================================================
const M_chart_trendline = (() => {
  const { fail, toNum } = M_core_helpers;
  function solve(A, b) {
    const n = b.length; const M = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
      if (Math.abs(M[p][i]) < 1e-14) fail("#NUM!");
      [M[i], M[p]] = [M[p], M[i]];
      for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  function polyFit(xs, ys, deg) {
    const m = deg + 1; const A = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => xs.reduce((s, x) => s + x ** (i + j), 0)));
    const b = Array.from({ length: m }, (_, i) => xs.reduce((s, x, k) => s + ys[k] * x ** i, 0)); return solve(A, b); // c0..cdeg
  }
  const r2 = (ys, pred) => { const mu = ys.reduce((a, b) => a + b, 0) / ys.length; const st = ys.reduce((s, y) => s + (y - mu) ** 2, 0); const se = ys.reduce((s, y, i) => s + (y - pred[i]) ** 2, 0); return st === 0 ? 1 : 1 - se / st; };
  const fmt = (n) => Number(n.toPrecision(6)).toString();
  function trendline(xRaw, yRaw, { type = "linear", degree = 2, period = 2 } = {}) {
    const xs = xRaw.map(toNum), ys = yRaw.map(toNum); if (xs.length !== ys.length || xs.length < 2) fail("#VALUE!");
    let predict, equation, coefficients;
    switch (type) {
      case "linear": { const [a, b] = polyFit(xs, ys, 1); coefficients = { intercept: a, slope: b }; predict = (x) => a + b * x; equation = `y = ${fmt(b)}x ${a < 0 ? "-" : "+"} ${fmt(Math.abs(a))}`; break; }
      case "polynomial": { if (!(degree >= 2 && degree <= 6) || xs.length <= degree) fail("#NUM!"); const c = polyFit(xs, ys, degree); coefficients = c; predict = (x) => c.reduce((s, ci, i) => s + ci * x ** i, 0); equation = "y = " + c.map((ci, i) => `${fmt(ci)}${i ? "x^" + i : ""}`).reverse().join(" + "); break; }
      case "exponential": { if (ys.some((y) => y <= 0)) fail("#NUM!"); const [a, b] = polyFit(xs, ys.map(Math.log), 1); coefficients = { a: Math.exp(a), b }; predict = (x) => Math.exp(a + b * x); equation = `y = ${fmt(Math.exp(a))}e^(${fmt(b)}x)`; break; }
      case "logarithmic": { if (xs.some((x) => x <= 0)) fail("#NUM!"); const [a, b] = polyFit(xs.map(Math.log), ys, 1); coefficients = { a: b, b: a }; predict = (x) => a + b * Math.log(x); equation = `y = ${fmt(b)}ln(x) + ${fmt(a)}`; break; }
      case "power": { if (xs.some((x) => x <= 0) || ys.some((y) => y <= 0)) fail("#NUM!"); const [a, b] = polyFit(xs.map(Math.log), ys.map(Math.log), 1); coefficients = { a: Math.exp(a), b }; predict = (x) => Math.exp(a) * x ** b; equation = `y = ${fmt(Math.exp(a))}x^${fmt(b)}`; break; }
      case "movingAverage": { const p = Math.trunc(period); if (p < 2 || p > ys.length) fail("#NUM!"); const series = ys.map((_, i) => (i < p - 1 ? null : ys.slice(i - p + 1, i + 1).reduce((a, b) => a + b, 0) / p)); return { type, period: p, series }; }
      default: return fail("#VALUE!");
    }
    const fitted = xs.map(predict);
    return { type, coefficients, equation, r2: r2(ys, fitted), fitted, predict };
  }
  const actions = { ADD_TRENDLINE: ({ x, y, ...opt }) => { const rest = { ...trendline(x, y, opt) }; delete rest.predict; return rest; } };
  return { trendline, actions };
})();

// ======================================================================
// SECTION: chart-xlsx-export.mjs
// ======================================================================
const M_chart_xlsx_export = (() => {
  const { fail, escXml, colLetter } = M_core_helpers;
  // Builds DrawingML chart parts. Injecting into an .xlsx needs a JSZip-compatible instance (the project already depends on jszip).
  const NS = 'xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
  function strRef(f, vals) { return `<c:strRef><c:f>${escXml(f)}</c:f><c:strCache><c:ptCount val="${vals.length}"/>${vals.map((v, i) => `<c:pt idx="${i}"><c:v>${escXml(v)}</c:v></c:pt>`).join("")}</c:strCache></c:strRef>`; }
  function numRef(f, vals) { return `<c:numRef><c:f>${escXml(f)}</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${vals.length}"/>${vals.map((v, i) => `<c:pt idx="${i}"><c:v>${Number(v)}</c:v></c:pt>`).join("")}</c:numCache></c:numRef>`; }
  function buildChartXml({ type = "column", title = "", sheet, categories, series, categoryCol = 1, firstRow = 2 }) {
    if (!sheet || !categories?.length || !series?.length) fail("#VALUE!");
    const n = categories.length; const last = firstRow + n - 1;
    const catF = `${q(sheet)}!$${colLetter(categoryCol)}$${firstRow}:$${colLetter(categoryCol)}$${last}`;
    const sers = series.map((s, i) => {
      const col = colLetter(categoryCol + 1 + i);
      return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx>${strRef(`${q(sheet)}!$${col}$${firstRow - 1}`, [s.name])}</c:tx><c:cat>${strRef(catF, categories)}</c:cat><c:val>${numRef(`${q(sheet)}!$${col}$${firstRow}:$${col}$${last}`, s.values)}</c:val></c:ser>`;
    }).join("");
    const axes = '<c:axId val="111111111"/><c:axId val="222222222"/>';
    const axDefs = '<c:catAx><c:axId val="111111111"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:crossAx val="222222222"/></c:catAx><c:valAx><c:axId val="222222222"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:crossAx val="111111111"/></c:valAx>';
    let plot;
    if (type === "column" || type === "bar") plot = `<c:barChart><c:barDir val="${type === "bar" ? "bar" : "col"}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${sers}${axes}</c:barChart>${axDefs}`;
    else if (type === "line") plot = `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${sers}<c:marker val="1"/>${axes}</c:lineChart>${axDefs}`;
    else if (type === "pie") plot = `<c:pieChart><c:varyColors val="1"/>${sers}</c:pieChart>`;
    else return fail("#VALUE!");
    const t = title ? `<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:r><a:t>${escXml(title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>` : '<c:autoTitleDeleted val="1"/>';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace ${NS}><c:chart>${t}<c:plotArea><c:layout/>${plot}</c:plotArea><c:legend><c:legendPos val="r"/></c:legend><c:plotVisOnly val="1"/></c:chart></c:chartSpace>`;
  }
  function buildDrawingXml(anchors) {
    const items = anchors.map((a, i) => `<xdr:twoCellAnchor><xdr:from><xdr:col>${a.fromCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${a.fromRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${a.toCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${a.toRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Chart ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`).join("");
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${items}</xdr:wsDr>`;
  }
  const buildDrawingRels = (count, firstChartNo = 1) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${Array.from({ length: count }, (_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${firstChartNo + i}.xml"/>`).join("")}</Relationships>`;
  // zip: JSZip instance holding an .xlsx. sheetPath e.g. "xl/worksheets/sheet1.xml". charts: [{xml, anchor}]
  async function injectCharts(zip, sheetPath, charts) {
    if (!charts.length) return zip;
    const sheetXml = await zip.file(sheetPath)?.async("string"); if (!sheetXml) fail("#REF!");
    const relsPath = sheetPath.replace("worksheets/", "worksheets/_rels/") + ".rels";
    let nChart = 0; zip.forEach((p) => { if (/^xl\/charts\/chart\d+\.xml$/.test(p)) nChart++; });
    let nDraw = 0; zip.forEach((p) => { if (/^xl\/drawings\/drawing\d+\.xml$/.test(p)) nDraw++; });
    const drawNo = nDraw + 1; const first = nChart + 1;
    charts.forEach((c, i) => zip.file(`xl/charts/chart${first + i}.xml`, c.xml));
    zip.file(`xl/drawings/drawing${drawNo}.xml`, buildDrawingXml(charts.map((c) => c.anchor)));
    zip.file(`xl/drawings/_rels/drawing${drawNo}.xml.rels`, buildDrawingRels(charts.length, first));
    let rels = await zip.file(relsPath)?.async("string");
    const rid = "rIdAlimxlDrawing";
    const relTag = `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${drawNo}.xml"/>`;
    rels = rels ? rels.replace("</Relationships>", relTag + "</Relationships>") : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relTag}</Relationships>`;
    zip.file(relsPath, rels);
    let sx = sheetXml; if (!sx.includes('xmlns:r=')) sx = sx.replace("<worksheet ", '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ');
    const tag = `<drawing r:id="${rid}"/>`;
    sx = /<(legacyDrawing|tableParts|extLst)\b/.test(sx) ? sx.replace(/<(legacyDrawing|tableParts|extLst)\b/, tag + "<$1") : sx.replace("</worksheet>", tag + "</worksheet>");
    zip.file(sheetPath, sx);
    let ct = await zip.file("[Content_Types].xml").async("string");
    const add = [`<Override PartName="/xl/drawings/drawing${drawNo}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`, ...charts.map((_, i) => `<Override PartName="/xl/charts/chart${first + i}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`)].join("");
    zip.file("[Content_Types].xml", ct.replace("</Types>", add + "</Types>"));
    return zip;
  }
  const actions = { BUILD_CHART_XML: (p) => buildChartXml(p), BUILD_DRAWING_XML: ({ anchors }) => buildDrawingXml(anchors) };
  return { buildChartXml, buildDrawingXml, buildDrawingRels, injectCharts, actions };
})();

// ======================================================================
// SECTION: core/zip.mjs
// ======================================================================
const M_core_zip = (() => {

  // Minimal store-only ZIP writer (no compression) – enough for ODS/OOXML parts. Returns Uint8Array.
  const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (buf) => { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const enc = new TextEncoder();
  function zipStore(files) {
    const chunks = []; const central = []; let offset = 0;
    const u16 = (n) => [n & 255, (n >>> 8) & 255];
    const u32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    for (const f of files) {
      const name = enc.encode(f.name); const data = typeof f.data === "string" ? enc.encode(f.data) : f.data; const crc = crc32(data);
      const local = Uint8Array.from([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)]);
      chunks.push(local, name, data);
      central.push({ name, crc, size: data.length, offset });
      offset += local.length + name.length + data.length;
    }
    const cdStart = offset;
    for (const c of central) {
      const h = Uint8Array.from([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c.crc), ...u32(c.size), ...u32(c.size), ...u16(c.name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(c.offset)]);
      chunks.push(h, c.name); offset += h.length + c.name.length;
    }
    const cdSize = offset - cdStart;
    chunks.push(Uint8Array.from([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(central.length), ...u16(central.length), ...u32(cdSize), ...u32(cdStart), ...u16(0)]));
    const total = chunks.reduce((s, c) => s + c.length, 0); const out = new Uint8Array(total); let p = 0;
    for (const c of chunks) { out.set(c, p); p += c.length; }
    return out;
  }
  return { crc32, zipStore };
})();

// ======================================================================
// SECTION: formula-d-functions.mjs
// ======================================================================
const M_formula_d_functions = (() => {
  const { fail, matrix, headerIndex, isNum } = M_core_helpers;
  // Excel semantics: criteria is a range whose first row holds headers; rows are OR-ed, cells within a row are AND-ed.
  function wildcard(p) { return new RegExp("^" + p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i"); }
  function test(cell, crit) {
    if (crit === "" || crit === null || crit === undefined) return true;
    if (typeof crit === "number") return Number(cell) === crit;
    const s = String(crit).trim();
    const m = s.match(/^(<=|>=|<>|<|>|=)(.*)$/);
    const op = m ? m[1] : null; const rhs = m ? m[2].trim() : s;
    const a = typeof cell === "number" ? cell : (String(cell).trim() !== "" ? Number(cell) : NaN);
    const b = rhs !== "" ? Number(rhs) : NaN;
    const numeric = Number.isFinite(a) && Number.isFinite(b);
    switch (op) {
      case ">": return numeric && a > b;
      case "<": return numeric && a < b;
      case ">=": return numeric && a >= b;
      case "<=": return numeric && a <= b;
      case "<>": return numeric ? a !== b : !wildcard(rhs).test(String(cell));
      case "=": return numeric ? a === b : wildcard(rhs).test(String(cell));
      default: return numeric ? a === b : wildcard(rhs + "*").test(String(cell));
    }
  }
  function criteriaFilter(headers, rows, criteria) {
    const cr = matrix(criteria);
    const critCols = cr[0].map((h) => (String(h).trim() === "" ? -1 : headers.findIndex((x) => String(x).trim().toLowerCase() === String(h).trim().toLowerCase())));
    const critRows = cr.slice(1);
    return rows.filter((r) => critRows.length === 0 || critRows.some((cRow) => cRow.every((c, j) => critCols[j] < 0 ? true : test(r[critCols[j]], c))));
  }
  function select(database, field, criteria) {
    const db = matrix(database); const cr = matrix(criteria);
    if (db.length < 2 || cr.length < 1) fail("#VALUE!");
    const headers = db[0]; const idx = headerIndex(headers, field);
    const critCols = cr[0].map((h) => (String(h).trim() === "" ? -1 : headers.findIndex((x) => String(x).trim().toLowerCase() === String(h).trim().toLowerCase())));
    const critRows = cr.slice(1);
    const rows = db.slice(1).filter((r) => critRows.length === 0 || critRows.some((cRow) => cRow.every((c, j) => critCols[j] < 0 ? true : test(r[critCols[j]], c))));
    return { rows, idx };
  }
  const nums = ({ rows, idx }) => rows.map((r) => r[idx]).filter((v) => isNum(v) || (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)))).map(Number);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const variance = (a, pop) => { const n = a.length; if (n < (pop ? 1 : 2)) fail("#DIV/0!"); const mu = sum(a) / n; return a.reduce((s, x) => s + (x - mu) ** 2, 0) / (pop ? n : n - 1); };
  const D = {
    DSUM: (d, f, c) => sum(nums(select(d, f, c))),
    DAVERAGE: (d, f, c) => { const a = nums(select(d, f, c)); if (!a.length) fail("#DIV/0!"); return sum(a) / a.length; },
    DCOUNT: (d, f, c) => nums(select(d, f, c)).length,
    DCOUNTA: (d, f, c) => { const s = select(d, f, c); return s.rows.filter((r) => r[s.idx] !== "" && r[s.idx] != null).length; },
    DMAX: (d, f, c) => { const a = nums(select(d, f, c)); return a.length ? Math.max(...a) : 0; },
    DMIN: (d, f, c) => { const a = nums(select(d, f, c)); return a.length ? Math.min(...a) : 0; },
    DPRODUCT: (d, f, c) => { const a = nums(select(d, f, c)); return a.length ? a.reduce((x, y) => x * y, 1) : 0; },
    DSTDEV: (d, f, c) => Math.sqrt(variance(nums(select(d, f, c)), false)),
    DSTDEVP: (d, f, c) => Math.sqrt(variance(nums(select(d, f, c)), true)),
    DVAR: (d, f, c) => variance(nums(select(d, f, c)), false),
    DVARP: (d, f, c) => variance(nums(select(d, f, c)), true),
    DGET: (d, f, c) => { const s = select(d, f, c); if (s.rows.length === 0) fail("#VALUE!"); if (s.rows.length > 1) fail("#NUM!"); return s.rows[0][s.idx]; },
  };
  const actions = Object.fromEntries(Object.entries(D).map(([k, fn]) => [k, ({ database, field, criteria }) => fn(database, field, criteria)]));
  return { criteriaFilter, D, actions };
})();

// ======================================================================
// SECTION: data-advanced-filter.mjs
// ======================================================================
const M_data_advanced_filter = (() => {
  const { fail, matrix } = M_core_helpers;
  const { criteriaFilter } = M_formula_d_functions;
  // Excel Advanced Filter: criteria range = header row + rows (rows OR, columns AND).
  function advancedFilter({ list, criteria, uniqueOnly = false }) {
    const data = matrix(list); if (data.length < 1) fail("#VALUE!");
    const headers = data[0]; let rows = criteriaFilter(headers, data.slice(1), criteria);
    if (uniqueOnly) { const seen = new Set(); rows = rows.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }); }
    return { headers, rows };
  }
  // cells: [{ address, value, fill?, fontColor? }]
  const filterByColor = (cells, { fill, fontColor }) => cells.filter((c) => (fill ? String(c.fill ?? "").toLowerCase() === String(fill).toLowerCase() : true) && (fontColor ? String(c.fontColor ?? "").toLowerCase() === String(fontColor).toLowerCase() : true));
  const actions = {
    ADVANCED_FILTER: (p) => advancedFilter(p),
    FILTER_BY_COLOR: ({ cells, fill, fontColor }) => filterByColor(cells, { fill, fontColor }),
  };
  return { advancedFilter, filterByColor, actions };
})();

// ======================================================================
// SECTION: data-excel-table.mjs
// ======================================================================
const M_data_excel_table = (() => {
  const { fail, toText, colLetter, matrix } = M_core_helpers;
  const uniqueHeaders = (hs) => { const seen = new Map(); return hs.map((h, i) => { let n = toText(h).trim() || `Column${i + 1}`; const k = n.toLowerCase(); const c = seen.get(k) ?? 0; seen.set(k, c + 1); return c ? `${n}${c + 1}` : n; }); };
  function createTable({ name, data, topLeft = { row: 1, col: 1 }, style = "TableStyleMedium2", totalsRow = false }) {
    if (!/^[A-Za-z_\\][A-Za-z0-9_.]*$/.test(toText(name))) fail("#NAME?");
    const m = matrix(data); if (m.length < 1 || !m[0].length) fail("#VALUE!");
    const headers = uniqueHeaders(m[0]); const rows = m.slice(1).map((r) => headers.map((_, i) => r[i] ?? ""));
    return { name, headers, rows, style, totalsRow, topLeft, ref: tableRef({ headers, rows, topLeft, totalsRow }) };
  }
  function tableRef(t) { const r1 = t.topLeft.row, c1 = t.topLeft.col; return `${colLetter(c1)}${r1}:${colLetter(c1 + t.headers.length - 1)}${r1 + t.rows.length + (t.totalsRow ? 1 : 0)}`; }
  const addRow = (t, row) => ({ ...t, rows: [...t.rows, t.headers.map((_, i) => row[i] ?? "")], ref: tableRef({ ...t, rows: [...t.rows, row] }) });
  const columnIndex = (t, col) => { const i = t.headers.findIndex((h) => h.toLowerCase() === toText(col).toLowerCase()); return i >= 0 ? i : fail("#REF!"); };
  const sortTable = (t, col, desc = false) => { const i = columnIndex(t, col); const rows = [...t.rows].sort((a, b) => { const x = a[i], y = b[i]; const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y)); return desc ? -c : c; }); return { ...t, rows }; };
  const filterTable = (t, col, pred) => { const i = columnIndex(t, col); return t.rows.filter((r) => pred(r[i])); };
  function totals(t, col, fn = "SUM") {
    const i = columnIndex(t, col); const v = t.rows.map((r) => r[i]); const n = v.map(Number).filter((x, k) => Number.isFinite(x) && v[k] !== "");
    switch (toText(fn).toUpperCase()) { case "SUM": return n.reduce((a, b) => a + b, 0); case "COUNT": return n.length; case "AVERAGE": return n.length ? n.reduce((a, b) => a + b, 0) / n.length : fail("#DIV/0!"); case "MAX": return Math.max(...n); case "MIN": return Math.min(...n); default: return fail("#VALUE!"); }
  }
  // Resolves Table1[Col], Table1[#Headers], Table1[#All], Table1[#Data], Table1[[#Headers],[Col]]
  function resolveStructuredRef(tables, text) {
    const m = toText(text).trim().match(/^([A-Za-z_][\w.]*)\[(.+)\]$/); if (!m) fail("#REF!");
    const t = tables.find((x) => x.name.toLowerCase() === m[1].toLowerCase()); if (!t) fail("#REF!");
    const inner = m[2].replace(/^\[|\]$/g, "").split("],[").map((s) => s.replace(/[\[\]]/g, "").trim());
    const special = inner.find((s) => s.startsWith("#")); const colName = inner.find((s) => !s.startsWith("#"));
    const cols = colName ? [columnIndex(t, colName)] : t.headers.map((_, i) => i);
    const pick = (r) => cols.map((i) => r[i]);
    switch ((special ?? "#Data").toLowerCase()) { case "#headers": return [cols.map((i) => t.headers[i])]; case "#all": return [cols.map((i) => t.headers[i]), ...t.rows.map(pick)]; case "#data": return t.rows.map(pick); default: return fail("#REF!"); }
  }
  const actions = {
    CREATE_TABLE: (p) => createTable(p),
    TABLE_SORT: ({ table, column, descending }) => sortTable(table, column, descending),
    TABLE_TOTAL: ({ table, column, operation }) => totals(table, column, operation),
    TABLE_ADD_ROW: ({ table, row }) => addRow(table, row),
    STRUCTURED_REFERENCE: ({ tables, text }) => resolveStructuredRef(tables, text),
  };
  return { createTable, tableRef, addRow, columnIndex, sortTable, filterTable, totals, resolveStructuredRef, actions };
})();

// ======================================================================
// SECTION: data-flash-fill.mjs
// ======================================================================
const M_data_flash_fill = (() => {
  const { fail, toText } = M_core_helpers;
  // Flash Fill (pattern inference). Learns from example pairs, then applies to remaining inputs.
  const DELIMS = [" ", ",", "-", "_", "/", "@", ".", ";", ":", "|"];
  const title = (s) => s.toLowerCase().replace(/(^|[\s\-'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const TF = { id: (s) => s, upper: (s) => s.toUpperCase(), lower: (s) => s.toLowerCase(), title, first: (s) => s.slice(0, 1), firstUpper: (s) => s.slice(0, 1).toUpperCase(), last: (s) => s.slice(-1) };
  const tokens = (s, d) => s.split(d).map((x) => x.trim()).filter((x) => x !== "");
  function sources(s) {
    const out = [];
    for (const d of DELIMS) {
      const t = tokens(s, d); t.forEach((tok, i) => { out.push({ key: `${JSON.stringify(d)}#${i}`, get: (x) => tokens(x, d)[i], tok }); });
      if (t.length) out.push({ key: `${JSON.stringify(d)}#last`, get: (x) => tokens(x, d).at(-1), tok: t.at(-1) });
    }
    out.push({ key: "whole", get: (x) => x.trim(), tok: s.trim() });
    out.push({ key: "digits", get: (x) => x.replace(/\D/g, ""), tok: s.replace(/\D/g, "") });
    out.push({ key: "letters", get: (x) => x.replace(/[^\p{L}]/gu, ""), tok: s.replace(/[^\p{L}]/gu, "") });
    return out.filter((o) => o.tok !== "" && o.tok !== undefined);
  }
  function candidates(inp, out) {
    const progs = [];
    for (const a of sources(inp)) for (const [tn, tf] of Object.entries(TF)) {
      const v = tf(a.tok); if (!v) continue; let idx = out.indexOf(v);
      while (idx >= 0) { progs.push({ parts: [{ src: a, tf, tn }], pre: out.slice(0, idx), post: out.slice(idx + v.length), mid: [] }); idx = out.indexOf(v, idx + 1); }
    }
    // two-token programs
    const S = sources(inp); const pairs = [];
    for (const a of S) for (const b of S) {
      if (a.key === b.key) continue; for (const [ta, fa] of Object.entries(TF)) for (const [tb, fb] of Object.entries(TF)) {
        const va = fa(a.tok), vb = fb(b.tok); if (!va || !vb) continue; const i = out.indexOf(va); if (i < 0) continue; const j = out.indexOf(vb, i + va.length); if (j < 0) continue;
        pairs.push({ parts: [{ src: a, tf: fa, tn: ta }, { src: b, tf: fb, tn: tb }], pre: out.slice(0, i), mid: [out.slice(i + va.length, j)], post: out.slice(j + vb.length) });
      }
    }
    return progs.concat(pairs);
  }
  const run = (p, x) => { let r = p.pre; for (let i = 0; i < p.parts.length; i++) { const t = p.parts[i].src.get(x); if (t === undefined || t === "") return undefined; r += p.parts[i].tf(t) + (p.mid[i] ?? ""); } return r + p.post; };
  function learn(examples) {
    if (!examples.length || examples.some((e) => toText(e.input).length > 200 || toText(e.output).length > 200)) fail("#VALUE!");
    const [first, ...rest] = examples; const cands = candidates(toText(first.input), toText(first.output));
    const ok = cands.filter((p) => rest.every((e) => run(p, toText(e.input)) === toText(e.output)) && run(p, toText(first.input)) === toText(first.output));
    const lit = (p) => p.pre.length + p.post.length + p.mid.join("").length;
    ok.sort((a, b) => lit(a) - lit(b) || b.parts.length - a.parts.length);
    return ok[0] ?? null;
  }
  function flashFill(examples, inputs) {
    const prog = learn(examples); if (!prog) return { ok: false, values: inputs.map(() => "") };
    return { ok: true, values: inputs.map((x) => run(prog, toText(x)) ?? "") };
  }
  const actions = { FLASH_FILL: ({ examples, inputs }) => flashFill(examples, inputs) };
  return { learn, flashFill, actions };
})();

// ======================================================================
// SECTION: data-go-to-special.mjs
// ======================================================================
const M_data_go_to_special = (() => {
  const { fail } = M_core_helpers;
  // cells: [{ address, value, formula?, comment? }]
  const isBlank = (c) => (c.value === "" || c.value == null) && !c.formula;
  const isErr = (v) => typeof v === "string" && /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A|SPILL!|CALC!)$/.test(v);
  const KINDS = {
    blanks: isBlank,
    constants: (c) => !c.formula && !isBlank(c),
    formulas: (c) => !!c.formula,
    numbers: (c) => typeof c.value === "number",
    text: (c) => typeof c.value === "string" && c.value !== "" && !isErr(c.value),
    logicals: (c) => typeof c.value === "boolean",
    errors: (c) => isErr(c.value),
    comments: (c) => !!c.comment,
  };
  function goToSpecial(cells, kind) { const f = KINDS[String(kind).toLowerCase()]; if (!f) fail("#VALUE!"); return cells.filter(f).map((c) => c.address); }
  const SPECIAL_KINDS = Object.keys(KINDS);
  const actions = { GO_TO_SPECIAL: ({ cells, kind }) => goToSpecial(cells, kind) };
  return { goToSpecial, SPECIAL_KINDS, actions };
})();

// ======================================================================
// SECTION: data-text-to-columns.mjs
// ======================================================================
const M_data_text_to_columns = (() => {
  const { fail, toText } = M_core_helpers;
  // Excel "Text to Columns": delimited (with text qualifier) or fixed width.
  function splitDelimited(text, { delimiters = [","], consecutiveAsOne = false, qualifier = '"', trim = false } = {}) {
    const s = toText(text); const dl = delimiters.filter((d) => d !== ""); if (!dl.length) fail("#VALUE!");
    const out = []; let cur = "", inQ = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (qualifier && c === qualifier) { if (inQ && s[i + 1] === qualifier) { cur += qualifier; i++; } else inQ = !inQ; continue; }
      if (!inQ && dl.includes(c)) { out.push(cur); cur = ""; if (consecutiveAsOne) while (dl.includes(s[i + 1])) i++; continue; }
      cur += c;
    }
    out.push(cur);
    return trim ? out.map((x) => x.trim()) : out;
  }
  function splitFixed(text, breaks) {
    const s = toText(text); const b = [...new Set(breaks.map(Number))].filter((n) => Number.isInteger(n) && n > 0).sort((x, y) => x - y);
    if (!b.length) fail("#VALUE!");
    const out = []; let prev = 0; for (const n of b) { out.push(s.slice(prev, n)); prev = n; } out.push(s.slice(prev)); return out;
  }
  function textToColumns(rows, options = {}) {
    const parts = rows.map((r) => (options.fixed ? splitFixed(r, options.breaks) : splitDelimited(r, options)));
    const width = Math.max(0, ...parts.map((p) => p.length));
    return parts.map((p) => [...p, ...Array(width - p.length).fill("")]);
  }
  const actions = {
    TEXT_TO_COLUMNS: ({ text, rows, ...options }) => (rows ? textToColumns(rows, options) : textToColumns([text], options)[0]),
  };
  return { splitDelimited, splitFixed, textToColumns, actions };
})();

// ======================================================================
// SECTION: file-export.mjs
// ======================================================================
const M_file_export = (() => {
  const { fail, matrix, escXml } = M_core_helpers;
  const s = (v) => (v === null || v === undefined ? "" : String(v));

  // CSV (RFC 4180). guard=true prefixes cells starting with = + - @ so spreadsheets do not run them as formulas.
  function toCsv(rows, delimiter = ",", bom = false, guard = false) {
    const needsQuote = (x) => x.includes(delimiter) || /["\r\n]/.test(x);
    const lines = matrix(rows).map((r) => r.map((c) => {
      let x = s(c);
      if (guard && typeof c !== "number" && /^[=+\-@\t\r]/.test(x)) x = "'" + x;
      return needsQuote(x) ? `"${x.replace(/"/g, '""')}"` : x;
    }).join(delimiter));
    return (bom ? "\ufeff" : "") + lines.join("\r\n");
  }
  const toTsv = (rows) => matrix(rows).map((r) => r.map((c) => s(c).replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n");

  function toMarkdown(rows, { align = [] } = {}) {
    const m = matrix(rows); if (!m.length) fail("#VALUE!");
    const esc = (c) => s(c).replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
    const sep = m[0].map((_, i) => ({ left: ":---", right: "---:", center: ":---:" })[align[i]] ?? "---");
    return [
      `| ${m[0].map(esc).join(" | ")} |`,
      `| ${sep.join(" | ")} |`,
      ...m.slice(1).map((r) => `| ${m[0].map((_, i) => esc(r[i])).join(" | ")} |`),
    ].join("\n");
  }

  function toHtml(rows, { title = "Sheet", header = true } = {}) {
    const m = matrix(rows);
    const cell = (t) => (c) => `<${t}>${escXml(c)}</${t}>`;
    const head = header && m.length ? `<thead><tr>${m[0].map(cell("th")).join("")}</tr></thead>` : "";
    const body = (header ? m.slice(1) : m).map((r) => `<tr>${r.map(cell("td")).join("")}</tr>`).join("");
    return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${escXml(title)}</title></head><body><table border="1" cellspacing="0" cellpadding="4">${head}<tbody>${body}</tbody></table></body></html>`;
  }
  const actions = {
    EXPORT_CSV: ({ rows, delimiter, bom, guard }) => toCsv(rows, delimiter, bom, guard),
    EXPORT_TSV: ({ rows }) => toTsv(rows),
    EXPORT_MARKDOWN: ({ rows, align }) => toMarkdown(rows, { align }),
    EXPORT_HTML: ({ rows, title, header }) => toHtml(rows, { title, header }),
  };
  return { toCsv, toTsv, toMarkdown, toHtml, actions };
})();

// ======================================================================
// SECTION: file-ods.mjs
// ======================================================================
const M_file_ods = (() => {
  const { fail, escXml, matrix } = M_core_helpers;
  const { zipStore } = M_core_zip;
  const NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:of="urn:oasis:names:tc:opendocument:xmlns:of:1.2" office:version="1.2"';
  const cell = (v) => {
    if (v === "" || v == null) return "<table:table-cell/>";
    if (typeof v === "number" && Number.isFinite(v)) return `<table:table-cell office:value-type="float" office:value="${v}"><text:p>${v}</text:p></table:table-cell>`;
    if (typeof v === "boolean") return `<table:table-cell office:value-type="boolean" office:boolean-value="${v}"><text:p>${v ? "TRUE" : "FALSE"}</text:p></table:table-cell>`;
    return `<table:table-cell office:value-type="string"><text:p>${escXml(v)}</text:p></table:table-cell>`;
  };
  function buildOdsContent(sheets) {
    if (!sheets?.length) fail("#VALUE!");
    const body = sheets.map((s) => `<table:table table:name="${escXml(s.name)}">${matrix(s.rows).map((r) => `<table:table-row>${r.map(cell).join("")}</table:table-row>`).join("")}</table:table>`).join("");
    return `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${NS}><office:body><office:spreadsheet>${body}</office:spreadsheet></office:body></office:document-content>`;
  }
  function buildOds(sheets) {
    const manifest = `<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.spreadsheet"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/></manifest:manifest>`;
    return zipStore([ // mimetype must be the first entry, stored uncompressed
      { name: "mimetype", data: "application/vnd.oasis.opendocument.spreadsheet" },
      { name: "META-INF/manifest.xml", data: manifest },
      { name: "content.xml", data: buildOdsContent(sheets) },
    ]);
  }
  // Read: ODS bytes -> sheets. Needs a JSZip instance (JSZip.loadAsync).
  async function readOds(JSZip, bytes) {
    const zip = await JSZip.loadAsync(bytes); const xml = await zip.file("content.xml")?.async("string"); if (!xml) fail("#VALUE!");
    const sheets = []; const tre = /<table:table\b[^>]*table:name="([^"]*)"[^>]*>([\s\S]*?)<\/table:table>/g; let t;
    while ((t = tre.exec(xml))) {
      const rows = []; const rre = /<table:table-row\b[^>]*?(?:\/>|>([\s\S]*?)<\/table:table-row>)/g; let r;
      while ((r = rre.exec(t[2]))) {
        const row = []; const cre = /<table:table-cell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/table:table-cell>)/g; let c;
        while ((c = cre.exec(r[1] ?? ""))) {
          const attrs = c[1]; const rep = Number((attrs.match(/number-columns-repeated="(\d+)"/) || [])[1] || 1); const type = (attrs.match(/office:value-type="(\w+)"/) || [])[1];
          const text = ((c[2] || "").match(/<text:p[^>]*>([\s\S]*?)<\/text:p>/) || [])[1] ?? ""; const un = text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
          const val = type === "float" || type === "percentage" || type === "currency" ? Number((attrs.match(/office:value="([^"]*)"/) || [])[1]) : type === "boolean" ? /true/.test(attrs) : un;
          for (let k = 0; k < Math.min(rep, 1000); k++) row.push(type ? val : "");
        }
        rows.push(row);
      }
      sheets.push({ name: t[1], rows });
    }
    return sheets;
  }
  const actions = { BUILD_ODS_CONTENT: ({ sheets }) => buildOdsContent(sheets), BUILD_ODS: ({ sheets }) => buildOds(sheets) };
  return { buildOdsContent, buildOds, readOds, actions };
})();

// ======================================================================
// SECTION: formula-bond.mjs
// ======================================================================
const M_formula_bond = (() => {
  const { fail, toNum, toDate, serial } = M_core_helpers;
  const DAY = 86400000;
  const lastDay = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const isEom = (d) => d.getUTCDate() === lastDay(d.getUTCFullYear(), d.getUTCMonth());
  const addMonths = (d, n, eom) => {
    const t = d.getUTCFullYear() * 12 + d.getUTCMonth() + n; const y = Math.floor(t / 12), m = ((t % 12) + 12) % 12;
    return new Date(Date.UTC(y, m, eom ? lastDay(y, m) : Math.min(d.getUTCDate(), lastDay(y, m))));
  };
  const days360 = (a, b, eu = false) => {
    let d1 = a.getUTCDate(), d2 = b.getUTCDate(); const m1 = a.getUTCMonth() + 1, m2 = b.getUTCMonth() + 1;
    if (eu) { if (d1 === 31) d1 = 30; if (d2 === 31) d2 = 30; }
    else {
      const a28 = m1 === 2 && isEom(a), b28 = m2 === 2 && isEom(b);
      if (a28 && b28) d2 = 30; if (a28) d1 = 30;
      if (d2 === 31 && d1 >= 30) d2 = 30; if (d1 === 31) d1 = 30;
    }
    return (b.getUTCFullYear() - a.getUTCFullYear()) * 360 + (m2 - m1) * 30 + (d2 - d1);
  };
  const actual = (a, b) => Math.round((b - a) / DAY);
  // Excel YEARFRAC basis 1 year length: range within one year -> 366 if it contains 29 Feb, else 365; longer ranges -> average length of the years crossed.
  const isLeapYear = (y) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const yearLen = (a, b) => {
    const y1 = a.getUTCFullYear(), y2 = b.getUTCFullYear();
    const oneYearLater = new Date(Date.UTC(y1 + 1, a.getUTCMonth(), Math.min(a.getUTCDate(), lastDay(y1 + 1, a.getUTCMonth()))));
    if (b <= oneYearLater) {
      for (let y = y1; y <= y2; y++) { if (isLeapYear(y)) { const feb29 = new Date(Date.UTC(y, 1, 29)); if (feb29 >= a && feb29 <= b) return 366; } }
      return 365;
    }
    let tot = 0, n = 0; for (let y = y1; y <= y2; y++) { tot += isLeapYear(y) ? 366 : 365; n++; }
    return tot / n;
  };
  function checkBasis(basis) { const b = Math.trunc(toNum(basis ?? 0)); if (b < 0 || b > 4) fail("#NUM!"); return b; }
  function checkFreq(f) { const n = Math.trunc(toNum(f)); if (![1, 2, 4].includes(n)) fail("#NUM!"); return n; }
  function dsm(s, m, basis) { return basis === 0 ? days360(s, m) : basis === 4 ? days360(s, m, true) : actual(s, m); }
  function yearBasis(s, m, basis) { return basis === 1 ? yearLen(s, m) : basis === 3 ? 365 : 360; }

  function coupon(settlement, maturity, frequency, basis = 0) {
    const s = toDate(settlement), m = toDate(maturity), f = checkFreq(frequency), b = checkBasis(basis);
    if (s >= m) fail("#NUM!");
    const step = 12 / f, eom = isEom(m);
    let n = 0, next = m, pcd = m;
    while (next > s) { n++; pcd = addMonths(m, -step * n, eom); if (pcd <= s) break; next = pcd; }
    const ncd = next, numcoup = n;
    let A, E, DSC;
    if (b === 0 || b === 4) { A = days360(pcd, s, b === 4); E = 360 / f; DSC = E - A; }
    else if (b === 1) { A = actual(pcd, s); E = actual(pcd, ncd); DSC = actual(s, ncd); }
    else { A = actual(pcd, s); E = (b === 2 ? 360 : 365) / f; DSC = actual(s, ncd); }
    return { pcd, ncd, numcoup, A, E, DSC, f, b };
  }
  const COUPPCD = (s, m, f, b) => serial(coupon(s, m, f, b).pcd);
  const COUPNCD = (s, m, f, b) => serial(coupon(s, m, f, b).ncd);
  const COUPNUM = (s, m, f, b) => coupon(s, m, f, b).numcoup;
  const COUPDAYBS = (s, m, f, b) => coupon(s, m, f, b).A;
  const COUPDAYS = (s, m, f, b) => coupon(s, m, f, b).E;
  const COUPDAYSNC = (s, m, f, b) => coupon(s, m, f, b).DSC;

  function priceFromYield(c, rate, yld, redemption) {
    const { numcoup: N, E, DSC, A, f } = c; const cf = 100 * rate / f; const t0 = DSC / E; const base = 1 + yld / f;
    if (N === 1) return (redemption + cf) / (1 + (DSC / E) * yld / f) - cf * A / E;
    let pv = redemption / Math.pow(base, N - 1 + t0);
    for (let k = 1; k <= N; k++) pv += cf / Math.pow(base, k - 1 + t0);
    return pv - cf * A / E;
  }
  function PRICE(s, m, rate, yld, redemption, frequency, basis = 0) {
    const r = toNum(rate), y = toNum(yld), red = toNum(redemption); if (r < 0 || y < 0 || red <= 0) fail("#NUM!");
    return priceFromYield(coupon(s, m, frequency, basis), r, y, red);
  }
  function YIELD(s, m, rate, pr, redemption, frequency, basis = 0) {
    const r = toNum(rate), p = toNum(pr), red = toNum(redemption); if (r < 0 || p <= 0 || red <= 0) fail("#NUM!");
    const c = coupon(s, m, frequency, basis); let lo = -0.99 * c.f + 1e-9, hi = 1;
    while (priceFromYield(c, r, hi, red) > p && hi < 1e4) hi *= 2;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (priceFromYield(c, r, mid, red) > p) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  function DURATION(s, m, rate, yld, frequency, basis = 0) {
    const r = toNum(rate), y = toNum(yld); if (r < 0 || y < 0) fail("#NUM!");
    const c = coupon(s, m, frequency, basis), { numcoup: N, E, DSC, f } = c; const cf = 100 * r / f, t0 = DSC / E, base = 1 + y / f;
    let pv = 0, w = 0;
    for (let k = 1; k <= N; k++) { const flow = cf + (k === N ? 100 : 0); const t = k - 1 + t0; const d = flow / Math.pow(base, t); pv += d; w += (t / f) * d; }
    return w / pv;
  }
  const MDURATION = (s, m, rate, yld, frequency, basis = 0) => DURATION(s, m, rate, yld, frequency, basis) / (1 + toNum(yld) / checkFreq(frequency));
  // Excel ACCRINT: sum over quasi-coupon periods covering [issue, settlement] of par*rate/f * A_i/NL_i.
  function ACCRINT(issue, firstInterest, settlement, rate, par, frequency, basis = 0) {
    const i = toDate(issue), fi = toDate(firstInterest), s = toDate(settlement), r = toNum(rate), p = toNum(par ?? 1000), b = checkBasis(basis), f = checkFreq(frequency);
    if (r <= 0 || p <= 0 || i >= s) fail("#NUM!");
    const step = 12 / f, eom = isEom(fi);
    const date = (k) => addMonths(fi, step * k, eom);
    let k = 0; while (date(k) > i) k--; // date(k) <= issue < date(k+1)
    const cnt = (x, y) => (b === 0 ? days360(x, y) : b === 4 ? days360(x, y, true) : actual(x, y));
    let total = 0;
    for (; date(k) < s; k++) {
      const d0 = date(k), d1 = date(k + 1);
      const from = d0 > i ? d0 : i, to = d1 < s ? d1 : s;
      if (to <= from) continue;
      const NL = b === 1 ? actual(d0, d1) : b === 3 ? 365 / f : 360 / f;
      const fullPeriod = from.getTime() === d0.getTime() && to.getTime() === d1.getTime();
      const A = fullPeriod && (b === 0 || b === 4) ? NL : cnt(from, to);
      total += A / NL;
    }
    return p * r / f * total;
  }
  function DISC(s, m, pr, redemption, basis = 0) {
    const S = toDate(s), M = toDate(m), b = checkBasis(basis), p = toNum(pr), red = toNum(redemption); if (S >= M || p <= 0 || red <= 0) fail("#NUM!");
    return (red - p) / red * yearBasis(S, M, b) / dsm(S, M, b);
  }
  function PRICEDISC(s, m, discount, redemption, basis = 0) {
    const S = toDate(s), M = toDate(m), b = checkBasis(basis), d = toNum(discount), red = toNum(redemption); if (S >= M || d <= 0 || red <= 0) fail("#NUM!");
    return red - d * red * dsm(S, M, b) / yearBasis(S, M, b);
  }
  function YIELDDISC(s, m, pr, redemption, basis = 0) {
    const S = toDate(s), M = toDate(m), b = checkBasis(basis), p = toNum(pr), red = toNum(redemption); if (S >= M || p <= 0 || red <= 0) fail("#NUM!");
    return (red - p) / p * yearBasis(S, M, b) / dsm(S, M, b);
  }
  function INTRATE(s, m, investment, redemption, basis = 0) {
    const S = toDate(s), M = toDate(m), b = checkBasis(basis), inv = toNum(investment), red = toNum(redemption); if (S >= M || inv <= 0 || red <= 0) fail("#NUM!");
    return (red - inv) / inv * yearBasis(S, M, b) / dsm(S, M, b);
  }
  function RECEIVED(s, m, investment, discount, basis = 0) {
    const S = toDate(s), M = toDate(m), b = checkBasis(basis), inv = toNum(investment), d = toNum(discount); if (S >= M || inv <= 0 || d <= 0) fail("#NUM!");
    const den = 1 - d * dsm(S, M, b) / yearBasis(S, M, b); if (den <= 0) fail("#NUM!"); return inv / den;
  }
  const BOND = { COUPPCD, COUPNCD, COUPNUM, COUPDAYBS, COUPDAYS, COUPDAYSNC, PRICE, YIELD, DURATION, MDURATION, ACCRINT, DISC, PRICEDISC, YIELDDISC, INTRATE, RECEIVED };
  const pick = (p, ...k) => k.map((x) => p[x]);
  const actions = {
    COUPPCD: (p) => COUPPCD(...pick(p, "settlement", "maturity", "frequency", "basis")),
    COUPNCD: (p) => COUPNCD(...pick(p, "settlement", "maturity", "frequency", "basis")),
    COUPNUM: (p) => COUPNUM(...pick(p, "settlement", "maturity", "frequency", "basis")),
    COUPDAYBS: (p) => COUPDAYBS(...pick(p, "settlement", "maturity", "frequency", "basis")),
    COUPDAYS: (p) => COUPDAYS(...pick(p, "settlement", "maturity", "frequency", "basis")),
    COUPDAYSNC: (p) => COUPDAYSNC(...pick(p, "settlement", "maturity", "frequency", "basis")),
    PRICE: (p) => PRICE(p.settlement, p.maturity, p.rate, p.yld ?? p["yield"], p.redemption, p.frequency, p.basis),
    YIELD: (p) => YIELD(p.settlement, p.maturity, p.rate, p.pr, p.redemption, p.frequency, p.basis),
    DURATION: (p) => DURATION(p.settlement, p.maturity, p.coupon ?? p.rate, p.yld ?? p["yield"], p.frequency, p.basis),
    MDURATION: (p) => MDURATION(p.settlement, p.maturity, p.coupon ?? p.rate, p.yld ?? p["yield"], p.frequency, p.basis),
    ACCRINT: (p) => ACCRINT(p.issue, p.first_interest, p.settlement, p.rate, p.par, p.frequency, p.basis),
    DISC: (p) => DISC(p.settlement, p.maturity, p.pr, p.redemption, p.basis),
    PRICEDISC: (p) => PRICEDISC(p.settlement, p.maturity, p.discount, p.redemption, p.basis),
    YIELDDISC: (p) => YIELDDISC(p.settlement, p.maturity, p.pr, p.redemption, p.basis),
    INTRATE: (p) => INTRATE(p.settlement, p.maturity, p.investment, p.redemption, p.basis),
    RECEIVED: (p) => RECEIVED(p.settlement, p.maturity, p.investment, p.discount, p.basis),
  };
  return { coupon, COUPPCD, COUPNCD, COUPNUM, COUPDAYBS, COUPDAYS, COUPDAYSNC, PRICE, YIELD, DURATION, MDURATION, ACCRINT, DISC, PRICEDISC, YIELDDISC, INTRATE, RECEIVED, BOND, actions };
})();

// ======================================================================
// SECTION: formula-cell-info.mjs
// ======================================================================
const M_formula_cell_info = (() => {
  const { fail, toText, colLetter } = M_core_helpers;
  // ref: { sheet, row (1-based), col (1-based), value, numberFormat?, width?, locked? }
  function cellInfo(infoType, ref, ctx = {}) {
    if (!ref) fail("#VALUE!");
    const t = toText(infoType).trim().toLowerCase();
    switch (t) {
      case "address": return `$${colLetter(ref.col)}$${ref.row}`;
      case "row": return ref.row;
      case "col": case "column": return ref.col;
      case "contents": return ref.value ?? "";
      case "filename": return ctx.filename ? `${ctx.filename}${ref.sheet ? "]" + ref.sheet : ""}` : "";
      case "type": return ref.value === "" || ref.value == null ? "b" : typeof ref.value === "number" ? "v" : "l";
      case "prefix": return "";
      case "protect": return ref.locked === false ? 0 : 1;
      case "width": return ref.width ?? 8;
      case "format": return ref.numberFormat ?? "G";
      case "color": case "parentheses": return 0;
      default: return fail("#VALUE!");
    }
  }
  function sysInfo(type, ctx = {}) {
    switch (toText(type).trim().toLowerCase()) {
      case "directory": return ctx.directory ?? "";
      case "numfile": return ctx.sheetCount ?? 1;
      case "origin": return "$A:$A$1";
      case "osversion": return ctx.osVersion ?? "Web";
      case "recalc": return "Automatic";
      case "release": return ctx.release ?? "1.0";
      case "system": return ctx.system ?? "web";
      default: return fail("#VALUE!");
    }
  }
  const actions = {
    CELL: ({ info_type, reference, context }) => cellInfo(info_type, reference, context),
    INFO: ({ type, context }) => sysInfo(type, context),
  };
  return { cellInfo, sysInfo, actions };
})();

// ======================================================================
// SECTION: formula-image.mjs
// ======================================================================
const M_formula_image = (() => {
  const { fail, toText, toNum } = M_core_helpers;
  // Excel IMAGE(source, [alt_text], [sizing], [height], [width]); sizing 0 fit, 1 fill, 2 original, 3 custom.
  function IMAGE(source, altText = "", sizing = 0, height = null, width = null) {
    const src = toText(source).trim();
    if (!/^(https:\/\/|data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,)/i.test(src)) fail("#VALUE!"); // https or data-URI only
    const s = Math.trunc(toNum(sizing)); if (s < 0 || s > 3) fail("#VALUE!");
    if (s === 3 && !(Number(height) > 0 && Number(width) > 0)) fail("#VALUE!");
    return { kind: "cell-image", src, alt: toText(altText), sizing: s, height: height == null ? null : Number(height), width: width == null ? null : Number(width) };
  }
  const actions = { IMAGE: ({ source, alt_text, sizing, height, width }) => IMAGE(source, alt_text, sizing, height, width) };
  return { IMAGE, actions };
})();

// ======================================================================
// SECTION: formula-lambda-family.mjs
// ======================================================================
const M_formula_lambda_family = (() => {
  const { fail, matrix } = M_core_helpers;
  const fn = (f) => (typeof f === "function" ? f : fail("#VALUE!"));
  const mapGrid = (g, f) => matrix(g).map((r) => r.map((v) => f(v)));
  const LAMBDA = (body) => fn(body);
  const MAP = (array, f) => mapGrid(array, fn(f));
  const REDUCE = (init, array, f) => { fn(f); let acc = init; for (const r of matrix(array)) for (const v of r) acc = f(acc, v); return acc; };
  const SCAN = (init, array, f) => { fn(f); let acc = init; return matrix(array).map((r) => r.map((v) => (acc = f(acc, v)))); };
  const BYROW = (array, f) => matrix(array).map((r) => [fn(f)(r)]);
  const BYCOL = (array, f) => { const m = matrix(array); return [m[0].map((_, j) => fn(f)(m.map((r) => r[j])))]; };
  const MAKEARRAY = (rows, cols, f) => {
    const r = Math.trunc(Number(rows)), c = Math.trunc(Number(cols));
    if (!(r >= 1 && c >= 1)) fail("#VALUE!"); fn(f);
    return Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => f(i + 1, j + 1)));
  };
  const actions = {
    LAMBDA: ({ body }) => LAMBDA(body),
    MAP: ({ array, lambda }) => MAP(array, lambda),
    REDUCE: ({ initial, array, lambda }) => REDUCE(initial, array, lambda),
    SCAN: ({ initial, array, lambda }) => SCAN(initial, array, lambda),
    BYROW: ({ array, lambda }) => BYROW(array, lambda),
    BYCOL: ({ array, lambda }) => BYCOL(array, lambda),
    MAKEARRAY: ({ rows, cols, lambda }) => MAKEARRAY(rows, cols, lambda),
  };
  return { LAMBDA, MAP, REDUCE, SCAN, BYROW, BYCOL, MAKEARRAY, actions };
})();

// ======================================================================
// SECTION: formula-matrix.mjs
// ======================================================================
const M_formula_matrix = (() => {
  const { fail, toNum, matrix } = M_core_helpers;
  const mat = (a) => { const m = matrix(a).map((r) => r.map(toNum)); if (!m.length || m.some((r) => r.length !== m[0].length)) fail("#VALUE!"); return m; };
  const MMULT = (a, b) => { const A = mat(a), B = mat(b); if (A[0].length !== B.length) fail("#VALUE!"); return A.map((r) => B[0].map((_, j) => r.reduce((s, v, i) => s + v * B[i][j], 0))); };
  const MDETERM = (arr) => {
    const a = mat(arr).map((r) => [...r]); const n = a.length; if (n !== a[0].length) fail("#VALUE!");
    let d = 1;
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k;
      if (Math.abs(a[p][i]) < 1e-12) return 0;
      if (p !== i) { [a[i], a[p]] = [a[p], a[i]]; d = -d; }
      d *= a[i][i];
      for (let k = i + 1; k < n; k++) { const f = a[k][i] / a[i][i]; for (let j = i; j < n; j++) a[k][j] -= f * a[i][j]; }
    }
    return Math.abs(d) < 1e-12 ? 0 : d;
  };
  const MINVERSE = (arr) => {
    const M = mat(arr); const n = M.length; if (n !== M[0].length) fail("#VALUE!");
    const a = M.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k;
      if (Math.abs(a[p][i]) < 1e-12) fail("#NUM!");
      [a[i], a[p]] = [a[p], a[i]];
      const pv = a[i][i]; for (let j = 0; j < 2 * n; j++) a[i][j] /= pv;
      for (let k = 0; k < n; k++) { if (k === i) continue; const f = a[k][i]; for (let j = 0; j < 2 * n; j++) a[k][j] -= f * a[i][j]; }
    }
    return a.map((r) => r.slice(n));
  };
  const MUNIT = (d) => { const n = Math.trunc(toNum(d)); if (n < 1) fail("#VALUE!"); return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))); };
  const actions = {
    MMULT: ({ array1, array2 }) => MMULT(array1, array2),
    MDETERM: ({ array }) => MDETERM(array),
    MINVERSE: ({ array }) => MINVERSE(array),
    MUNIT: ({ dimension }) => MUNIT(dimension),
  };
  return { MMULT, MDETERM, MINVERSE, MUNIT, actions };
})();

// ======================================================================
// SECTION: formula-money-words.mjs
// ======================================================================
const M_formula_money_words = (() => {
  const { fail, toNum } = M_core_helpers;
  const BN = "শূন্য,এক,দুই,তিন,চার,পাঁচ,ছয়,সাত,আট,নয়,দশ,এগারো,বারো,তেরো,চৌদ্দ,পনেরো,ষোলো,সতেরো,আঠারো,উনিশ,বিশ,একুশ,বাইশ,তেইশ,চব্বিশ,পঁচিশ,ছাব্বিশ,সাতাশ,আটাশ,ঊনত্রিশ,ত্রিশ,একত্রিশ,বত্রিশ,তেত্রিশ,চৌত্রিশ,পঁয়ত্রিশ,ছত্রিশ,সাঁইত্রিশ,আটত্রিশ,ঊনচল্লিশ,চল্লিশ,একচল্লিশ,বিয়াল্লিশ,তেতাল্লিশ,চুয়াল্লিশ,পঁয়তাল্লিশ,ছেচল্লিশ,সাতচল্লিশ,আটচল্লিশ,ঊনপঞ্চাশ,পঞ্চাশ,একান্ন,বাহান্ন,তিপ্পান্ন,চুয়ান্ন,পঞ্চান্ন,ছাপ্পান্ন,সাতান্ন,আটান্ন,ঊনষাট,ষাট,একষট্টি,বাষট্টি,তেষট্টি,চৌষট্টি,পঁয়ষট্টি,ছেষট্টি,সাতষট্টি,আটষট্টি,ঊনসত্তর,সত্তর,একাত্তর,বাহাত্তর,তিয়াত্তর,চুয়াত্তর,পঁচাত্তর,ছিয়াত্তর,সাতাত্তর,আটাত্তর,ঊনআশি,আশি,একাশি,বিরাশি,তিরাশি,চুরাশি,পঁচাশি,ছিয়াশি,সাতাশি,অষ্টাশি,ঊননব্বই,নব্বই,একানব্বই,বিরানব্বই,তিরানব্বই,চুরানব্বই,পঁচানব্বই,ছিয়ানব্বই,সাতানব্বই,আটানব্বই,নিরানব্বই".split(",");
  function bnInt(n) {
    if (n === 0) return "শূন্য";
    const parts = [];
    const crore = Math.floor(n / 10000000); n %= 10000000;
    const lakh = Math.floor(n / 100000); n %= 100000;
    const thousand = Math.floor(n / 1000); n %= 1000;
    const hundred = Math.floor(n / 100); n %= 100;
    if (crore) parts.push(bnInt(crore) + " কোটি");
    if (lakh) parts.push(BN[lakh] + " লাখ");
    if (thousand) parts.push(BN[thousand] + " হাজার");
    if (hundred) parts.push(BN[hundred] + " শত");
    if (n) parts.push(BN[n]);
    return parts.join(" ");
  }
  const EN_A = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const EN_B = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  function en999(n) {
    const out = [];
    if (n >= 100) { out.push(EN_A[Math.floor(n / 100)] + " hundred"); n %= 100; }
    if (n > 0) out.push(n < 20 ? EN_A[n] : EN_B[Math.floor(n / 10)] + (n % 10 ? "-" + EN_A[n % 10] : ""));
    return out.join(" ");
  }
  function enInt(n) {
    if (n === 0) return "zero";
    const units = [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]];
    const out = [];
    for (const [size, name] of units) { const q = Math.floor(n / size); if (q) { out.push(en999(q) + " " + name); n -= q * size; } }
    if (n) out.push(en999(n));
    return out.join(" ");
  }
  function split(value) {
    const n = toNum(value);
    if (Math.abs(n) >= 1e12) fail("#NUM!");
    const cents = Math.round(Math.abs(n) * 100);
    return { neg: n < 0, whole: Math.floor(cents / 100), frac: cents % 100 };
  }
  function takaInWordsBn(value, unit = "টাকা", subunit = "পয়সা") {
    const { neg, whole, frac } = split(value);
    return (neg ? "ঋণাত্মক " : "") + bnInt(whole) + " " + unit + (frac ? " " + bnInt(frac) + " " + subunit : "") + " মাত্র";
  }
  function amountInWordsEn(value, unit = "Taka", subunit = "Poisha") {
    const { neg, whole, frac } = split(value);
    const s = (neg ? "minus " : "") + enInt(whole) + " " + unit + (frac ? " and " + enInt(frac) + " " + subunit : "") + " only";
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function banglaDigits(text) { return String(text ?? "").replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]); }
  const actions = {
    MONEY_TO_WORDS_BN: ({ value, unit, subunit }) => takaInWordsBn(value, unit, subunit),
    MONEY_TO_WORDS_EN: ({ value, currency, subcurrency }) => amountInWordsEn(value, currency, subcurrency),
    NUMBER_TO_BANGLA: ({ value }) => banglaDigits(value),
  };
  return { takaInWordsBn, amountInWordsEn, banglaDigits, actions };
})();

// ======================================================================
// SECTION: formula-regex.mjs
// ======================================================================
const M_formula_regex = (() => {
  const { fail, toText } = M_core_helpers;
  const MAX_PATTERN = 300, MAX_TEXT = 50000;
  // Guard against catastrophic backtracking (ReDoS): reject nested quantifiers such as (a+)+ , (.*)* , (\\w+)* and overlong input.
  const NESTED_QUANTIFIER = /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)[+*{]/;
  function build(pattern, flags) {
    const p = toText(pattern); if (p === "" || p.length > MAX_PATTERN || NESTED_QUANTIFIER.test(p)) fail("#VALUE!");
    try { return new RegExp(p, flags); } catch { return fail("#VALUE!"); }
  }
  const limit = (t) => { const x = toText(t); return x.length > MAX_TEXT ? fail("#VALUE!") : x; };
  const regexTest = (text, pattern, caseInsensitive = false) => build(pattern, caseInsensitive ? "iu" : "u").test(limit(text));
  const regexExtract = (text, pattern, group = 0, caseInsensitive = false) => {
    const m = build(pattern, caseInsensitive ? "iu" : "u").exec(limit(text));
    if (!m) fail("#N/A");
    const g = Math.trunc(Number(group));
    if (!Number.isInteger(g) || g < 0 || g >= m.length) fail("#VALUE!");
    return m[g] ?? "";
  };
  const regexReplace = (text, pattern, replacement, caseInsensitive = false) => limit(text).replace(build(pattern, (caseInsensitive ? "i" : "") + "gu"), toText(replacement));
  const actions = {
    REGEXTEST: ({ text, pattern, caseInsensitive }) => regexTest(text, pattern, caseInsensitive),
    REGEXEXTRACT: ({ text, pattern, group, caseInsensitive }) => regexExtract(text, pattern, group, caseInsensitive),
    REGEXREPLACE: ({ text, pattern, replacement, caseInsensitive }) => regexReplace(text, pattern, replacement, caseInsensitive),
  };
  return { regexTest, regexExtract, regexReplace, actions };
})();

// ======================================================================
// SECTION: formula-registry.mjs
// ======================================================================
const M_formula_registry = (() => {
  const { D } = M_formula_d_functions;
  const { regexTest, regexExtract, regexReplace } = M_formula_regex;
  const { BOND } = M_formula_bond;
  const { MDETERM } = M_formula_matrix;
  const { takaInWordsBn, amountInWordsEn } = M_formula_money_words;
  const { gregorianToBangla, gregorianToHijri, BANGLA_MONTH_NAME, BANGLA_WEEKDAY } = M_bangla_calendar;
  const { bijoyToUnicode } = M_bangla_text;
  // Bridge: connects the missing-features engine to lib/formula-core.mjs (same contract as formula-advanced-registry.mjs).







  const ERRORS = ["#VALUE!", "#N/A", "#NUM!", "#DIV/0!", "#REF!", "#NAME?", "#CALC!", "#NULL!", "#SPILL!"];
  const def = (min, max, run, grids = []) => ({ min, max, run, grids });
  const REG = {
    TAKAWORDS: def(1, 3, (v) => takaInWordsBn(v[0], v[1] || undefined, v[2] || undefined)),
    AMOUNTWORDS: def(1, 3, (v) => amountInWordsEn(v[0], v[1] || undefined, v[2] || undefined)),
    REGEXTEST: def(2, 3, (v) => regexTest(v[0], v[1], !!v[2])),
    REGEXEXTRACT: def(2, 4, (v) => regexExtract(v[0], v[1], v[2] ?? 0, !!v[3])),
    REGEXREPLACE: def(3, 4, (v) => regexReplace(v[0], v[1], v[2], !!v[3])),
    MDETERM: def(1, 1, (v) => MDETERM(v[0]), [0]),
    BANGLAMONTH: def(1, 1, (v) => BANGLA_MONTH_NAME(v[0])),
    BANGLAMONTHOF: def(1, 1, (v) => gregorianToBangla(v[0]).monthName),
    BANGLAWEEKDAY: def(1, 1, (v) => BANGLA_WEEKDAY(v[0])),
    BANGLADATE: def(1, 1, (v) => gregorianToBangla(v[0]).text),
    HIJRIDATE: def(1, 3, (v) => gregorianToHijri(v[0], v[1] ?? 0, v[2] || undefined).text),
    BIJOY2UNICODE: def(1, 1, (v) => bijoyToUnicode(v[0])),
  };
  for (const [name, fn] of Object.entries(D)) REG[name] = def(3, 3, (v) => fn(v[0], v[1], v[2]), [0, 2]);
  const bondArgs = { COUPPCD: [3, 4], COUPNCD: [3, 4], COUPNUM: [3, 4], COUPDAYBS: [3, 4], COUPDAYS: [3, 4], COUPDAYSNC: [3, 4], PRICE: [6, 7], YIELD: [6, 7], DURATION: [5, 6], MDURATION: [5, 6], ACCRINT: [6, 7], DISC: [4, 5], PRICEDISC: [4, 5], YIELDDISC: [4, 5], INTRATE: [4, 5], RECEIVED: [4, 5] };
  for (const [name, fn] of Object.entries(BOND)) { const [lo, hi] = bondArgs[name]; REG[name] = def(lo, hi, (v) => fn(...v)); }

  // Legacy Excel names -> modern equivalents (same maths, old argument order).
  const ALIAS_RENAME = {
    NORMDIST: "NORM.DIST", NORMINV: "NORM.INV", NORMSINV: "NORM.S.INV",
    BETAINV: "BETA.INV", BINOMDIST: "BINOM.DIST", EXPONDIST: "EXPON.DIST",
    GAMMADIST: "GAMMA.DIST", GAMMAINV: "GAMMA.INV", POISSON: "POISSON.DIST",
    COVAR: "COVARIANCE.P", CONFIDENCE: "CONFIDENCE.NORM", WEIBULL: "WEIBULL.DIST",
    CHIDIST: "CHISQ.DIST.RT", CHIINV: "CHISQ.INV.RT", FDIST: "F.DIST.RT",
    FINV: "F.INV.RT", TINV: "T.INV.2T",
  };
  // Legacy cumulative-only forms: append cumulative = TRUE.
  const ALIAS_APPEND_TRUE = { NORMSDIST: "NORM.S.DIST", LOGNORMDIST: "LOGNORM.DIST" };
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // ---- STAT: statistical functions with their own maths ----
  const STAT = {};
  const statDef = (min, max, run) => ({ min, max, run });
  const lgamma = (z) => {
    if (z < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * z))) - lgamma(1 - z);
    z -= 1;
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    let a = c[0];
    const t = z + 7.5;
    for (let i = 1; i < 9; i++) a += c[i] / (z + i);
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
  };
  const lnC = (n, k) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
  const numv = (v) => {
    if (typeof v === "number") return v;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "string") { const t = v.trim(); if (t === "") return 0; const n = Number(t); return Number.isFinite(n) ? n : NaN; }
    return NaN;
  };
  function runStat(node, helpers) {
    const spec = STAT[node.name];
    const { args, ev, readGrid, getCell, ctx, evalFn, expandRange } = helpers;
    if (args.length < spec.min || args.length > spec.max) return "#VALUE!";
    const fail = (code) => { throw new Error(code); };
    const x = {
      args, fail,
      n: (i) => { const v = ev(i); if (typeof v === "string" && ERRORS.includes(v)) fail(v); const r = numv(v); if (Number.isNaN(r)) fail("#VALUE!"); return r; },
      raw: (i) => ev(i),
      grid: (i) => { const g = readGrid(args[i], getCell, ctx); if (g === null) return null; if (g.error) fail(g.error); return g.rows; },
      nums: (i) => {
        const g = readGrid(args[i], getCell, ctx);
        if (g === null) return [x.n(i)];
        if (g.error) fail(g.error);
        const out = [];
        for (const row of g.rows) for (const v of row) { if (typeof v === "number") out.push(v); else if (typeof v === "string" && ERRORS.includes(v)) fail(v); }
        return out;
      },
      call: (name, ...vals) => {
        const r = evalFn({ kind: "call", name, args: vals.map((value) => ({ kind: "num", value })) }, getCell, expandRange);
        if (typeof r === "string" && ERRORS.includes(r)) fail(r);
        return r;
      },
    };
    try {
      const r = spec.run(x);
      if (typeof r === "number" && !Number.isFinite(r)) return "#NUM!";
      return r;
    } catch (e) {
      const msg = String(e?.message ?? e);
      for (const code of ERRORS) if (msg.includes(code)) return code;
      return "#VALUE!";
    }
  }
  const betacf = (a, b, x) => {
    const FPMIN = 1e-300;
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 3e-16) break;
    }
    return h;
  };
  const betaInc = (x, a, b) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  };
  const meanOf = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const varS = (v) => { const m = meanOf(v); return v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1); };
  // STAT-HELPERS-END
  const binomPmf = (k, n, p) => {
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    return Math.exp(lnC(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  };
  const binomInv = (x) => {
    const n = Math.trunc(x.n(0)), p = x.n(1), alpha = x.n(2);
    if (n < 0 || p < 0 || p > 1 || alpha < 0 || alpha > 1) x.fail("#NUM!");
    let cum = 0;
    for (let k = 0; k <= n; k++) { cum += binomPmf(k, n, p); if (cum >= alpha - 1e-12) return k; }
    return n;
  };
  STAT["BINOM.INV"] = statDef(3, 3, binomInv);
  STAT["CRITBINOM"] = statDef(3, 3, binomInv);
  const hyperRun = (x, cumulative) => {
    const k = Math.trunc(x.n(0)), n = Math.trunc(x.n(1)), K = Math.trunc(x.n(2)), N = Math.trunc(x.n(3));
    if (N <= 0 || n <= 0 || n > N || K <= 0 || K > N) x.fail("#NUM!");
    const lo = Math.max(0, n - N + K), hi = Math.min(n, K);
    if (k < lo || k > hi) x.fail("#NUM!");
    const pmf = (j) => Math.exp(lnC(K, j) + lnC(N - K, n - j) - lnC(N, n));
    if (!cumulative) return pmf(k);
    let cum = 0;
    for (let j = lo; j <= k; j++) cum += pmf(j);
    return Math.min(1, cum);
  };
  STAT["HYPGEOM.DIST"] = statDef(5, 5, (x) => hyperRun(x, x.n(4) !== 0));
  STAT["HYPGEOMDIST"] = statDef(4, 4, (x) => hyperRun(x, false));
  const negbinomRun = (x, cumulative) => {
    const f = Math.trunc(x.n(0)), r = Math.trunc(x.n(1)), p = x.n(2);
    if (f < 0 || r < 1 || p < 0 || p > 1) x.fail("#NUM!");
    const pmf = (j) => {
      if (p === 0) return 0;
      if (p === 1) return j === 0 ? 1 : 0;
      return Math.exp(lnC(j + r - 1, r - 1) + r * Math.log(p) + j * Math.log(1 - p));
    };
    if (!cumulative) return pmf(f);
    let cum = 0;
    for (let j = 0; j <= f; j++) cum += pmf(j);
    return Math.min(1, cum);
  };
  STAT["NEGBINOM.DIST"] = statDef(4, 4, (x) => negbinomRun(x, x.n(3) !== 0));
  STAT["NEGBINOMDIST"] = statDef(3, 3, (x) => negbinomRun(x, false));
  STAT["SKEW.P"] = statDef(1, 255, (x) => {
    const v = [];
    for (let i = 0; i < x.args.length; i++) v.push(...x.nums(i));
    if (v.length < 1) x.fail("#DIV/0!");
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
    if (sd === 0) x.fail("#DIV/0!");
    return v.reduce((a, b) => a + ((b - m) / sd) ** 3, 0) / v.length;
  });
  const varpaRun = (x) => {
    const v = [];
    for (let i = 0; i < x.args.length; i++) {
      const g = x.grid(i);
      if (g === null) { const r = x.raw(i); if (typeof r === "string" && ERRORS.includes(r)) x.fail(r); if (typeof r === "string" && !(r.trim() !== "" && Number.isFinite(Number(r)))) x.fail("#VALUE!"); v.push(x.n(i)); continue; }
      for (const row of g) for (const c of row) {
        if (typeof c === "number") v.push(c);
        else if (typeof c === "boolean") v.push(c ? 1 : 0);
        else if (typeof c === "string") {
          if (ERRORS.includes(c)) x.fail(c);
          if (c === "") continue;
          const u = c.toUpperCase();
          v.push(u === "TRUE" ? 1 : 0);
        }
      }
    }
    if (v.length < 1) x.fail("#DIV/0!");
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    return v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length;
  };
  STAT["VARPA"] = statDef(1, 255, varpaRun);
  STAT["STDEVPA"] = statDef(1, 255, (x) => Math.sqrt(varpaRun(x)));
  STAT["CONFIDENCE.T"] = statDef(3, 3, (x) => {
    const alpha = x.n(0), sd = x.n(1), size = Math.trunc(x.n(2));
    if (alpha <= 0 || alpha >= 1 || sd <= 0 || size < 1) x.fail("#NUM!");
    if (size === 1) x.fail("#DIV/0!");
    return x.call("T.INV.2T", alpha, size - 1) * sd / Math.sqrt(size);
  });
  const zTest = (x) => {
    const v = x.nums(0);
    const x0 = x.n(1);
    if (v.length < 1) x.fail("#N/A");
    let sigma;
    if (x.args.length > 2) { sigma = x.n(2); if (sigma <= 0) x.fail("#NUM!"); }
    else { if (v.length < 2) x.fail("#DIV/0!"); sigma = Math.sqrt(varS(v)); if (sigma === 0) x.fail("#DIV/0!"); }
    const z = (meanOf(v) - x0) / (sigma / Math.sqrt(v.length));
    return x.call("NORM.S.DIST", -z, 1);
  };
  STAT["Z.TEST"] = statDef(2, 3, zTest);
  STAT["ZTEST"] = statDef(2, 3, zTest);
  const tTest = (x) => {
    const a = x.nums(0), b = x.nums(1);
    const tails = Math.trunc(x.n(2)), type = Math.trunc(x.n(3));
    if ((tails !== 1 && tails !== 2) || type < 1 || type > 3) x.fail("#NUM!");
    let t, df;
    if (type === 1) {
      if (a.length !== b.length) x.fail("#N/A");
      if (a.length < 2) x.fail("#DIV/0!");
      const d = a.map((v, i) => v - b[i]);
      const se = Math.sqrt(varS(d) / d.length);
      if (se === 0) x.fail("#DIV/0!");
      t = meanOf(d) / se; df = d.length - 1;
    } else {
      if (a.length < 2 || b.length < 2) x.fail("#DIV/0!");
      const n1 = a.length, n2 = b.length, v1 = varS(a), v2 = varS(b);
      if (type === 2) {
        const pooled = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
        const se = Math.sqrt(pooled * (1 / n1 + 1 / n2));
        if (se === 0) x.fail("#DIV/0!");
        t = (meanOf(a) - meanOf(b)) / se; df = n1 + n2 - 2;
      } else {
        const q1 = v1 / n1, q2 = v2 / n2;
        if (q1 + q2 === 0) x.fail("#DIV/0!");
        t = (meanOf(a) - meanOf(b)) / Math.sqrt(q1 + q2);
        df = (q1 + q2) ** 2 / (q1 ** 2 / (n1 - 1) + q2 ** 2 / (n2 - 1));
      }
    }
    const p2 = betaInc(df / (df + t * t), df / 2, 0.5);
    return tails === 1 ? p2 / 2 : p2;
  };
  STAT["T.TEST"] = statDef(4, 4, tTest);
  STAT["TTEST"] = statDef(4, 4, tTest);
  const fTest = (x) => {
    const a = x.nums(0), b = x.nums(1);
    if (a.length < 2 || b.length < 2) x.fail("#DIV/0!");
    const v1 = varS(a), v2 = varS(b);
    if (v1 === 0 || v2 === 0) x.fail("#DIV/0!");
    const f = v1 / v2, d1 = a.length - 1, d2 = b.length - 1;
    const pRT = betaInc(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
    return Math.min(1, 2 * Math.min(pRT, 1 - pRT));
  };
  STAT["F.TEST"] = statDef(2, 2, fTest);
  STAT["FTEST"] = statDef(2, 2, fTest);
  const chiTest = (x) => {
    const A = x.grid(0), E = x.grid(1);
    if (A === null || E === null) x.fail("#N/A");
    const r = A.length, c = A[0].length;
    if (E.length !== r || E[0].length !== c) x.fail("#N/A");
    let chi = 0;
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
      const a = A[i][j], e = E[i][j];
      if (typeof a !== "number" || typeof e !== "number") x.fail("#VALUE!");
      if (e === 0) x.fail("#DIV/0!");
      chi += (a - e) ** 2 / e;
    }
    const df = r > 1 && c > 1 ? (r - 1) * (c - 1) : r === 1 ? c - 1 : r - 1;
    if (df < 1) x.fail("#N/A");
    return x.call("CHISQ.DIST.RT", chi, df);
  };
  STAT["CHISQ.TEST"] = statDef(2, 2, chiTest);
  STAT["CHITEST"] = statDef(2, 2, chiTest);
  STAT["PROB"] = statDef(3, 4, (x) => {
    const xs = x.nums(0), ps = x.nums(1);
    if (xs.length !== ps.length) x.fail("#N/A");
    if (ps.some((q) => q <= 0 || q > 1)) x.fail("#NUM!");
    if (Math.abs(ps.reduce((a, b) => a + b, 0) - 1) > 1e-9) x.fail("#NUM!");
    const lo = x.n(2);
    const hi = x.args.length > 3 ? x.n(3) : null;
    let sum = 0;
    for (let i = 0; i < xs.length; i++) {
      if (hi === null ? xs[i] === lo : xs[i] >= lo && xs[i] <= hi) sum += ps[i];
    }
    return sum;
  });
  // STAT-ENTRIES-END
  const MISSING_FUNCTION_NAMES = [...Object.keys(REG), ...Object.keys(ALIAS_RENAME), ...Object.keys(ALIAS_APPEND_TRUE), "TDIST", ...Object.keys(STAT)];
  function evalMissingFunction(node, helpers) {
    if (hasOwn(STAT, node.name)) return runStat(node, helpers);
    if (hasOwn(ALIAS_RENAME, node.name)) {
      return helpers.evalFn({ ...node, name: ALIAS_RENAME[node.name] }, helpers.getCell, helpers.expandRange);
    }
    if (hasOwn(ALIAS_APPEND_TRUE, node.name)) {
      return helpers.evalFn({ ...node, name: ALIAS_APPEND_TRUE[node.name], args: [...node.args, { kind: "num", value: 1 }] }, helpers.getCell, helpers.expandRange);
    }
    if (node.name === "TDIST") {
      if (node.args.length !== 3) return "#VALUE!";
      if (helpers.ev(0) < 0) return "#NUM!";
      const tails = helpers.ev(2);
      const target = tails === 1 ? "T.DIST.RT" : tails === 2 ? "T.DIST.2T" : null;
      if (!target) return "#NUM!";
      return helpers.evalFn({ ...node, name: target, args: node.args.slice(0, 2) }, helpers.getCell, helpers.expandRange);
    }
    const spec = Object.prototype.hasOwnProperty.call(REG, node.name) ? REG[node.name] : undefined;
    if (!spec) return undefined;
    const { args, ev, readGrid, getCell, ctx } = helpers;
    if (args.length < spec.min || args.length > spec.max) return "#VALUE!";
    const vals = [];
    for (let i = 0; i < args.length; i++) {
      let v;
      if (spec.grids.includes(i)) { const g = readGrid(args[i], getCell, ctx); if (!g) { v = ev(i); } else if (g.error) return g.error; else v = g.rows; }
      else v = ev(i);
      if (typeof v === "string" && ERRORS.includes(v)) return v;
      vals.push(v);
    }
    try {
      const r = spec.run(vals);
      if (typeof r === "number" && !Number.isFinite(r)) return "#NUM!";
      return r;
    } catch (e) {
      const msg = String(e?.message ?? e);
      for (const code of ERRORS) if (msg.includes(code)) return code;
      return "#VALUE!";
    }
  }
  return { MISSING_FUNCTION_NAMES, evalMissingFunction, default: REG };
})();

// ======================================================================
// SECTION: ui-command-palette.mjs
// ======================================================================
const M_ui_command_palette = (() => {
  const { fail } = M_core_helpers;
  // commands: [{ id, title, keywords?, shortcut?, group? }]. page.tsx maps command id -> its existing action handler.
  const norm = (t) => String(t ?? "").toLowerCase().normalize("NFC");
  function score(cmd, q) {
    const title = norm(cmd.title), kw = (cmd.keywords ?? []).map(norm).join(" "); if (!q) return 1;
    if (title === q) return 100; if (title.startsWith(q)) return 80; if (title.split(/\s+/).some((w) => w.startsWith(q))) return 60; if (title.includes(q)) return 40; if (kw.includes(q)) return 20;
    let i = 0; for (const ch of title) if (ch === q[i]) i++; return i === q.length ? 5 : 0; // fuzzy subsequence
  }
  function searchCommands(commands, query, limit = 20) {
    const q = norm(query).trim();
    return commands.map((c) => ({ c, s: score(c, q) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || a.c.title.localeCompare(b.c.title)).slice(0, limit).map((x) => x.c);
  }
  function findCommand(commands, id) { const c = commands.find((x) => x.id === id); return c ?? fail("#NAME?"); }
  const actions = { SEARCH_COMMANDS: ({ commands, query, limit }) => searchCommands(commands, query, limit), FIND_COMMAND: ({ commands, id }) => findCommand(commands, id) };
  return { searchCommands, findCommand, actions };
})();

// ======================================================================
// SECTION: ui-slicer.mjs
// ======================================================================
const M_ui_slicer = (() => {
  const { fail, matrix, unique } = M_core_helpers;
  // Slicer state is a plain object so page.tsx can keep it in React state.
  const createSlicer = (field, id = `slicer-${field}`) => ({ id, field, selected: [] });
  function slicerItems(rows, field) {
    const m = matrix(rows); const i = m[0].findIndex((h) => String(h) === String(field)); if (i < 0) fail("#REF!");
    return unique(m.slice(1).map((r) => r[i])).map((value) => ({ value, count: m.slice(1).filter((r) => r[i] === value).length }));
  }
  function applySlicers(rows, slicers) {
    const m = matrix(rows); const head = m[0]; let body = m.slice(1);
    for (const s of slicers) { if (!s.selected.length) continue; const i = head.findIndex((h) => String(h) === String(s.field)); if (i < 0) fail("#REF!"); const set = new Set(s.selected.map(String)); body = body.filter((r) => set.has(String(r[i]))); }
    return [head, ...body];
  }
  const toggleItem = (slicer, value, multi = false) => ({ ...slicer, selected: slicer.selected.map(String).includes(String(value)) ? slicer.selected.filter((v) => String(v) !== String(value)) : multi ? [...slicer.selected, value] : [value] });
  const clearSlicer = (slicer) => ({ ...slicer, selected: [] });
  const actions = { CREATE_SLICER: ({ field, id }) => createSlicer(field, id), SLICER_ITEMS: ({ rows, field }) => slicerItems(rows, field), APPLY_SLICERS: ({ rows, slicers }) => applySlicers(rows, slicers), TOGGLE_SLICER_ITEM: ({ slicer, value, multi }) => toggleItem(slicer, value, multi) };
  return { createSlicer, slicerItems, applySlicers, toggleItem, clearSlicer, actions };
})();

// ======================================================================
// SECTION: index.mjs
// ======================================================================
const M_index = (() => {
  const money = M_formula_money_words;
  const dfun = M_formula_d_functions;
  const rx = M_formula_regex;
  const ci = M_formula_cell_info;
  const lam = M_formula_lambda_family;
  const mx = M_formula_matrix;
  const bond = M_formula_bond;
  const img = M_formula_image;
  const table = M_data_excel_table;
  const ttc = M_data_text_to_columns;
  const ff = M_data_flash_fill;
  const af = M_data_advanced_filter;
  const gts = M_data_go_to_special;
  const tl = M_chart_trendline;
  const ax = M_chart_secondary_axis;
  const sp = M_chart_special_types;
  const cx = M_chart_xlsx_export;
  const bn = M_bangla_calendar;
  const bt = M_bangla_text;
  const ods = M_file_ods;
  const ex = M_file_export;
  const cp = M_ui_command_palette;
  const sl = M_ui_slicer;
  // ALIMXL missing-features engine entry. page.tsx (manager) calls runFeature(); modules here do the work.
























  const registry = { ...money.actions, ...dfun.actions, ...rx.actions, ...ci.actions, ...lam.actions, ...mx.actions, ...bond.actions, ...img.actions, ...table.actions, ...ttc.actions, ...ff.actions, ...af.actions, ...gts.actions, ...tl.actions, ...ax.actions, ...sp.actions, ...cx.actions, ...bn.actions, ...bt.actions, ...ods.actions, ...ex.actions, ...cp.actions, ...sl.actions };

  function listFeatures() { return Object.keys(registry).sort(); }
  function hasFeature(id) { return Object.prototype.hasOwnProperty.call(registry, id); }
  function runFeature(id, payload = {}) {
    if (!hasFeature(id)) return { ok: false, id, error: "UNKNOWN_FEATURE" };
    try { return { ok: true, id, result: registry[id](payload ?? {}) }; }
    catch (e) { return { ok: false, id, error: String(e?.message ?? e) }; }
  }
  return { listFeatures, hasFeature, runFeature, default: { listFeatures, hasFeature, runFeature } };
})();

// ======================================================================
// SECTION: spill-registry.mjs
// ======================================================================
const M_spill_registry = (() => {
  const { MMULT, MINVERSE, MUNIT } = M_formula_matrix;
  // Spill (array-result) functions of the missing-features engine. Same contract as evaluateAdvancedSpill in formula-advanced-1.mjs.


  const MISSING_SPILL_NAMES = ["MMULT", "MINVERSE", "MUNIT"];
  const SET = new Set(MISSING_SPILL_NAMES);
  const ERRORS = ["#NULL!", "#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#NUM!", "#N/A", "#SPILL!", "#CALC!", "#CIRCULAR!", "#ERROR!"];
  const MAX_CELLS = 1_000_000;
  const rowsOf = (g) => (Array.isArray(g) ? g : g?.rows ?? g?.values);
  const wrap = (rows) => (!rows.length || !rows[0].length ? "#CALC!" : rows.length * rows[0].length > MAX_CELLS ? "#NUM!" : createArrayResult(rows) ?? "#CALC!");
  function guard(fn) {
    try { return fn(); }
    catch (e) { const m = String(e?.message ?? e); return ERRORS.find((c) => m.includes(c)) ?? "#VALUE!"; }
  }
  function evaluateMissingSpill(name, args, context) {
    if (!SET.has(name)) return null;
    if (!Array.isArray(args) || !context) return "#VALUE!";
    const { getGrid, getValue } = context;
    return guard(() => {
      switch (name) {
        case "MMULT": { if (args.length !== 2) return "#VALUE!"; const a = rowsOf(getGrid(args[0])), b = rowsOf(getGrid(args[1])); if (!a || !b) return "#VALUE!"; return wrap(MMULT(a, b)); }
        case "MINVERSE": { if (args.length !== 1) return "#VALUE!"; const a = rowsOf(getGrid(args[0])); if (!a) return "#VALUE!"; return wrap(MINVERSE(a)); }
        case "MUNIT": { if (args.length !== 1) return "#VALUE!"; const n = getValue(args[0]); if (typeof n === "string" && ERRORS.includes(n)) return n; return wrap(MUNIT(n)); }
        default: return null;
      }
    });
  }
  return { MISSING_SPILL_NAMES, evaluateMissingSpill, default: { MISSING_SPILL_NAMES, evaluateMissingSpill } };
})();

// ======================================================================
// PUBLIC API
// ======================================================================
export const { runFeature, listFeatures, hasFeature } = M_index;
export const { evalMissingFunction, MISSING_FUNCTION_NAMES } = M_formula_registry;
export const { evaluateMissingSpill, MISSING_SPILL_NAMES } = M_spill_registry;
export const { buildOds, buildOdsContent, readOds } = M_file_ods;
export const { buildChartXml, buildDrawingXml, buildDrawingRels, injectCharts } = M_chart_xlsx_export;
export const { zipStore, crc32 } = M_core_zip;
export const { searchCommands } = M_ui_command_palette;
export const { applySlicers, slicerItems } = M_ui_slicer;
export const { gregorianToBangla, banglaToGregorian, gregorianToHijri } = M_bangla_calendar;
export const { bijoyToUnicode } = M_bangla_text;
export const { takaInWordsBn, amountInWordsEn } = M_formula_money_words;
const missingFeaturesApi = { runFeature, listFeatures, hasFeature };
export default missingFeaturesApi;
