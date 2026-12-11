/**
 * ALIMXL - lambda / array functions for the spill engine (text arguments).
 *
 * MAP, REDUCE, SCAN, BYROW, BYCOL, MAKEARRAY, TRIMRANGE, GROUPBY, PIVOTBY.
 * The algorithms live in lib/formula-lambda-core.mjs; this file adapts the
 * spill-engine context (args are formula text, getGrid / getValue evaluate them).
 *
 * LAMBDA parameters are bound by substituting literal values into the lambda body
 * text before evaluation. BYROW / BYCOL need a plain range reference (A1:C5).
 */

import { createArrayResult, createScalarResult } from "./spill-engine.mjs";
import {
  LAMBDA_ARRAY_NAMES,
  runLambdaArrayFunction,
  rangeSlices,
  isErrorValue,
} from "./formula-lambda-core.mjs";

export const LAMBDA_SPILL_NAMES = LAMBDA_ARRAY_NAMES;

const IDENT_START = /[A-Za-z_]/;
const IDENT_PART = /[A-Za-z0-9_.]/;

export function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "{" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "}" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

export function parseLambdaText(text) {
  const m = /^LAMBDA\s*\(([\s\S]*)\)$/i.exec(String(text).trim());
  if (!m) return null;
  const parts = splitTopLevel(m[1]).map((p) => p.trim());
  if (parts.length < 2) return null;
  const params = parts.slice(0, -1);
  // The page serializes bare names as NAME(); accept both spellings.
  const cleaned = params.map((p) => p.replace(/\s*\(\s*\)$/, ""));
  if (!cleaned.every((p) => /^[A-Za-z_][A-Za-z0-9_.]*$/.test(p))) return null;
  const upper = cleaned.map((p) => p.toUpperCase());
  if (new Set(upper).size !== upper.length) return null;
  return { params: upper, body: parts[parts.length - 1] };
}

export function substituteParams(body, map) {
  let out = "";
  let i = 0;
  while (i < body.length) {
    const ch = body[i];
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < body.length && body[j] !== ch) j += 1;
      out += body.slice(i, j + 1);
      i = j + 1;
    } else if (IDENT_START.test(ch)) {
      let j = i;
      while (j < body.length && IDENT_PART.test(body[j])) j += 1;
      const token = body.slice(i, j);
      const upper = token.toUpperCase();
      let k = j;
      while (k < body.length && body[k] === " ") k += 1;
      const prev = i > 0 ? body[i - 1] : "";
      let emptyCall = false;
      let after = j;
      if (body[k] === "(") {
        let m = k + 1;
        while (m < body.length && body[m] === " ") m += 1;
        if (body[m] === ")") {
          emptyCall = true;
          after = m + 1;
        }
      }
      if (map.has(upper) && (emptyCall || (body[k] !== "(" && body[k] !== "!")) && prev !== "$" && prev !== "!") {
        out += map.get(upper);
        i = emptyCall ? after : j;
      } else {
        out += token;
        i = j;
      }
    } else if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < body.length && /[0-9A-Za-z_.]/.test(body[j])) j += 1;
      out += body.slice(i, j);
      i = j;
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

function numberLiteral(n) {
  let s = String(n);
  if (/e/i.test(s)) s = n.toFixed(20).replace(/0+$/, "").replace(/\.$/, "");
  return `(${s})`;
}

function literalText(v) {
  if (v && typeof v === "object" && v.__slice) return v.text;
  if (typeof v === "number") return numberLiteral(v);
  if (typeof v === "boolean") return v ? "TRUE()" : "FALSE()";
  if (v === null || v === undefined) return '""';
  if (v === "#N/A") return "NA()";
  return `"${String(v).replace(/"/g, '""')}"`;
}

function errorCode(error) {
  const msg = String(error?.message ?? "");
  const m = /#[A-Z/0!?]+[!?]?|#N\/A/.exec(msg);
  return m && isErrorValue(m[0]) ? m[0] : "#VALUE!";
}

function makeAdapter(args, context) {
  const { getGrid, getValue } = context;
  const has = (i) => i < args.length && args[i] !== undefined && args[i] !== null && String(args[i]).trim() !== "";
  const evalText = (text) => {
    try {
      return getValue(text);
    } catch (e) {
      return errorCode(e);
    }
  };
  return {
    argc: args.length,
    has,
    getGrid(i) {
      if (!has(i)) throw new Error("#VALUE!");
      const grid = getGrid(args[i]);
      if (!Array.isArray(grid)) throw new Error("#VALUE!");
      const bad = grid.flat().find((v) => isErrorValue(v));
      if (bad !== undefined && grid.flat().every((v) => isErrorValue(v))) throw new Error(bad);
      return grid;
    },
    getScalar(i) {
      const v = evalText(args[i]);
      if (isErrorValue(v)) throw new Error(v);
      return v;
    },
    getFunctionName(i) {
      const t = String(args[i] ?? "").trim().replace(/\s*\(\s*\)$/, "");
      return /^[A-Za-z][A-Za-z0-9_.]*$/.test(t) ? t.toUpperCase() : null;
    },
    getLambda(i, paramCount) {
      const parsed = parseLambdaText(args[i] ?? "");
      if (!parsed || parsed.params.length !== paramCount) throw new Error("#VALUE!");
      return (values) => {
        const map = new Map(parsed.params.map((p, k) => [p, literalText(values[k])]));
        return evalText(substituteParams(parsed.body, map));
      };
    },
    getSlices(i, mode) {
      return rangeSlices(args[i], mode).map((text) => ({ __slice: true, text }));
    },
  };
}

export function evaluateLambdaSpill(functionName, args, context) {
  if (!LAMBDA_SPILL_NAMES.includes(functionName)) return undefined;
  if (!Array.isArray(args) || !context) return "#VALUE!";
  try {
    const result = runLambdaArrayFunction(functionName, makeAdapter(args, context));
    if (!result) return "#VALUE!";
    if ("scalar" in result) return createScalarResult(result.scalar);
    return createArrayResult(result.rows) ?? "#NUM!";
  } catch (error) {
    return errorCode(error);
  }
}
