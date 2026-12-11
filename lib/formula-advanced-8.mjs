/**
 * ALIMXL Advanced Formula Module 8 - reference-aware, XML, lambda and web/info functions.
 *
 * Functions: AREAS, SHEET, CELL, INFO, PERCENTOF, FILTERXML, ISOMITTED, LAMBDA, IMAGE,
 * WEBSERVICE, GETPIVOTDATA and the lambda / array family (MAP, REDUCE, SCAN, BYROW,
 * BYCOL, MAKEARRAY, TRIMRANGE, GROUPBY, PIVOTBY).
 *
 * The lambda / array family spills in the UI through lib/formula-lambda-spill.mjs. When
 * formula-core evaluates one of them as a plain scalar (for example from a script) the
 * first value of the result is returned, like the other dynamic-array functions.
 *
 * Limitations (documented in docs/CHANGELOG.md):
 *  - WEBSERVICE: the engine is synchronous, so it only answers from ctx.webCache.
 *  - GETPIVOTDATA: pivot data is not exposed to the formula engine; always #REF!.
 *  - IMAGE: validates the arguments and returns the image URL text (no picture).
 *  - FILTERXML: supports a practical XPath subset and returns the first match.
 */

import { runLambdaArrayFunction, rangeSlices, isErrorValue, LAMBDA_ARRAY_NAMES } from "./formula-lambda-core.mjs";

function fail(code) {
  throw new Error(code);
}

const isRef = (a) => Boolean(a) && (a.kind === "ref" || a.kind === "range");

function splitReference(raw) {
  const text = String(raw);
  const bang = text.lastIndexOf("!");
  const sheetName = bang >= 0 ? text.slice(0, bang).replace(/^'|'$/g, "").replace(/''/g, "'") : "";
  const cell = text.slice(bang + 1).split(":")[0].replace(/\$/g, "").toUpperCase();
  return { sheetName, cell };
}

function parseCellKey(cell) {
  const m = /^([A-Z]{1,3})(\d+)$/.exec(cell);
  if (!m) fail("#REF!");
  let col = 0;
  for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
  return { col, row: Number(m[2]), letters: m[1] };
}

function sheetIndex(ctx, name) {
  const sheets = ctx?.allSheets ?? [];
  return sheets.findIndex((s) => String(s.name).toLowerCase() === String(name).toLowerCase());
}

function currentSheetIndex(ctx) {
  const sheets = ctx?.allSheets ?? [];
  if (!ctx?.sheet || sheets.length === 0) return 0;
  let idx = sheets.indexOf(ctx.sheet);
  if (idx < 0 && ctx.sheet.id !== undefined) idx = sheets.findIndex((s) => s.id === ctx.sheet.id);
  if (idx < 0) idx = sheetIndex(ctx, ctx.sheet.name);
  return idx < 0 ? 0 : idx;
}

// ----------------------------------------------------------------- AREAS

function evalAreas(node) {
  const { args } = node;
  if (args.length !== 1 || !isRef(args[0])) fail("#VALUE!");
  return 1;
}

// ----------------------------------------------------------------- SHEET

function evalSheet(node, h) {
  const { args, ctx, ev } = h;
  if (args.length === 0) return currentSheetIndex(ctx) + 1;
  if (isRef(args[0])) {
    const { sheetName } = splitReference(args[0].value);
    if (!sheetName) return currentSheetIndex(ctx) + 1;
    const idx = sheetIndex(ctx, sheetName);
    if (idx < 0) fail("#REF!");
    return idx + 1;
  }
  const v = ev(0);
  if (isErrorValue(v)) return v;
  const idx = sheetIndex(ctx, String(v));
  if (idx < 0) fail("#N/A");
  return idx + 1;
}

// ------------------------------------------------------------------ CELL

function evalCell(node, h) {
  const { args, ctx, ev, evalFn, getCell, expandRange } = h;
  const type = ev(0);
  if (isErrorValue(type)) return type;
  if (typeof type !== "string") fail("#VALUE!");
  if (!args[1] || !isRef(args[1])) fail("#VALUE!");
  const { sheetName, cell } = splitReference(args[1].value);
  const { col, row, letters } = parseCellKey(cell);
  const value = evalFn(args[1], getCell, expandRange);
  switch (type.trim().toLowerCase()) {
    case "address": {
      const abs = `$${letters}$${row}`;
      const here = ctx?.sheet?.name;
      return sheetName && String(sheetName).toLowerCase() !== String(here ?? "").toLowerCase()
        ? `'${sheetName.replace(/'/g, "''")}'!${abs}`
        : abs;
    }
    case "col": return col;
    case "row": return row;
    case "contents": return value;
    case "type": return value === "" || value === null || value === undefined ? "b" : typeof value === "string" ? "l" : "v";
    case "prefix": return typeof value === "string" && value !== "" ? "'" : "";
    case "filename": return "";
    case "protect": return 1;
    case "width": return 8;
    case "format": return "G";
    case "color":
    case "parentheses": return 0;
    default: return fail("#VALUE!");
  }
}

// ------------------------------------------------------------------ INFO

function evalInfo(node, h) {
  const { ctx, ev } = h;
  const type = ev(0);
  if (isErrorValue(type)) return type;
  switch (String(type).trim().toLowerCase()) {
    case "directory": return "";
    case "numfile": return ctx?.allSheets?.length ?? 1;
    case "origin": return "$A:$A$1";
    case "osversion": return "Web";
    case "recalc": return "Automatic";
    case "release": return "1.0";
    case "system": return "web";
    case "memavail":
    case "memused":
    case "totmem": return fail("#N/A");
    default: return fail("#VALUE!");
  }
}

// -------------------------------------------------------------- PERCENTOF

function sumOf(node, h) {
  const { evalFn, getCell, expandRange, readGrid, ctx } = h;
  let sum = 0;
  if (isRef(node)) {
    const g = readGrid(node, getCell, ctx);
    if (!g) fail("#VALUE!");
    if (g.error) fail(g.error);
    for (const row of g.rows) {
      for (const v of row) {
        if (isErrorValue(v)) fail(v);
        if (typeof v === "number" && Number.isFinite(v)) sum += v;
      }
    }
    return sum;
  }
  const v = evalFn(node, getCell, expandRange);
  if (isErrorValue(v)) fail(v);
  const n = typeof v === "number" ? v : typeof v === "boolean" ? (v ? 1 : 0) : Number(v);
  if (!Number.isFinite(n)) fail("#VALUE!");
  return n;
}

function evalPercentOf(node, h) {
  const subset = sumOf(h.args[0], h);
  const all = sumOf(h.args[1], h);
  if (all === 0) fail("#DIV/0!");
  return subset / all;
}

// -------------------------------------------------------------- FILTERXML

const ENTITIES = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };

function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, body) => {
    if (body[0] === "#") {
      const cp = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return Object.prototype.hasOwnProperty.call(ENTITIES, body) ? ENTITIES[body] : m;
  });
}

function parseXml(source) {
  const src = String(source)
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "");
  const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<\/([^\s>]+)\s*>|<([^\s/>!?]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/y;
  const root = { name: "#document", attrs: {}, children: [], parent: null };
  let current = root;
  let pos = 0;
  while (pos < src.length) {
    re.lastIndex = pos;
    const m = re.exec(src);
    if (!m) fail("#VALUE!");
    pos = re.lastIndex;
    if (m[1] !== undefined) {
      current.children.push({ type: "text", value: m[1] });
    } else if (m[2] !== undefined) {
      if (current.name !== m[2]) fail("#VALUE!");
      current = current.parent;
    } else if (m[3] !== undefined) {
      const el = { name: m[3], attrs: {}, children: [], parent: current };
      const attrRe = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      let a;
      while ((a = attrRe.exec(m[4])) !== null) el.attrs[a[1]] = decodeEntities(a[2] ?? a[3] ?? "");
      current.children.push(el);
      if (m[5] !== "/") current = el;
    } else if (m[6] !== undefined) {
      if (m[6].trim() !== "" || current !== root) current.children.push({ type: "text", value: decodeEntities(m[6]) });
    }
  }
  if (current !== root) fail("#VALUE!");
  if (!root.children.some((c) => c.name)) fail("#VALUE!");
  return root;
}

const isElement = (n) => Boolean(n && n.name !== undefined && n.type !== "text");

function textContent(node) {
  if (node.type === "text" || node.type === "attr") return node.value;
  return node.children.map(textContent).join("");
}

function descendantsOrSelf(node) {
  const out = [node];
  for (const c of node.children ?? []) if (isElement(c)) out.push(...descendantsOrSelf(c));
  return out;
}

function parseXPath(path) {
  const p = path.trim();
  if (p === "") fail("#VALUE!");
  const steps = [];
  let i = 0;
  while (i < p.length) {
    let axis = "child";
    if (p.startsWith("//", i)) {
      axis = "desc";
      i += 2;
    } else if (p[i] === "/") {
      i += 1;
    }
    let j = i;
    let depth = 0;
    let quote = null;
    while (j < p.length) {
      const c = p[j];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if (c === "[") depth += 1;
      else if (c === "]") depth -= 1;
      else if (c === "/" && depth === 0) break;
      j += 1;
    }
    const text = p.slice(i, j);
    const m = /^(@?[\w:.\-*]+|text\(\)|\.\.|\.)((?:\[[^\]]*\])*)$/.exec(text);
    if (!m) fail("#VALUE!");
    const predicates = [...m[2].matchAll(/\[([^\]]*)\]/g)].map((x) => x[1].trim());
    steps.push({ axis, test: m[1], predicates });
    i = j;
  }
  return steps;
}

function matchPredicate(el, pred, position, size) {
  if (/^\d+$/.test(pred)) return position === Number(pred);
  if (pred === "last()") return position === size;
  let m = /^last\(\)\s*-\s*(\d+)$/.exec(pred);
  if (m) return position === size - Number(m[1]);
  m = /^position\(\)\s*(=|<|>|<=|>=)\s*(\d+)$/.exec(pred);
  if (m) {
    const n = Number(m[2]);
    return { "=": position === n, "<": position < n, ">": position > n, "<=": position <= n, ">=": position >= n }[m[1]];
  }
  m = /^@([\w:.\-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')$/.exec(pred);
  if (m) return el.attrs?.[m[1]] === (m[2] ?? m[3]);
  m = /^@([\w:.\-]+)$/.exec(pred);
  if (m) return Boolean(el.attrs) && Object.prototype.hasOwnProperty.call(el.attrs, m[1]);
  m = /^(?:text\(\)|\.)\s*=\s*(?:"([^"]*)"|'([^']*)')$/.exec(pred);
  if (m) return textContent(el) === (m[1] ?? m[2]);
  m = /^([\w:.\-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')$/.exec(pred);
  if (m) return el.children.some((c) => isElement(c) && c.name === m[1] && textContent(c) === (m[2] ?? m[3]));
  m = /^([\w:.\-]+)$/.exec(pred);
  if (m) return el.children.some((c) => isElement(c) && c.name === m[1]);
  return fail("#VALUE!");
}

function applyStep(contexts, step) {
  const bases = step.axis === "desc" ? contexts.flatMap(descendantsOrSelf) : contexts;
  const out = [];
  for (const base of bases) {
    if (!isElement(base)) continue;
    let matched;
    const t = step.test;
    if (t === ".") matched = [base];
    else if (t === "..") matched = base.parent ? [base.parent] : [];
    else if (t === "text()") matched = base.children.filter((c) => c.type === "text");
    else if (t[0] === "@") {
      const name = t.slice(1);
      matched = Object.entries(base.attrs)
        .filter(([k]) => name === "*" || k === name)
        .map(([, v]) => ({ type: "attr", value: v }));
    } else {
      matched = base.children.filter((c) => isElement(c) && (t === "*" || c.name === t));
    }
    for (const pred of step.predicates) {
      const size = matched.length;
      matched = matched.filter((el, idx) => matchPredicate(el, pred, idx + 1, size));
    }
    out.push(...matched);
  }
  return out;
}

function evalFilterXml(node, h) {
  const xml = h.ev(0);
  const path = h.ev(1);
  if (isErrorValue(xml)) return xml;
  if (isErrorValue(path)) return path;
  const root = parseXml(xml);
  let nodes = [root];
  for (const step of parseXPath(String(path))) nodes = applyStep(nodes, step);
  if (nodes.length === 0) fail("#VALUE!");
  const text = textContent(nodes[0]);
  return /^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?\s*$/.test(text) ? Number(text) : text;
}

// ---------------------------------------------- IMAGE / WEBSERVICE / pivot

function evalImage(node, h) {
  const { args, ev } = h;
  const src = ev(0);
  if (isErrorValue(src)) return src;
  const text = String(src).trim();
  if (!/^(https:\/\/|data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,)/i.test(text)) fail("#VALUE!");
  if (args[2]) {
    const sizing = Number(ev(2));
    if (!Number.isInteger(sizing) || sizing < 0 || sizing > 3) fail("#VALUE!");
    if (sizing === 3 && !(Number(args[3] ? ev(3) : 0) > 0 && Number(args[4] ? ev(4) : 0) > 0)) fail("#VALUE!");
  }
  return text;
}

function evalWebService(node, h) {
  const url = h.ev(0);
  if (isErrorValue(url)) return url;
  const text = String(url).trim();
  if (text.length > 2048 || !/^https?:\/\//i.test(text)) fail("#VALUE!");
  const cache = h.ctx?.webCache;
  const hit = cache instanceof Map ? cache.get(text) : cache && typeof cache === "object" ? cache[text] : undefined;
  if (typeof hit === "string") return hit;
  return fail("#VALUE!");
}

function evalGetPivotData() {
  return fail("#REF!");
}

// ------------------------------------------------- lambda family (scalar)

function substituteNodes(n, scope) {
  if (!n || typeof n !== "object") return n;
  if (Array.isArray(n)) return n.map((x) => substituteNodes(x, scope));
  if (n.kind === "call" && Array.isArray(n.args) && n.args.length === 0 && scope.has(String(n.name).toUpperCase())) {
    return scope.get(String(n.name).toUpperCase());
  }
  const out = {};
  for (const k of Object.keys(n)) out[k] = substituteNodes(n[k], scope);
  return out;
}

function literalNode(v) {
  if (v && typeof v === "object" && v.__slice) return { kind: v.text.includes(":") ? "range" : "ref", value: v.text };
  if (typeof v === "number") return { kind: "num", value: v };
  if (typeof v === "boolean") return { kind: "call", name: v ? "TRUE" : "FALSE", args: [] };
  return { kind: "str", value: v === null || v === undefined ? "" : String(v) };
}

function nodeAdapter(h) {
  const { args, evalFn, getCell, expandRange, readGrid, ctx } = h;
  const evalNodeValue = (n) => evalFn(n, getCell, expandRange);
  return {
    argc: args.length,
    has: (i) => i < args.length && args[i] !== undefined && args[i] !== null,
    getGrid(i) {
      const a = args[i];
      if (isRef(a)) {
        const g = readGrid(a, getCell, ctx);
        if (!g) fail("#VALUE!");
        if (g.error) fail(g.error);
        return g.rows;
      }
      const v = evalNodeValue(a);
      if (isErrorValue(v)) fail(v);
      return [[v]];
    },
    getScalar(i) {
      const v = evalNodeValue(args[i]);
      if (isErrorValue(v)) fail(v);
      return v;
    },
    getFunctionName(i) {
      const a = args[i];
      return a && a.kind === "call" && a.args.length === 0 ? String(a.name).toUpperCase() : null;
    },
    getLambda(i, paramCount) {
      const a = args[i];
      if (!a || a.kind !== "call" || String(a.name).toUpperCase() !== "LAMBDA" || a.args.length !== paramCount + 1) fail("#VALUE!");
      const params = a.args.slice(0, -1);
      if (!params.every((p) => p && p.kind === "call" && p.args.length === 0)) fail("#VALUE!");
      const names = params.map((p) => String(p.name).toUpperCase());
      if (new Set(names).size !== names.length) fail("#VALUE!");
      const body = a.args[a.args.length - 1];
      return (values) => {
        const scope = new Map(names.map((nm, k) => [nm, literalNode(values[k])]));
        return evalNodeValue(substituteNodes(body, scope));
      };
    },
    getSlices(i, mode) {
      if (!isRef(args[i])) fail("#VALUE!");
      return rangeSlices(args[i].value, mode).map((text) => ({ __slice: true, text }));
    },
  };
}

function evalLambdaFamily(name) {
  return (node, h) => {
    const result = runLambdaArrayFunction(name, nodeAdapter(h));
    if (!result) fail("#VALUE!");
    if ("scalar" in result) return result.scalar;
    return result.rows[0][0];
  };
}

function evalLambdaBare() {
  return fail("#CALC!");
}

function evalIsOmitted(node, h) {
  if (h.args.length !== 1) fail("#VALUE!");
  return false;
}

// -------------------------------------------------------------- registry

function def(name, category, description, minArgs, maxArgs, evalNode) {
  return [name, { name, category, description, minArgs, maxArgs, evalNode }];
}

const lambdaDefs = LAMBDA_ARRAY_NAMES.map((name) =>
  def(name, "Lambda / Array", `${name} (spills in the grid; scalar context returns the first value).`, 1, 255, evalLambdaFamily(name)),
);

export const ADVANCED_FORMULA_FUNCTIONS_8 = Object.fromEntries([
  def("AREAS", "Lookup", "Returns the number of areas in a reference.", 1, 1, evalAreas),
  def("SHEET", "Information", "Returns the sheet number of a reference or sheet name.", 0, 1, evalSheet),
  def("CELL", "Information", "Returns information about a cell.", 2, 2, evalCell),
  def("INFO", "Information", "Returns information about the environment.", 1, 1, evalInfo),
  def("PERCENTOF", "Math", "Returns the share of a subset in the total.", 2, 2, evalPercentOf),
  def("FILTERXML", "Web", "Returns data from XML using an XPath expression (first match).", 2, 2, evalFilterXml),
  def("IMAGE", "Web", "Validates an image source and returns its URL text.", 1, 5, evalImage),
  def("WEBSERVICE", "Web", "Returns data from a web service (answers only from ctx.webCache).", 1, 1, evalWebService),
  def("GETPIVOTDATA", "Lookup", "Returns pivot table data (pivot data is not exposed to the engine: #REF!).", 2, 255, evalGetPivotData),
  def("LAMBDA", "Logical", "A bare LAMBDA returns #CALC! until it is called.", 1, 255, evalLambdaBare),
  def("ISOMITTED", "Logical", "Returns FALSE for a supplied lambda argument.", 1, 1, evalIsOmitted),
  ...lambdaDefs,
]);

export default ADVANCED_FORMULA_FUNCTIONS_8;
