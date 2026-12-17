// Database module, step 1: table model, typed validation, CSV in/out, sorting and search.
// Pure functions only. Tables are plain objects so they can be saved as JSON.

export const COLUMN_TYPES = Object.freeze([
  { id: "text", label: "Text" },
  { id: "integer", label: "Whole number" },
  { id: "decimal", label: "Decimal number" },
  { id: "date", label: "Date" },
  { id: "boolean", label: "Yes / No" },
]);

const TYPE_IDS = COLUMN_TYPES.map((t) => t.id);

export function makeColumn(name, type = "text", primaryKey = false) {
  const clean = String(name ?? "").trim();
  return {
    name: clean,
    type: TYPE_IDS.includes(type) ? type : "text",
    primaryKey: Boolean(primaryKey),
    required: Boolean(primaryKey),
  };
}

export function createTable(name, columns = []) {
  const cols = columns.map((c) => (typeof c === "string" ? makeColumn(c) : { ...makeColumn(c.name, c.type, c.primaryKey), required: Boolean(c.required || c.primaryKey) }));
  return { name: String(name ?? "").trim() || "Table1", columns: cols, rows: [], nextId: 1 };
}

export function validateColumns(columns) {
  const errors = [];
  const seen = new Set();
  columns.forEach((col, i) => {
    const key = col.name.trim().toLowerCase();
    if (!key) errors.push(`Column ${i + 1} has no name`);
    else if (seen.has(key)) errors.push(`Column name "${col.name}" is used twice`);
    seen.add(key);
  });
  if (columns.filter((c) => c.primaryKey).length > 1) errors.push("Only one primary key is allowed");
  return errors;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function coerceValue(type, raw) {
  const text = raw === null || raw === undefined ? "" : String(raw).trim();
  if (text === "") return { ok: true, value: null };
  switch (type) {
    case "integer":
      if (!/^-?\d+$/.test(text)) return { ok: false, error: "must be a whole number" };
      return { ok: true, value: Number(text) };
    case "decimal": {
      const n = Number(text.replace(/,/g, ""));
      if (!Number.isFinite(n)) return { ok: false, error: "must be a number" };
      return { ok: true, value: n };
    }
    case "date": {
      const m = DATE_RE.exec(text);
      if (!m) return { ok: false, error: "must be a date like 2026-12-31" };
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      const probe = new Date(Date.UTC(y, mo - 1, d));
      if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
        return { ok: false, error: "is not a real date" };
      }
      return { ok: true, value: text };
    }
    case "boolean": {
      const t = text.toLowerCase();
      if (["true", "yes", "y", "1"].includes(t)) return { ok: true, value: true };
      if (["false", "no", "n", "0"].includes(t)) return { ok: true, value: false };
      return { ok: false, error: "must be yes or no" };
    }
    default:
      return { ok: true, value: text };
  }
}

export function validateRow(table, input, ignoreId = null) {
  const errors = [];
  const values = {};
  table.columns.forEach((col) => {
    const result = coerceValue(col.type, input[col.name]);
    if (!result.ok) {
      errors.push(`${col.name} ${result.error}`);
      return;
    }
    if (col.required && result.value === null) {
      errors.push(`${col.name} is required`);
      return;
    }
    values[col.name] = result.value;
  });
  const pk = table.columns.find((c) => c.primaryKey);
  if (pk && values[pk.name] !== undefined && values[pk.name] !== null) {
    const clash = table.rows.some((r) => r.id !== ignoreId && r.values[pk.name] === values[pk.name]);
    if (clash) errors.push(`${pk.name} "${values[pk.name]}" already exists`);
  }
  return { ok: errors.length === 0, errors, values };
}

export function addRow(table, input) {
  const check = validateRow(table, input);
  if (!check.ok) return { table, errors: check.errors };
  const row = { id: table.nextId, values: check.values };
  return { table: { ...table, rows: [...table.rows, row], nextId: table.nextId + 1 }, errors: [] };
}

export function updateRow(table, id, input) {
  const check = validateRow(table, input, id);
  if (!check.ok) return { table, errors: check.errors };
  const rows = table.rows.map((r) => (r.id === id ? { ...r, values: check.values } : r));
  return { table: { ...table, rows }, errors: [] };
}

export function deleteRow(table, id) {
  return { ...table, rows: table.rows.filter((r) => r.id !== id) };
}

export function sortRows(table, columnName, direction = "asc") {
  const col = table.columns.find((c) => c.name === columnName);
  if (!col) return [...table.rows];
  const sign = direction === "desc" ? -1 : 1;
  return [...table.rows].sort((a, b) => {
    const x = a.values[columnName];
    const y = b.values[columnName];
    if (x === null || x === undefined) return y === null || y === undefined ? 0 : 1;
    if (y === null || y === undefined) return -1;
    if (typeof x === "number" && typeof y === "number") return (x - y) * sign;
    if (typeof x === "boolean" && typeof y === "boolean") return (Number(x) - Number(y)) * sign;
    return String(x).localeCompare(String(y), undefined, { numeric: true }) * sign;
  });
}

export function searchRows(rows, query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((r) => Object.values(r.values).some((v) => v !== null && String(v).toLowerCase().includes(q)));
}

export function summarise(table, columnName) {
  const col = table.columns.find((c) => c.name === columnName);
  const values = table.rows.map((r) => r.values[columnName]).filter((v) => v !== null && v !== undefined);
  const base = { count: values.length };
  if (!col || (col.type !== "integer" && col.type !== "decimal") || values.length === 0) return base;
  const sum = values.reduce((a, b) => a + b, 0);
  return { ...base, sum, average: sum / values.length, min: Math.min(...values), max: Math.max(...values) };
}

function csvCell(value) {
  if (value === null || value === undefined) return "";
  const text = typeof value === "boolean" ? (value ? "yes" : "no") : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(table) {
  const head = table.columns.map((c) => csvCell(c.name)).join(",");
  const lines = table.rows.map((r) => table.columns.map((c) => csvCell(r.values[c.name])).join(","));
  return [head, ...lines].join("\r\n") + "\r\n";
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const src = String(text ?? "").replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function inferType(samples) {
  const filled = samples.map((s) => s.trim()).filter(Boolean);
  if (filled.length === 0) return "text";
  if (filled.every((s) => /^-?\d+$/.test(s))) return "integer";
  if (filled.every((s) => Number.isFinite(Number(s.replace(/,/g, ""))) && /\d/.test(s))) return "decimal";
  if (filled.every((s) => coerceValue("date", s).ok)) return "date";
  if (filled.every((s) => ["true", "false", "yes", "no"].includes(s.toLowerCase()))) return "boolean";
  return "text";
}

export function tableFromCsv(name, text) {
  const grid = parseCsv(text);
  if (grid.length === 0) return { table: createTable(name, []), errors: ["The file is empty"] };
  const [head, ...body] = grid;
  const names = head.map((h, i) => h.trim() || `Column${i + 1}`);
  const columns = names.map((n, i) => makeColumn(n, inferType(body.map((r) => r[i] ?? ""))));
  const colErrors = validateColumns(columns);
  if (colErrors.length) return { table: createTable(name, []), errors: colErrors };
  let table = createTable(name, columns);
  const errors = [];
  body.forEach((cells, index) => {
    const input = {};
    columns.forEach((c, i) => { input[c.name] = cells[i] ?? ""; });
    const result = addRow(table, input);
    if (result.errors.length) errors.push(`Row ${index + 2}: ${result.errors.join("; ")}`);
    else table = result.table;
  });
  return { table, errors };
}
