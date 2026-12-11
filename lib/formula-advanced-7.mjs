/**
 * ALIMXL Advanced Formula Module 7 (v2) - byte text, East-Asian width, URL, Thai
 * baht text, T-bill price, VDB depreciation and EUROCONVERT.
 *
 * Excel functions: LEFTB, RIGHTB, MIDB, LENB, FINDB, SEARCHB, REPLACEB, ASC, DBCS,
 * JIS, PHONETIC, ENCODEURL, BAHTTEXT, TBILLPRICE, VDB, EUROCONVERT
 *
 * Byte functions follow Excel with a non-DBCS default language: one character is
 * one byte, so LEFTB = LEFT, LENB = LEN and so on. Call setDbcsMode(true) to count
 * full-width / East-Asian wide characters as two bytes (Excel with a DBCS language).
 *
 * Synchronous. Errors are thrown as "#CODE!" messages; the registry turns them
 * into Excel error values.
 */

const NUM_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function fail(code) {
  throw new Error(code);
}

let DBCS_MODE = false;

export function setDbcsMode(on) {
  DBCS_MODE = Boolean(on);
}

export function getDbcsMode() {
  return DBCS_MODE;
}

function toText(value) {
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") return String(Number(value.toPrecision(15)));
  return String(value ?? "");
}

function toNumber(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    return value;
  }
  if (typeof value === "boolean") return value ? 1 : 0;
  const text = String(value ?? "").trim();
  if (text === "") return 0;
  if (!NUM_RE.test(text)) fail("#VALUE!");
  return Number(text);
}

function toInt(value) {
  return Math.trunc(toNumber(value));
}

// ---------------------------------------------------------------- byte text

function isWide(cp) {
  return (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe6f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6)
  );
}

function unitCost(ch) {
  return DBCS_MODE && isWide(ch.codePointAt(0)) ? 2 : 1;
}

function byteTokens(text) {
  const tokens = [];
  for (const ch of Array.from(text)) {
    tokens.push({ ch, first: true });
    if (unitCost(ch) === 2) tokens.push({ ch, first: false });
  }
  return tokens;
}

function tokensToText(tokens, from, to) {
  let out = "";
  const end = Math.min(to, tokens.length);
  for (let i = Math.max(0, from); i < end; i += 1) {
    const t = tokens[i];
    if (!t.first) {
      out += " ";
    } else if (unitCost(t.ch) === 2) {
      if (i + 1 < end) {
        out += t.ch;
        i += 1;
      } else {
        out += " ";
      }
    } else {
      out += t.ch;
    }
  }
  return out;
}

function evalLeftB(args) {
  const text = toText(args[0]);
  const n = args.length > 1 ? toInt(args[1]) : 1;
  if (n < 0) fail("#VALUE!");
  return tokensToText(byteTokens(text), 0, n);
}

function evalRightB(args) {
  const text = toText(args[0]);
  const n = args.length > 1 ? toInt(args[1]) : 1;
  if (n < 0) fail("#VALUE!");
  const tokens = byteTokens(text);
  return tokensToText(tokens, Math.max(0, tokens.length - n), tokens.length);
}

function evalMidB(args) {
  const text = toText(args[0]);
  const start = toInt(args[1]);
  const n = toInt(args[2]);
  if (start < 1 || n < 0) fail("#VALUE!");
  return tokensToText(byteTokens(text), start - 1, start - 1 + n);
}

function evalLenB(args) {
  return byteTokens(toText(args[0])).length;
}

function unitIndexFromByte(tokens, bytePos) {
  let units = 0;
  for (let i = 0; i < tokens.length && i < bytePos; i += 1) {
    if (tokens[i].first) units += 1;
  }
  return units;
}

function byteOffsetOfUnit(units, unitIndex) {
  let bytes = 0;
  for (let i = 0; i < unitIndex; i += 1) bytes += unitCost(units[i]);
  return bytes;
}

function evalFindB(args) {
  const find = toText(args[0]);
  const within = toText(args[1]);
  const start = args.length > 2 ? toInt(args[2]) : 1;
  const tokens = byteTokens(within);
  if (start < 1 || start > Math.max(tokens.length, 1)) fail("#VALUE!");
  const units = Array.from(within);
  const findUnits = Array.from(find);
  const from = unitIndexFromByte(tokens, start - 1);
  if (findUnits.length === 0) return start;
  for (let i = from; i + findUnits.length <= units.length; i += 1) {
    let ok = true;
    for (let k = 0; k < findUnits.length; k += 1) {
      if (units[i + k] !== findUnits[k]) {
        ok = false;
        break;
      }
    }
    if (ok) return byteOffsetOfUnit(units, i) + 1;
  }
  fail("#VALUE!");
}

function wildcardToRegExp(pattern) {
  let source = "";
  const chars = Array.from(pattern);
  for (let i = 0; i < chars.length; i += 1) {
    const c = chars[i];
    if (c === "~" && i + 1 < chars.length) {
      i += 1;
      source += chars[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    } else if (c === "*") {
      source += "[\\s\\S]*?";
    } else if (c === "?") {
      source += "[\\s\\S]";
    } else {
      source += c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(source, "iu");
}

function evalSearchB(args) {
  const find = toText(args[0]);
  const within = toText(args[1]);
  const start = args.length > 2 ? toInt(args[2]) : 1;
  const tokens = byteTokens(within);
  if (start < 1 || start > Math.max(tokens.length, 1)) fail("#VALUE!");
  const units = Array.from(within);
  const from = unitIndexFromByte(tokens, start - 1);
  const rest = units.slice(from).join("");
  const match = wildcardToRegExp(find).exec(rest);
  if (!match) fail("#VALUE!");
  const unitsBefore = Array.from(rest.slice(0, match.index)).length;
  return byteOffsetOfUnit(units, from + unitsBefore) + 1;
}

function evalReplaceB(args) {
  const oldText = toText(args[0]);
  const start = toInt(args[1]);
  const n = toInt(args[2]);
  const newText = toText(args[3]);
  if (start < 1 || n < 0) fail("#VALUE!");
  const tokens = byteTokens(oldText);
  return tokensToText(tokens, 0, start - 1) + newText + tokensToText(tokens, start - 1 + n, tokens.length);
}

// ------------------------------------------------- full-width / half-width

const HALF_KATA_START = 0xff61;
const HALF_KATA_END = 0xff9f;
const HALF_TO_FULL = new Map();
const FULL_TO_HALF = new Map();

(function buildKanaTables() {
  for (let cp = HALF_KATA_START; cp <= HALF_KATA_END; cp += 1) {
    const half = String.fromCodePoint(cp);
    const full = half.normalize("NFKC");
    if (full !== half && Array.from(full).length === 1) {
      HALF_TO_FULL.set(half, full);
      if (cp !== 0xff9e && cp !== 0xff9f) FULL_TO_HALF.set(full, half);
    }
  }
  for (let cp = HALF_KATA_START; cp <= HALF_KATA_END; cp += 1) {
    const half = String.fromCodePoint(cp);
    for (const mark of ["\uff9e", "\uff9f"]) {
      const composed = (half + mark).normalize("NFKC");
      if (Array.from(composed).length === 1 && composed !== HALF_TO_FULL.get(half)) {
        FULL_TO_HALF.set(composed, half + mark);
      }
    }
  }
})();

const FULL_SYMBOLS = new Map([
  ["\uffe0", "\u00a2"], ["\uffe1", "\u00a3"], ["\uffe2", "\u00ac"],
  ["\uffe3", "\u00af"], ["\uffe4", "\u00a6"], ["\uffe5", "\u00a5"], ["\uffe6", "\u20a9"],
]);

function toHalfWidth(text) {
  let out = "";
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0);
    if (cp >= 0xff01 && cp <= 0xff5e) out += String.fromCodePoint(cp - 0xfee0);
    else if (cp === 0x3000) out += " ";
    else if (FULL_SYMBOLS.has(ch)) out += FULL_SYMBOLS.get(ch);
    else if (FULL_TO_HALF.has(ch)) out += FULL_TO_HALF.get(ch);
    else out += ch;
  }
  return out;
}

function toFullWidth(text) {
  const chars = Array.from(text);
  let out = "";
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const cp = ch.codePointAt(0);
    if (cp === 0x20) {
      out += "\u3000";
    } else if (cp >= 0x21 && cp <= 0x7e) {
      out += String.fromCodePoint(cp + 0xfee0);
    } else if (cp >= HALF_KATA_START && cp <= HALF_KATA_END && HALF_TO_FULL.has(ch)) {
      const next = chars[i + 1];
      if (next === "\uff9e" || next === "\uff9f") {
        const composed = (ch + next).normalize("NFKC");
        if (Array.from(composed).length === 1 && composed !== HALF_TO_FULL.get(ch)) {
          out += composed;
          i += 1;
          continue;
        }
      }
      out += HALF_TO_FULL.get(ch);
    } else {
      out += ch;
    }
  }
  return out;
}

function evalAsc(args) {
  return toHalfWidth(toText(args[0]));
}

function evalDbcs(args) {
  return toFullWidth(toText(args[0]));
}

function evalPhonetic(args) {
  return toText(args[0]);
}

function evalEncodeUrl(args) {
  return encodeURIComponent(toText(args[0])).replace(
    /[!'()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
  );
}

// ------------------------------------------------------------- BAHTTEXT

const TH_DIGITS = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
const TH_PLACES = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];

function thaiGroup(group, hasHigher) {
  const text = String(group).padStart(6, "0");
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    const place = 5 - i;
    const d = Number(text[i]);
    if (d === 0) continue;
    if (place === 0) {
      out += d === 1 ? (group > 1 || hasHigher ? "เอ็ด" : "หนึ่ง") : TH_DIGITS[d];
    } else if (place === 1) {
      out += d === 1 ? "สิบ" : d === 2 ? "ยี่สิบ" : TH_DIGITS[d] + "สิบ";
    } else {
      out += TH_DIGITS[d] + TH_PLACES[place];
    }
  }
  return out;
}

function thaiInteger(value) {
  if (value === 0n) return TH_DIGITS[0];
  const groups = [];
  let rest = value;
  while (rest > 0n) {
    groups.unshift(Number(rest % 1000000n));
    rest /= 1000000n;
  }
  let out = "";
  for (let i = 0; i < groups.length; i += 1) {
    const hasHigher = groups.slice(0, i).some((g) => g > 0);
    out += thaiGroup(groups[i], hasHigher);
    if (i < groups.length - 1) out += "ล้าน";
  }
  return out;
}

function evalBahtText(args) {
  const n = toNumber(args[0]);
  const abs = Math.abs(n);
  if (abs >= 9e15) fail("#VALUE!");
  let baht = BigInt(Math.trunc(abs));
  let satang = Math.round((abs - Math.trunc(abs)) * 100);
  if (satang >= 100) {
    baht += 1n;
    satang -= 100;
  }
  const sign = n < 0 && (baht > 0n || satang > 0) ? "ลบ" : "";
  if (baht === 0n && satang === 0) return "ศูนย์บาทถ้วน";
  if (baht === 0n) return sign + thaiGroup(satang, false) + "สตางค์";
  const bahtText = thaiInteger(baht) + "บาท";
  if (satang === 0) return sign + bahtText + "ถ้วน";
  return sign + bahtText + thaiGroup(satang, false) + "สตางค์";
}

// ---------------------------------------------------------- TBILLPRICE

const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);

function toSerial(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    return Math.floor(value);
  }
  if (typeof value === "boolean") fail("#VALUE!");
  const text = String(value ?? "").trim();
  if (NUM_RE.test(text)) return Math.floor(Number(text));
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (iso) return Math.round((Date.UTC(+iso[1], +iso[2] - 1, +iso[3]) - EXCEL_EPOCH_MS) / 86400000);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (us) return Math.round((Date.UTC(+us[3], +us[1] - 1, +us[2]) - EXCEL_EPOCH_MS) / 86400000);
  fail("#VALUE!");
}

function evalTBillPrice(args) {
  const settlement = toSerial(args[0]);
  const maturity = toSerial(args[1]);
  const discount = toNumber(args[2]);
  if (settlement >= maturity || discount <= 0) fail("#NUM!");
  const days = maturity - settlement;
  if (days > 365) fail("#NUM!");
  return 100 * (1 - (discount * days) / 360);
}

// ----------------------------------------------------------------- VDB

function ddbPeriod(cost, salvage, life, period, factor) {
  let rate = factor / life;
  let oldValue;
  if (rate >= 1) {
    rate = 1;
    oldValue = period === 1 ? cost : 0;
  } else {
    oldValue = cost * Math.pow(1 - rate, period - 1);
  }
  let newValue = cost * Math.pow(1 - rate, period);
  if (newValue < salvage) newValue = salvage;
  return Math.max(oldValue - newValue, 0);
}

function vdbSwitching(cost, salvage, life, life1, period, factor) {
  let total = 0;
  const loopEnd = Math.ceil(period);
  let remaining = cost - salvage;
  let straight = 0;
  let useStraight = false;
  for (let i = 1; i <= loopEnd; i += 1) {
    let term;
    if (!useStraight) {
      const ddb = ddbPeriod(cost, salvage, life, i, factor);
      straight = remaining / (life1 - (i - 1));
      if (straight > ddb) {
        term = straight;
        useStraight = true;
      } else {
        term = ddb;
        remaining -= ddb;
      }
    } else {
      term = straight;
    }
    if (i === loopEnd) term *= period + 1 - loopEnd;
    total += term;
  }
  return total;
}

function evalVdb(args) {
  const cost = toNumber(args[0]);
  const salvage = toNumber(args[1]);
  const life = toNumber(args[2]);
  let start = toNumber(args[3]);
  let end = toNumber(args[4]);
  const factor = args.length > 5 && args[5] !== "" ? toNumber(args[5]) : 2;
  let noSwitch = false;
  if (args.length > 6 && args[6] !== "") {
    const v = args[6];
    noSwitch = typeof v === "boolean" ? v : toNumber(v) !== 0;
  }
  if (start < 0 || end < start || end > life || cost < 0 || salvage < 0 || factor <= 0 || life <= 0) fail("#NUM!");

  if (noSwitch) {
    const intStart = Math.floor(start);
    const intEnd = Math.ceil(end);
    let total = 0;
    for (let i = intStart + 1; i <= intEnd; i += 1) {
      let term = ddbPeriod(cost, salvage, life, i, factor);
      if (i === intStart + 1) term *= Math.min(end, intStart + 1) - start;
      else if (i === intEnd) term *= end + 1 - intEnd;
      total += term;
    }
    return total;
  }

  let life1 = life;
  let adjustedCost = cost;
  if (start !== Math.floor(start) && factor > 1 && start >= life / 2) {
    const part = start - life / 2;
    start = life / 2;
    end -= part;
    life1 += 1;
  }
  adjustedCost -= vdbSwitching(adjustedCost, salvage, life, life1, start, factor);
  return vdbSwitching(adjustedCost, salvage, life, life - start, end - start, factor);
}

// --------------------------------------------------------- EUROCONVERT

const EURO_RATES = {
  ATS: 13.7603, BEF: 40.3399, DEM: 1.95583, ESP: 166.386, EUR: 1, FIM: 5.94573,
  FRF: 6.55957, GRD: 340.75, IEP: 0.787564, ITL: 1936.27, LUF: 40.3399, NLG: 2.20371, PTE: 200.482,
};
const EURO_DECIMALS = { BEF: 0, ESP: 0, GRD: 0, ITL: 0, LUF: 0, PTE: 0 };

function roundHalfUp(value, digits) {
  const f = Math.pow(10, digits);
  const scaled = Math.abs(value) * f;
  const rounded = Math.floor(scaled + 0.5 + 1e-9);
  return (Math.sign(value) * rounded) / f;
}

function evalEuroConvert(args) {
  const amount = toNumber(args[0]);
  const source = toText(args[1]).trim().toUpperCase();
  const target = toText(args[2]).trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(EURO_RATES, source)) fail("#VALUE!");
  if (!Object.prototype.hasOwnProperty.call(EURO_RATES, target)) fail("#VALUE!");
  let full = false;
  if (args.length > 3 && args[3] !== "") {
    const v = args[3];
    full = typeof v === "boolean" ? v : toNumber(v) !== 0;
  }
  let triangulation = null;
  if (args.length > 4 && args[4] !== "") {
    triangulation = toInt(args[4]);
    if (triangulation < 3) fail("#NUM!");
  }
  if (source === target) {
    return full ? amount : roundHalfUp(amount, EURO_DECIMALS[target] ?? 2);
  }
  let euro = source === "EUR" ? amount : amount / EURO_RATES[source];
  if (source !== "EUR" && target !== "EUR" && triangulation !== null) {
    euro = roundHalfUp(euro, triangulation);
  }
  const result = target === "EUR" ? euro : euro * EURO_RATES[target];
  return full ? result : roundHalfUp(result, EURO_DECIMALS[target] ?? 2);
}

// -------------------------------------------------------------- registry

function def(name, category, description, minArgs, maxArgs, evaluate) {
  return [name, { name, category, description, minArgs, maxArgs, evaluate }];
}

export const ADVANCED_FORMULA_FUNCTIONS_7 = Object.fromEntries([
  def("LEFTB", "Text", "Returns the leftmost bytes of a text value.", 1, 2, evalLeftB),
  def("RIGHTB", "Text", "Returns the rightmost bytes of a text value.", 1, 2, evalRightB),
  def("MIDB", "Text", "Returns bytes from the middle of a text value.", 3, 3, evalMidB),
  def("LENB", "Text", "Returns the number of bytes in a text value.", 1, 1, evalLenB),
  def("FINDB", "Text", "Finds one text value within another (case-sensitive, byte positions).", 2, 3, evalFindB),
  def("SEARCHB", "Text", "Finds one text value within another (wildcards, byte positions).", 2, 3, evalSearchB),
  def("REPLACEB", "Text", "Replaces bytes within text.", 4, 4, evalReplaceB),
  def("ASC", "Text", "Changes full-width characters to half-width.", 1, 1, evalAsc),
  def("DBCS", "Text", "Changes half-width characters to full-width.", 1, 1, evalDbcs),
  def("JIS", "Text", "Changes half-width characters to full-width.", 1, 1, evalDbcs),
  def("PHONETIC", "Text", "Returns the phonetic text of a value (the text itself when no furigana exists).", 1, 1, evalPhonetic),
  def("ENCODEURL", "Web", "Returns a URL-encoded string.", 1, 1, evalEncodeUrl),
  def("BAHTTEXT", "Text", "Converts a number to Thai baht text.", 1, 1, evalBahtText),
  def("TBILLPRICE", "Financial", "Returns the price per $100 face value for a Treasury bill.", 3, 3, evalTBillPrice),
  def("VDB", "Financial", "Returns depreciation over a period using the variable declining balance method.", 5, 7, evalVdb),
  def("EUROCONVERT", "Financial", "Converts between euro and the fixed-rate legacy euro currencies.", 3, 5, evalEuroConvert),
]);

export default ADVANCED_FORMULA_FUNCTIONS_7;
