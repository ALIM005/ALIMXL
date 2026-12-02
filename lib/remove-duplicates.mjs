// Remove Duplicates for a rectangular range. Pure function: no I/O, no React.
// Keeps the first row of every group of rows that have identical values in the key columns.
// Cell keys use A1 style ("A1", "B12"), the same as the sheet's cell map.

function colToLetter(col) {
  let n = col + 1;
  let out = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    out = String.fromCharCode(65 + r) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

const keyOf = (row, col) => `${colToLetter(col)}${row + 1}`;

function normalize(value, caseSensitive) {
  const text = String(value ?? "").trim();
  return caseSensitive ? text : text.toLowerCase();
}

/**
 * @param {Record<string, {value?: unknown}>} cells
 * @param {{r1:number,c1:number,r2:number,c2:number}} range  inclusive, 0-based
 * @param {{hasHeader?:boolean, keyColumns?:number[], caseSensitive?:boolean}} [options]
 * @returns {{cells: object, removedRows:number[], keptRows:number, scannedRows:number}}
 */
export function removeDuplicateRows(cells, range, options = {}) {
  const r1 = Math.min(range.r1, range.r2);
  const r2 = Math.max(range.r1, range.r2);
  const c1 = Math.min(range.c1, range.c2);
  const c2 = Math.max(range.c1, range.c2);
  const { hasHeader = false, caseSensitive = false } = options;
  const keyColumns = (options.keyColumns?.length ? options.keyColumns : Array.from({ length: c2 - c1 + 1 }, (_, i) => c1 + i))
    .filter((c) => c >= c1 && c <= c2);
  const firstData = hasHeader ? r1 + 1 : r1;

  const seen = new Set();
  const keep = [];
  const removedRows = [];
  for (let r = firstData; r <= r2; r += 1) {
    const signature = JSON.stringify(keyColumns.map((c) => normalize(cells[keyOf(r, c)]?.value, caseSensitive)));
    const blank = keyColumns.every((c) => normalize(cells[keyOf(r, c)]?.value, true) === "");
    if (!blank && seen.has(signature)) {
      removedRows.push(r);
      continue;
    }
    if (!blank) seen.add(signature);
    keep.push(r);
  }

  const next = { ...cells };
  for (let r = firstData; r <= r2; r += 1) {
    for (let c = c1; c <= c2; c += 1) delete next[keyOf(r, c)];
  }
  keep.forEach((srcRow, i) => {
    const dstRow = firstData + i;
    for (let c = c1; c <= c2; c += 1) {
      const cell = cells[keyOf(srcRow, c)];
      if (cell) next[keyOf(dstRow, c)] = cell;
    }
  });
  return { cells: next, removedRows, keptRows: keep.length, scannedRows: r2 - firstData + 1 };
}
