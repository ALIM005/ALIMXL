/**
 * ALIMXL Lambda / array engine (adapter-agnostic)
 *
 * Implements MAP, REDUCE, SCAN, BYROW, BYCOL, MAKEARRAY, TRIMRANGE, GROUPBY and
 * PIVOTBY once. Two adapters feed it:
 *  - lib/formula-lambda-spill.mjs : text arguments from the spill engine (the UI path)
 *  - lib/formula-advanced-8.mjs   : parsed nodes from lib/formula-core.mjs
 *
 * An adapter provides:
 *   argc, has(i), getGrid(i) -> rows[][], getScalar(i), getFunctionName(i),
 *   getLambda(i, paramCount) -> (values[]) => value, getSlices(i, "row"|"col") -> slice[]
 * Errors are thrown as new Error("#CODE!").
 */

export const LAMBDA_ARRAY_NAMES = [
  "MAP", "REDUCE", "SCAN", "BYROW", "BYCOL", "MAKEARRAY", "TRIMRANGE", "GROUPBY", "PIVOTBY",
];

const ERROR_CODES = new Set([
  "#NULL!", "#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#NUM!", "#N/A", "#SPILL!", "#CALC!", "#CIRCULAR!", "#ERROR!",
]);

const MAX_CELLS = 1_000_000;

function fail(code) {
  throw new Error(code);
}

export function isErrorValue(v) {
  return typeof v === "string" && ERROR_CODES.has(v);
}

function isBlank(v) {
  return v === "" || v === null || v === undefined;
}

function numericValue(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "boolean") return null;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function toInt(v) {
  const n = numericValue(typeof v === "boolean" ? (v ? 1 : 0) : v);
  if (n === null) fail("#VALUE!");
  return Math.trunc(n);
}

function rectangular(rows) {
  if (!Array.isArray(rows) || rows.length === 0 || !Array.isArray(rows[0])) fail("#VALUE!");
  const width = rows[0].length;
  for (const r of rows) if (!Array.isArray(r) || r.length !== width) fail("#VALUE!");
  return rows;
}

function scalarResult(value) {
  if (Array.isArray(value)) fail("#CALC!");
  return value;
}

// ----------------------------------------------------------------- lambdas

function runMap(a) {
  if (a.argc < 2) fail("#VALUE!");
  const n = a.argc - 1;
  const fn = a.getLambda(n, n);
  const grids = [];
  for (let i = 0; i < n; i += 1) grids.push(rectangular(a.getGrid(i)));
  const rows = Math.max(...grids.map((g) => g.length));
  const cols = Math.max(...grids.map((g) => g[0].length));
  if (rows * cols > MAX_CELLS) fail("#NUM!");
  const out = [];
  for (let r = 0; r < rows; r += 1) {
    const row = [];
    for (let c = 0; c < cols; c += 1) {
      const values = [];
      let carried = null;
      for (const g of grids) {
        let v;
        if (g.length === 1 && g[0].length === 1) v = g[0][0];
        else if (r < g.length && c < g[0].length) v = g[r][c];
        else v = "#N/A";
        if (isErrorValue(v) && carried === null) carried = v;
        values.push(v);
      }
      row.push(carried !== null ? carried : scalarResult(fn(values)));
    }
    out.push(row);
  }
  return { rows: out };
}

function reduceSetup(a, name) {
  if (a.argc !== 2 && a.argc !== 3) fail("#VALUE!");
  const fn = a.getLambda(a.argc - 1, 2);
  const grid = rectangular(a.getGrid(a.argc === 3 ? 1 : 0));
  const flat = grid.flat();
  let acc;
  let rest;
  if (a.argc === 3) {
    acc = a.getScalar(0);
    rest = flat;
  } else {
    acc = flat[0];
    rest = flat.slice(1);
  }
  if (flat.length * 1 > MAX_CELLS) fail("#NUM!");
  return { fn, grid, acc, rest, name };
}

function runReduce(a) {
  const { fn, acc: initial, rest } = reduceSetup(a, "REDUCE");
  let acc = initial;
  for (const v of rest) {
    if (isErrorValue(acc)) return { scalar: acc };
    acc = scalarResult(fn([acc, v]));
  }
  return { scalar: acc };
}

function runScan(a) {
  const { fn, grid, acc: initial } = reduceSetup(a, "SCAN");
  const width = grid[0].length;
  const flat = grid.flat();
  const out = [];
  let acc = initial;
  const startIndex = a.argc === 3 ? 0 : 1;
  const results = [];
  if (a.argc !== 3) results.push(initial);
  for (let i = startIndex; i < flat.length; i += 1) {
    acc = isErrorValue(acc) ? acc : scalarResult(fn([acc, flat[i]]));
    results.push(acc);
  }
  for (let r = 0; r < grid.length; r += 1) out.push(results.slice(r * width, (r + 1) * width));
  return { rows: out };
}

function runByRow(a) {
  if (a.argc !== 2) fail("#VALUE!");
  const fn = a.getLambda(1, 1);
  const slices = a.getSlices(0, "row");
  return { rows: slices.map((s) => [scalarResult(fn([s]))]) };
}

function runByCol(a) {
  if (a.argc !== 2) fail("#VALUE!");
  const fn = a.getLambda(1, 1);
  const slices = a.getSlices(0, "col");
  return { rows: [slices.map((s) => scalarResult(fn([s])))] };
}

function runMakeArray(a) {
  if (a.argc !== 3) fail("#VALUE!");
  const rows = toInt(a.getScalar(0));
  const cols = toInt(a.getScalar(1));
  if (rows < 1 || cols < 1) fail("#VALUE!");
  if (rows * cols > MAX_CELLS) fail("#NUM!");
  const fn = a.getLambda(2, 2);
  const out = [];
  for (let r = 1; r <= rows; r += 1) {
    const row = [];
    for (let c = 1; c <= cols; c += 1) row.push(scalarResult(fn([r, c])));
    out.push(row);
  }
  return { rows: out };
}

// --------------------------------------------------------------- TRIMRANGE

function runTrimRange(a) {
  if (a.argc < 1 || a.argc > 3) fail("#VALUE!");
  const grid = rectangular(a.getGrid(0));
  const rowMode = a.has(1) ? toInt(a.getScalar(1)) : 3;
  const colMode = a.has(2) ? toInt(a.getScalar(2)) : 3;
  if (rowMode < 0 || rowMode > 3 || colMode < 0 || colMode > 3) fail("#VALUE!");
  const rowUsed = grid.map((r) => r.some((v) => !isBlank(v)));
  const colUsed = grid[0].map((_, c) => grid.some((r) => !isBlank(r[c])));
  if (!rowUsed.some(Boolean)) fail("#CALC!");
  const bounds = (used, mode) => {
    let lo = 0;
    let hi = used.length - 1;
    if (mode === 1 || mode === 3) while (lo < used.length && !used[lo]) lo += 1;
    if (mode === 2 || mode === 3) while (hi >= 0 && !used[hi]) hi -= 1;
    return [lo, hi];
  };
  const [r1, r2] = bounds(rowUsed, rowMode);
  const [c1, c2] = bounds(colUsed, colMode);
  return { rows: grid.slice(r1, r2 + 1).map((r) => r.slice(c1, c2 + 1)) };
}

// ---------------------------------------------------------- GROUPBY / PIVOTBY

function median(nums) {
  const s = [...nums].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function variance(nums, sample) {
  const n = nums.length;
  if (n === 0 || (sample && n < 2)) fail("#DIV/0!");
  const mean = nums.reduce((p, c) => p + c, 0) / n;
  return nums.reduce((p, c) => p + (c - mean) * (c - mean), 0) / (sample ? n - 1 : n);
}

const AGGREGATORS = {
  SUM: (nums) => nums.reduce((p, c) => p + c, 0),
  AVERAGE: (nums) => (nums.length ? nums.reduce((p, c) => p + c, 0) / nums.length : fail("#DIV/0!")),
  COUNT: (nums) => nums.length,
  MAX: (nums) => (nums.length ? Math.max(...nums) : 0),
  MIN: (nums) => (nums.length ? Math.min(...nums) : 0),
  MEDIAN: (nums) => (nums.length ? median(nums) : fail("#NUM!")),
  PRODUCT: (nums) => nums.reduce((p, c) => p * c, 1),
  STDEV: (nums) => Math.sqrt(variance(nums, true)),
  "STDEV.S": (nums) => Math.sqrt(variance(nums, true)),
  "STDEV.P": (nums) => Math.sqrt(variance(nums, false)),
  STDEVP: (nums) => Math.sqrt(variance(nums, false)),
  VAR: (nums) => variance(nums, true),
  "VAR.S": (nums) => variance(nums, true),
  "VAR.P": (nums) => variance(nums, false),
  VARP: (nums) => variance(nums, false),
};

function aggregate(name, values, totalSum) {
  if (name === "COUNTA") return values.filter((v) => !isBlank(v)).length;
  const nums = values.map(numericValue).filter((n) => n !== null);
  if (name === "PERCENTOF") {
    if (totalSum === 0) fail("#DIV/0!");
    return nums.reduce((p, c) => p + c, 0) / totalSum;
  }
  const fn = AGGREGATORS[name];
  if (!fn) fail("#VALUE!");
  return fn(nums);
}

function compareValues(x, y) {
  const nx = typeof x === "number";
  const ny = typeof y === "number";
  if (nx && ny) return x - y;
  if (nx) return -1;
  if (ny) return 1;
  return String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: "base" });
}

function looksLikeHeader(row, restRows) {
  if (!row.every((v) => typeof v === "string" && v.trim() !== "" && numericValue(v) === null && !isErrorValue(v))) return false;
  return restRows.length > 0 && restRows.some((r) => r.some((v) => numericValue(v) !== null));
}

function prepareTable(a, rowFieldsIndex, valuesIndex, headerArgIndex, filterIndex) {
  const keys = rectangular(a.getGrid(rowFieldsIndex));
  const vals = rectangular(a.getGrid(valuesIndex));
  if (keys.length !== vals.length) fail("#VALUE!");
  let headers = null;
  const mode = a.has(headerArgIndex) ? toInt(a.getScalar(headerArgIndex)) : null;
  if (mode !== null && (mode < 0 || mode > 3 || mode === 2)) fail("#VALUE!");
  const detected = mode === null && keys.length > 1 && looksLikeHeader(vals[0], vals.slice(1));
  const hasHeader = mode === 1 || mode === 3 || detected;
  const showHeader = mode === 3 || detected;
  let keyRows = keys;
  let valRows = vals;
  if (hasHeader) {
    headers = { keys: keys[0], vals: vals[0], show: showHeader };
    keyRows = keys.slice(1);
    valRows = vals.slice(1);
  }
  if (a.has(filterIndex)) {
    const filter = rectangular(a.getGrid(filterIndex)).flat();
    let usable = filter;
    if (filter.length === keys.length && hasHeader) usable = filter.slice(1);
    if (usable.length !== keyRows.length) fail("#VALUE!");
    const keep = usable.map((v) => (typeof v === "boolean" ? v : numericValue(v) !== null ? Number(v) !== 0 : String(v).toUpperCase() === "TRUE"));
    keyRows = keyRows.filter((_, i) => keep[i]);
    valRows = valRows.filter((_, i) => keep[i]);
  }
  if (keyRows.length === 0) fail("#CALC!");
  return { keyRows, valRows, headers };
}

function groupKey(values) {
  return JSON.stringify(values.map((v) => (typeof v === "number" ? `n:${v}` : `s:${String(v)}`)));
}

function requireFunctionName(a, i) {
  const name = a.getFunctionName(i);
  if (!name || (name !== "COUNTA" && name !== "PERCENTOF" && !AGGREGATORS[name])) fail("#VALUE!");
  return name;
}

function runGroupBy(a) {
  if (a.argc < 3 || a.argc > 8) fail("#VALUE!");
  const fnName = requireFunctionName(a, 2);
  const { keyRows, valRows, headers } = prepareTable(a, 0, 1, 3, 6);
  const totalDepth = a.has(4) ? toInt(a.getScalar(4)) : 1;
  if (Math.abs(totalDepth) > 1) fail("#VALUE!");
  const sortOrder = a.has(5) ? toInt(a.getScalar(5)) : 1;
  const keyWidth = keyRows[0].length;
  const valWidth = valRows[0].length;
  const allSums = [];
  for (let c = 0; c < valWidth; c += 1) {
    allSums.push(valRows.map((r) => numericValue(r[c])).filter((n) => n !== null).reduce((p, x) => p + x, 0));
  }
  const groups = new Map();
  keyRows.forEach((kr, i) => {
    const key = groupKey(kr);
    if (!groups.has(key)) groups.set(key, { keys: kr, rows: [] });
    groups.get(key).rows.push(valRows[i]);
  });
  let body = [...groups.values()].map((g) => [
    ...g.keys,
    ...Array.from({ length: valWidth }, (_, c) => aggregate(fnName, g.rows.map((r) => r[c]), allSums[c])),
  ]);
  if (sortOrder !== 0) {
    const col = Math.abs(sortOrder) - 1;
    if (col >= keyWidth + valWidth) fail("#VALUE!");
    const sign = sortOrder < 0 ? -1 : 1;
    body = body
      .map((row, idx) => ({ row, idx }))
      .sort((x, y) => sign * compareValues(x.row[col], y.row[col]) || x.idx - y.idx)
      .map((o) => o.row);
  }
  const totalRow = [
    "Total",
    ...Array(keyWidth - 1).fill(""),
    ...Array.from({ length: valWidth }, (_, c) => aggregate(fnName, valRows.map((r) => r[c]), allSums[c])),
  ];
  let out = body;
  if (totalDepth === 1) out = [...body, totalRow];
  else if (totalDepth === -1) out = [totalRow, ...body];
  if (headers && headers.show) out = [[...headers.keys, ...headers.vals], ...out];
  return { rows: out };
}

function runPivotBy(a) {
  if (a.argc < 4 || a.argc > 11) fail("#VALUE!");
  const fnName = requireFunctionName(a, 3);
  const rowFields = rectangular(a.getGrid(0));
  const colFields = rectangular(a.getGrid(1));
  const vals = rectangular(a.getGrid(2));
  if (colFields[0].length !== 1 || vals[0].length !== 1) fail("#VALUE!");
  if (rowFields.length !== colFields.length || rowFields.length !== vals.length) fail("#VALUE!");
  const modeArg = a.has(4) ? toInt(a.getScalar(4)) : null;
  if (modeArg !== null && (modeArg < 0 || modeArg > 3 || modeArg === 2)) fail("#VALUE!");
  const detected = modeArg === null && rowFields.length > 1 && looksLikeHeader(vals[0], vals.slice(1));
  const hasHeader = modeArg === 1 || modeArg === 3 || detected;
  const showHeader = modeArg === 3 || detected;
  const rowTotal = a.has(5) ? toInt(a.getScalar(5)) : 1;
  const rowSort = a.has(6) ? toInt(a.getScalar(6)) : 1;
  const colTotal = a.has(7) ? toInt(a.getScalar(7)) : 1;
  const colSort = a.has(8) ? toInt(a.getScalar(8)) : 1;
  if (Math.abs(rowTotal) > 1 || Math.abs(colTotal) > 1) fail("#VALUE!");
  let rKeys = hasHeader ? rowFields.slice(1) : rowFields;
  let cKeys = hasHeader ? colFields.slice(1).map((r) => r[0]) : colFields.map((r) => r[0]);
  let vRows = hasHeader ? vals.slice(1).map((r) => r[0]) : vals.map((r) => r[0]);
  if (a.has(9)) {
    const filter = rectangular(a.getGrid(9)).flat();
    const usable = filter.length === rowFields.length && hasHeader ? filter.slice(1) : filter;
    if (usable.length !== rKeys.length) fail("#VALUE!");
    const keep = usable.map((v) => (typeof v === "boolean" ? v : Number(v) !== 0));
    rKeys = rKeys.filter((_, i) => keep[i]);
    cKeys = cKeys.filter((_, i) => keep[i]);
    vRows = vRows.filter((_, i) => keep[i]);
  }
  if (rKeys.length === 0) fail("#CALC!");
  const grand = vRows.map(numericValue).filter((n) => n !== null).reduce((p, c) => p + c, 0);
  const rowMap = new Map();
  const colMap = new Map();
  rKeys.forEach((rk, i) => {
    const rkey = groupKey(rk);
    const ckey = groupKey([cKeys[i]]);
    if (!rowMap.has(rkey)) rowMap.set(rkey, { keys: rk, cells: new Map(), all: [] });
    if (!colMap.has(ckey)) colMap.set(ckey, { key: cKeys[i], all: [] });
    const rowEntry = rowMap.get(rkey);
    if (!rowEntry.cells.has(ckey)) rowEntry.cells.set(ckey, []);
    rowEntry.cells.get(ckey).push(vRows[i]);
    rowEntry.all.push(vRows[i]);
    colMap.get(ckey).all.push(vRows[i]);
  });
  const sortEntries = (entries, order, keyOf) => {
    if (order === 0) return entries;
    const sign = order < 0 ? -1 : 1;
    return entries
      .map((e, idx) => ({ e, idx }))
      .sort((x, y) => {
        const kx = keyOf(x.e);
        const ky = keyOf(y.e);
        for (let k = 0; k < kx.length; k += 1) {
          const d = compareValues(kx[k], ky[k]);
          if (d !== 0) return sign * d;
        }
        return x.idx - y.idx;
      })
      .map((o) => o.e);
  };
  const rowsSorted = sortEntries([...rowMap.entries()], rowSort, ([, v]) => v.keys);
  const colsSorted = sortEntries([...colMap.entries()], colSort, ([, v]) => [v.key]);
  const keyWidth = rKeys[0].length;
  const out = [];
  const topLeft = showHeader ? [rowFields[0][0], ...Array(keyWidth - 1).fill("")] : Array(keyWidth).fill("");
  const headerRow = [...topLeft, ...colsSorted.map(([, c]) => c.key)];
  if (colTotal !== 0) headerRow.push("Total");
  const bodyRows = rowsSorted.map(([, rowEntry]) => {
    const cells = colsSorted.map(([ckey]) => (rowEntry.cells.has(ckey) ? aggregate(fnName, rowEntry.cells.get(ckey), grand) : ""));
    if (colTotal !== 0) cells.push(aggregate(fnName, rowEntry.all, grand));
    return [...rowEntry.keys, ...cells];
  });
  const totalRow = [
    "Total",
    ...Array(keyWidth - 1).fill(""),
    ...colsSorted.map(([, c]) => aggregate(fnName, c.all, grand)),
  ];
  if (colTotal !== 0) totalRow.push(aggregate(fnName, vRows, grand));
  out.push(headerRow);
  if (rowTotal === -1) out.push(totalRow);
  out.push(...bodyRows);
  if (rowTotal === 1) out.push(totalRow);
  return { rows: out };
}

// ------------------------------------------------------------------ entry

const RUNNERS = {
  MAP: runMap,
  REDUCE: runReduce,
  SCAN: runScan,
  BYROW: runByRow,
  BYCOL: runByCol,
  MAKEARRAY: runMakeArray,
  TRIMRANGE: runTrimRange,
  GROUPBY: runGroupBy,
  PIVOTBY: runPivotBy,
};

/** Returns { rows } or { scalar }. Throws Error("#CODE!") on failure. */
export function runLambdaArrayFunction(name, adapter) {
  const runner = RUNNERS[name];
  if (!runner) return undefined;
  return runner(adapter);
}

export function colToNumber(letters) {
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

export function numberToCol(n) {
  let s = "";
  let x = n;
  while (x > 0) {
    const rem = (x - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    x = Math.floor((x - 1) / 26);
  }
  return s;
}

const RANGE_RE = /^(?:((?:'[^']+'|[A-Za-z0-9_ ]+))!)?\$?([A-Za-z]{1,3})\$?(\d+)(?::\$?([A-Za-z]{1,3})\$?(\d+))?$/;

/** Builds row or column slices of a plain range reference text. */
export function rangeSlices(text, mode) {
  const m = RANGE_RE.exec(String(text).trim());
  if (!m) fail("#VALUE!");
  const prefix = m[1] ? `${m[1]}!` : "";
  const c1 = colToNumber(m[2]);
  const r1 = Number(m[3]);
  const c2 = m[4] ? colToNumber(m[4]) : c1;
  const r2 = m[5] ? Number(m[5]) : r1;
  const cLo = Math.min(c1, c2);
  const cHi = Math.max(c1, c2);
  const rLo = Math.min(r1, r2);
  const rHi = Math.max(r1, r2);
  const out = [];
  if (mode === "row") {
    for (let r = rLo; r <= rHi; r += 1) {
      out.push(cLo === cHi ? `${prefix}${numberToCol(cLo)}${r}` : `${prefix}${numberToCol(cLo)}${r}:${numberToCol(cHi)}${r}`);
    }
  } else {
    for (let c = cLo; c <= cHi; c += 1) {
      out.push(rLo === rHi ? `${prefix}${numberToCol(c)}${rLo}` : `${prefix}${numberToCol(c)}${rLo}:${numberToCol(c)}${rHi}`);
    }
  }
  return out;
}
