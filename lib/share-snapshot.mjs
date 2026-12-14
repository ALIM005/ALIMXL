// Read-only share snapshots: computed values only, never formulas. Pure functions, no I/O.
// Used by the editor (build), the API (sanitize) and the public viewer page.

export const SHARE_VERSION = 1;
export const SHARE_MAX_BYTES = 3_000_000;
export const SHARE_MAX_SHEETS = 30;
export const SHARE_MAX_ROWS = 5000;
export const SHARE_MAX_COLS = 100;
export const SHARE_MAX_GRID = 200_000;
export const SHARE_MAX_CELLS = 60_000;
export const SHARE_MAX_TEXT = 2000;
export const SHARE_MAX_LINKS_PER_USER = 20;
export const SHARE_EXPIRY_DAYS = 30;

const TOKEN_RE = /^[A-Za-z0-9_-]{32,64}$/;
const KEY_RE = /^([A-Z]{1,3})([1-9][0-9]{0,4})$/;
const HEX_RE = /^#[0-9a-fA-F]{3,8}$/;
const ALIGNS = new Set(["left", "center", "right"]);

function isInt(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

export function isValidShareToken(token) {
  return typeof token === "string" && TOKEN_RE.test(token);
}

export function newShareToken() {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** "B3" -> { row: 3, col: 2 } (both 1-based). */
export function parseShareKey(key) {
  const match = KEY_RE.exec(String(key));
  if (!match) return null;
  let col = 0;
  for (const ch of match[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
  return { row: Number(match[2]), col };
}

/** 1 -> "A", 27 -> "AA". */
export function shareColLabel(col) {
  let value = col;
  let label = "";
  while (value > 0) {
    const rem = (value - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    value = Math.floor((value - 1) / 26);
  }
  return label;
}

/**
 * Builds the snapshot in the browser. parseKey is the editor's own parser (0-based row/col).
 * Hidden rows and columns are left out on purpose, so hidden data is never shared.
 */
export function buildShareSnapshot({ name, sheets, getValue, format, parseKey }) {
  if (!Array.isArray(sheets) || sheets.length === 0) throw new Error("There is no sheet to share.");
  const out = [];
  let total = 0;
  let truncated = sheets.length > SHARE_MAX_SHEETS;

  for (const sheet of sheets.slice(0, SHARE_MAX_SHEETS)) {
    const hiddenRows = new Set(Array.isArray(sheet.hiddenRows) ? sheet.hiddenRows : []);
    const hiddenCols = new Set(Array.isArray(sheet.hiddenCols) ? sheet.hiddenCols : []);
    const cells = {};
    let rows = 1;
    let cols = 1;

    for (const [key, cell] of Object.entries(sheet.cells || {})) {
      if (!cell || cell.mergedInto) continue;
      const pos = parseKey(key);
      if (!pos) continue;
      if (hiddenRows.has(pos.row) || hiddenCols.has(pos.col)) continue;
      if (pos.row >= SHARE_MAX_ROWS || pos.col >= SHARE_MAX_COLS) {
        truncated = true;
        continue;
      }

      const style = cell.style || {};
      const raw = String(cell.value ?? "");
      const rs = Math.min(Math.max(1, Math.floor(Number(cell.rowSpan) || 1)), SHARE_MAX_ROWS - pos.row);
      const cs = Math.min(Math.max(1, Math.floor(Number(cell.colSpan) || 1)), SHARE_MAX_COLS - pos.col);

      let text = "";
      if (raw !== "") {
        let value;
        try {
          value = getValue(sheet, key);
        } catch {
          value = "#ERROR!";
        }
        text = String(format(value, cell.style) ?? "");
      }

      const entry = {};
      if (text) entry.t = text.length > SHARE_MAX_TEXT ? text.slice(0, SHARE_MAX_TEXT) : text;
      if (style.bold) entry.b = 1;
      if (style.italic) entry.i = 1;
      if (HEX_RE.test(String(style.color || ""))) entry.c = style.color;
      if (HEX_RE.test(String(style.bg || ""))) entry.bg = style.bg;
      if (ALIGNS.has(String(style.align || ""))) entry.a = style.align;
      if (rs > 1) entry.rs = rs;
      if (cs > 1) entry.cs = cs;
      if (!entry.t && !entry.bg && !entry.rs && !entry.cs) continue;

      total += 1;
      if (total > SHARE_MAX_CELLS) throw new Error("This workbook has too many filled cells for a share link.");
      cells[key] = entry;
      rows = Math.max(rows, pos.row + rs);
      cols = Math.max(cols, pos.col + cs);
    }

    if (rows * cols > SHARE_MAX_GRID) {
      throw new Error("A sheet covers too large an area for a share link. Keep the data in a smaller range.");
    }

    const widths = {};
    for (const [index, width] of Object.entries(sheet.colWidths || {})) {
      const i = Number(index);
      if (Number.isInteger(i) && i >= 0 && i < cols && Number.isFinite(width)) {
        widths[String(i)] = Math.min(600, Math.max(24, Math.round(width)));
      }
    }

    out.push({ name: String(sheet.name || "Sheet").slice(0, 100), rows, cols, cells, widths });
  }

  return {
    v: SHARE_VERSION,
    name: String(name || "ALIMXL Workbook").slice(0, 200),
    truncated,
    sheets: out,
  };
}

/** Server and viewer side: rebuilds a clean copy and rejects anything unexpected. */
export function sanitizeShareSnapshot(input) {
  const bad = (message) => ({ ok: false, message });
  if (!input || typeof input !== "object" || input.v !== SHARE_VERSION) return bad("The snapshot is not valid.");
  if (!Array.isArray(input.sheets) || input.sheets.length === 0 || input.sheets.length > SHARE_MAX_SHEETS) {
    return bad("The snapshot has an invalid number of sheets.");
  }

  const sheets = [];
  let total = 0;
  for (const s of input.sheets) {
    if (!s || typeof s !== "object") return bad("A sheet in the snapshot is not valid.");
    if (!isInt(s.rows, 1, SHARE_MAX_ROWS) || !isInt(s.cols, 1, SHARE_MAX_COLS) || s.rows * s.cols > SHARE_MAX_GRID) {
      return bad("A sheet covers too large an area for a share link.");
    }
    if (!s.cells || typeof s.cells !== "object" || Array.isArray(s.cells)) return bad("A sheet in the snapshot is not valid.");

    const cells = {};
    for (const [key, c] of Object.entries(s.cells)) {
      const pos = parseShareKey(key);
      if (!pos || pos.row > s.rows || pos.col > s.cols || !c || typeof c !== "object") {
        return bad("A cell in the snapshot is not valid.");
      }
      total += 1;
      if (total > SHARE_MAX_CELLS) return bad("The snapshot has too many cells.");
      const entry = {};
      if (typeof c.t === "string" && c.t) entry.t = c.t.slice(0, SHARE_MAX_TEXT);
      if (c.b === 1) entry.b = 1;
      if (c.i === 1) entry.i = 1;
      if (typeof c.c === "string" && HEX_RE.test(c.c)) entry.c = c.c;
      if (typeof c.bg === "string" && HEX_RE.test(c.bg)) entry.bg = c.bg;
      if (typeof c.a === "string" && ALIGNS.has(c.a)) entry.a = c.a;
      if (isInt(c.rs, 2, SHARE_MAX_ROWS)) entry.rs = c.rs;
      if (isInt(c.cs, 2, SHARE_MAX_COLS)) entry.cs = c.cs;
      cells[key] = entry;
    }

    const widths = {};
    for (const [index, width] of Object.entries(s.widths && typeof s.widths === "object" ? s.widths : {})) {
      if (/^\d{1,3}$/.test(index) && Number(index) < s.cols && typeof width === "number" && Number.isFinite(width)) {
        widths[index] = Math.min(600, Math.max(24, Math.round(width)));
      }
    }

    sheets.push({ name: String(s.name ?? "Sheet").slice(0, 100) || "Sheet", rows: s.rows, cols: s.cols, cells, widths });
  }

  return {
    ok: true,
    snapshot: {
      v: SHARE_VERSION,
      name: String(input.name ?? "").slice(0, 200) || "Shared workbook",
      truncated: input.truncated === true,
      sheets,
    },
  };
}
