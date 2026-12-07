// BigCells: কলামভিত্তিক সংকুচিত ঘর-স্টোর (২০ লাখ+ সারির জন্য)।
// cells[key] পড়লে {value, style} তৈরি করে দেয়; সম্পাদনা ছোট overlay Map-এ থাকে।

const BIG = Symbol.for("alimxl.bigcells");
const SHARED_EMPTY = "";

function isCanonicalNumber(text, x) {
  return text.length <= 20 && Number.isFinite(x) && String(x) === text;
}

class Column {
  constructor(prefillRows) {
    this.cap = Math.max(1024, prefillRows);
    this.num = new Float64Array(this.cap);
    this.num.fill(NaN, 0, prefillRows);
    this.n = prefillRows;
    this.idx = null;
    this.dict = null;
    this.map = null;
  }

  grow() {
    const cap = this.cap * 2;
    if (this.idx) {
      const next = new Int32Array(cap);
      next.set(this.idx);
      this.idx = next;
    } else {
      const next = new Float64Array(cap);
      next.set(this.num);
      this.num = next;
    }
    this.cap = cap;
  }

  toText() {
    this.dict = [""];
    this.map = new Map([["", 0]]);
    this.idx = new Int32Array(this.cap);
    for (let r = 0; r < this.n; r++) {
      const x = this.num[r];
      this.idx[r] = Number.isNaN(x) ? 0 : this.intern(String(x));
    }
    this.num = null;
  }

  intern(text) {
    let id = this.map.get(text);
    if (id === undefined) {
      id = this.dict.length;
      this.dict.push(text);
      this.map.set(text, id);
    }
    return id;
  }

  push(text) {
    if (this.n === this.cap) this.grow();
    if (!this.idx) {
      if (text === "") {
        this.num[this.n++] = NaN;
        return;
      }
      const x = Number(text);
      if (isCanonicalNumber(text, x)) {
        this.num[this.n++] = x;
        return;
      }
      this.toText();
    }
    this.idx[this.n++] = this.intern(text);
  }

  get(row) {
    if (this.idx) return this.dict[this.idx[row]];
    const x = this.num[row];
    return Number.isNaN(x) ? SHARED_EMPTY : String(x);
  }

  numeric() {
    return this.idx === null;
  }
}

export function colToLetters(col) {
  let n = col + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

// "H500001" -> {row: 500000, col: 7}; অবৈধ হলে null
export function parseBigKey(key) {
  const len = key.length;
  let i = 0;
  let col = 0;
  while (i < len) {
    const c = key.charCodeAt(i);
    if (c < 65 || c > 90) break;
    col = col * 26 + (c - 64);
    i++;
  }
  if (i === 0 || i === len || i > 3) return null;
  if (key.charCodeAt(i) === 48) return null;
  let row = 0;
  for (let j = i; j < len; j++) {
    const d = key.charCodeAt(j) - 48;
    if (d < 0 || d > 9) return null;
    row = row * 10 + d;
  }
  return { row: row - 1, col: col - 1 };
}

export function createBigCellsBuilder() {
  const cols = [];
  let rows = 0;
  return {
    addRow(fields) {
      const width = Math.max(fields.length, cols.length);
      for (let c = 0; c < width; c++) {
        if (c >= cols.length) cols.push(new Column(rows));
        cols[c].push(c < fields.length ? fields[c].trim() : "");
      }
      rows++;
    },
    get rowCount() {
      return rows;
    },
    get colCount() {
      return cols.length;
    },
    build() {
      return makeProxy({ cols, rows }, new Map());
    },
  };
}

let scanWarnings = 0;
function warnScan() {
  if (scanWarnings >= 5) return;
  scanWarnings++;
  console.warn("[BigCells] full scan sees only edits, not columnar data", new Error().stack);
}

function makeProxy(data, overlay) {
  const inRange = (pos) =>
    pos !== null && pos.row >= 0 && pos.row < data.rows && pos.col >= 0 && pos.col < data.cols.length;

  const read = (key) => {
    if (overlay.has(key)) {
      const v = overlay.get(key);
      return v === null ? undefined : v;
    }
    const pos = parseBigKey(key);
    if (!inRange(pos)) return undefined;
    return { value: data.cols[pos.col].get(pos.row), style: { wrap: true } };
  };

  const target = { [BIG]: { data, overlay } };
  return new Proxy(target, {
    get(t, key) {
      if (key === BIG) return t[BIG];
      if (typeof key !== "string") return undefined;
      return read(key);
    },
    has(t, key) {
      if (key === BIG) return true;
      return typeof key === "string" && read(key) !== undefined;
    },
    set(t, key, value) {
      if (typeof key !== "string") return false;
      overlay.set(key, value);
      return true;
    },
    deleteProperty(t, key) {
      if (typeof key === "string") overlay.set(key, null);
      return true;
    },
    getOwnPropertyDescriptor(t, key) {
      if (typeof key !== "string") return undefined;
      const v = read(key);
      if (v === undefined) return undefined;
      return { value: v, enumerable: true, configurable: true, writable: true };
    },
    ownKeys() {
      warnScan();
      const keys = [];
      for (const [k, v] of overlay) if (v !== null) keys.push(k);
      return keys;
    },
  });
}

export function isBigCells(cells) {
  return typeof cells === "object" && cells !== null && Boolean(cells[BIG]);
}

export function copyBigCells(cells) {
  const { data, overlay } = cells[BIG];
  return makeProxy(data, new Map(overlay));
}

export function bigCellsInfo(cells) {
  const { data, overlay } = cells[BIG];
  return { rows: data.rows, cols: data.cols.length, edits: overlay.size };
}

// সারি/কলাম (০-ভিত্তিক) ধরে যোগফল; overlay ও টেক্সট-কলাম হিসাবে ধরে।
export function sumBigRange(cells, r1, c1, r2, c2) {
  const { data, overlay } = cells[BIG];
  let total = 0;
  const lastRow = Math.min(r2, data.rows - 1);
  const lastCol = Math.min(c2, data.cols.length - 1);
  for (let c = Math.max(0, c1); c <= lastCol; c++) {
    const col = data.cols[c];
    for (let r = Math.max(0, r1); r <= lastRow; r++) {
      let text;
      if (overlay.size > 0) {
        const key = colToLetters(c) + (r + 1);
        if (overlay.has(key)) {
          const cell = overlay.get(key);
          text = cell === null ? "" : cell.value;
        }
      }
      if (text === undefined) {
        if (col.numeric()) {
          const x = col.num[r];
          if (!Number.isNaN(x)) total += x;
          continue;
        }
        text = col.get(r);
      }
      const x = Number(text);
      if (text !== "" && Number.isFinite(x)) total += x;
    }
  }
  return total;
}

// BIG_WIRING_DONE
