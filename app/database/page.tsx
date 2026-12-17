"use client";

import Link from "next/link";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";

import {
  COLUMN_TYPES,
  addRow,
  createTable,
  deleteRow,
  makeColumn,
  searchRows,
  sortRows,
  summarise,
  tableFromCsv,
  toCsv,
  updateRow,
  validateColumns,
  type Table,
} from "../../lib/db-table.mjs";

const STORE_KEY = "alimxl-database-v1";
const FONT = 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif';

const STARTER: Table = createTable("Customers", [
  { name: "id", type: "integer", primaryKey: true },
  { name: "name", type: "text" },
  { name: "city", type: "text" },
  { name: "balance", type: "decimal" },
  { name: "active", type: "boolean" },
]);

const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: "6px 8px", border: "1px solid #CBD5E1",
  borderRadius: 6, fontSize: 13, background: "#FFFFFF", color: "#0F172A",
};
const btn: React.CSSProperties = {
  padding: "7px 12px", borderRadius: 8, border: "1px solid #CBD5E1", background: "#FFFFFF",
  fontSize: 12, cursor: "pointer", color: "#0F172A",
};

export default function DatabasePage() {
  const [table, setTable] = useState<Table>(STARTER);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [editId, setEditId] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string>("");
  const [query, setQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let saved: Table | null = null;
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) saved = JSON.parse(raw) as Table;
    } catch {
      saved = null;
    }
    startTransition(() => {
      if (saved && Array.isArray(saved.columns) && Array.isArray(saved.rows)) setTable(saved);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(table));
    } catch {
      /* storage full or blocked */
    }
  }, [table, loaded]);

  const visibleRows = useMemo(() => {
    const ordered = sortBy ? sortRows(table, sortBy, direction) : table.rows;
    return searchRows(ordered, query);
  }, [table, sortBy, direction, query]);

  const locked = table.rows.length > 0;
  const schemaErrors = useMemo(() => validateColumns(table.columns), [table.columns]);

  function setColumn(index: number, patch: Partial<(typeof table.columns)[number]>) {
    setTable((prev) => {
      const columns = prev.columns.map((c, i) => {
        if (i !== index) return patch.primaryKey ? { ...c, primaryKey: false } : c;
        const next = { ...c, ...patch };
        next.required = next.primaryKey ? true : patch.required !== undefined ? patch.required : c.required;
        return next;
      });
      return { ...prev, columns };
    });
  }

  function addColumn() {
    setTable((prev) => ({ ...prev, columns: [...prev.columns, makeColumn(`column${prev.columns.length + 1}`)] }));
  }

  function removeColumn(index: number) {
    setTable((prev) => {
      const gone = prev.columns[index]?.name;
      const columns = prev.columns.filter((_, i) => i !== index);
      const rows = prev.rows.map((r) => {
        const values = { ...r.values };
        delete values[gone];
        return { ...r, values };
      });
      return { ...prev, columns, rows };
    });
  }

  function submitRow() {
    if (schemaErrors.length) return setErrors(schemaErrors);
    const result = editId === null ? addRow(table, draft) : updateRow(table, editId, draft);
    if (result.errors.length) return setErrors(result.errors);
    setTable(result.table);
    setDraft({});
    setEditId(null);
    setErrors([]);
    setNotice(editId === null ? "Row added" : "Row updated");
  }

  function startEdit(id: number) {
    const row = table.rows.find((r) => r.id === id);
    if (!row) return;
    const next: Record<string, string> = {};
    table.columns.forEach((c) => {
      const v = row.values[c.name];
      next[c.name] = v === null || v === undefined ? "" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v);
    });
    setDraft(next);
    setEditId(id);
    setErrors([]);
  }

  function removeRow(id: number) {
    if (!window.confirm("Delete this row?")) return;
    setTable((prev) => deleteRow(prev, id));
    if (editId === id) { setEditId(null); setDraft({}); }
  }

  function clickHeader(name: string) {
    if (sortBy === name) setDirection((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy(name); setDirection("asc"); }
  }

  function exportCsv() {
    const blob = new Blob(["\uFEFF" + toCsv(table)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${table.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "table"}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function importCsv(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setNotice("CSV must be smaller than 5 MB.");
    const reader = new FileReader();
    reader.onload = () => {
      const name = file.name.replace(/\.csv$/i, "") || "Imported";
      const result = tableFromCsv(name, String(reader.result || ""));
      if (result.table.columns.length === 0) return setErrors(result.errors);
      setTable(result.table);
      setErrors(result.errors.slice(0, 8));
      setNotice(`Imported ${result.table.rows.length} rows${result.errors.length ? `, ${result.errors.length} skipped` : ""}`);
    };
    reader.readAsText(file);
  }

  function resetAll() {
    if (!window.confirm("Remove the table and all rows?")) return;
    setTable(createTable("Table1", [{ name: "id", type: "integer", primaryKey: true }, { name: "name", type: "text" }]));
    setDraft({}); setEditId(null); setErrors([]);
  }

  return (
    <main style={{ minHeight: "100vh", background: "#F1F5F9", fontFamily: FONT, color: "#0F172A" }}>
      <header style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "12px 20px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0" }}>
        <Link href="/" style={{ textDecoration: "none", color: "#1687E8", fontWeight: 700, fontSize: 13 }}>ALIMXL</Link>
        <strong style={{ fontSize: 15 }}>Database</strong>
        <input aria-label="Table name" value={table.name} onChange={(e) => setTable({ ...table, name: e.target.value })}
          style={{ ...inputStyle, width: 190 }} />
        <span style={{ fontSize: 12, color: "#64748B" }}>{table.rows.length} rows · saved in this browser</span>
        <span style={{ flex: 1 }} />
        <button type="button" style={btn} onClick={() => fileRef.current?.click()}>Import CSV</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={importCsv} style={{ display: "none" }} />
        <button type="button" style={{ ...btn, background: "#1687E8", color: "#FFFFFF", border: "none", fontWeight: 700 }} onClick={exportCsv}>Export CSV</button>
        <button type="button" style={{ ...btn, color: "#B91C1C", borderColor: "#FCA5A5" }} onClick={resetAll}>Reset</button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "300px minmax(0, 1fr)", gap: 16, padding: 16, alignItems: "start" }}>
        <aside style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 14, display: "grid", gap: 8 }}>
          <strong style={{ fontSize: 13 }}>Columns</strong>
          {locked && <p style={{ margin: 0, fontSize: 11, color: "#94A3B8" }}>Names and types are locked while the table has rows. You can still add or remove columns.</p>}
          {table.columns.map((col, index) => (
            <div key={index} style={{ display: "grid", gridTemplateColumns: "1fr 108px 28px", gap: 5, alignItems: "center" }}>
              <input style={inputStyle} value={col.name} disabled={locked} aria-label="Column name"
                onChange={(e) => setColumn(index, { name: e.target.value })} />
              <select style={inputStyle} value={col.type} disabled={locked} aria-label="Column type"
                onChange={(e) => setColumn(index, { type: e.target.value })}>
                {COLUMN_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
              <button type="button" onClick={() => removeColumn(index)} aria-label="Remove column"
                style={{ ...btn, padding: "4px 0", color: "#B91C1C", borderColor: "#FCA5A5" }}>×</button>
              <label style={{ gridColumn: "1 / 4", display: "flex", gap: 10, fontSize: 11, color: "#64748B" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <input type="checkbox" checked={col.primaryKey} disabled={locked} onChange={(e) => setColumn(index, { primaryKey: e.target.checked })} /> Primary key
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <input type="checkbox" checked={col.required} disabled={col.primaryKey} onChange={(e) => setColumn(index, { required: e.target.checked })} /> Required
                </span>
              </label>
            </div>
          ))}
          <button type="button" style={{ ...btn, borderStyle: "dashed", color: "#0B5FA5" }} onClick={addColumn}>+ Add column</button>
          {schemaErrors.map((e) => <p key={e} style={{ margin: 0, fontSize: 12, color: "#B91C1C" }}>{e}</p>)}
        </aside>

        <section style={{ display: "grid", gap: 12, minWidth: 0 }}>
          <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 12, display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 13 }}>{editId === null ? "New row" : "Edit row"}</strong>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(Math.max(table.columns.length, 1), 5)}, minmax(0, 1fr))`, gap: 8 }}>
              {table.columns.map((col) => (
                <label key={col.name} style={{ display: "grid", gap: 3, fontSize: 11, color: "#475467" }}>
                  <span style={{ fontWeight: 600 }}>{col.name}{col.required ? " *" : ""}</span>
                  {col.type === "boolean" ? (
                    <select style={inputStyle} value={draft[col.name] ?? ""} onChange={(e) => setDraft({ ...draft, [col.name]: e.target.value })}>
                      <option value="">—</option><option value="yes">Yes</option><option value="no">No</option>
                    </select>
                  ) : (
                    <input style={inputStyle} type={col.type === "date" ? "date" : "text"} inputMode={col.type === "integer" || col.type === "decimal" ? "decimal" : undefined}
                      value={draft[col.name] ?? ""} onChange={(e) => setDraft({ ...draft, [col.name]: e.target.value })} />
                  )}
                </label>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" onClick={submitRow}
                style={{ ...btn, background: "#1687E8", color: "#FFFFFF", border: "none", fontWeight: 700 }}>
                {editId === null ? "Add row" : "Save changes"}
              </button>
              {editId !== null && <button type="button" style={btn} onClick={() => { setEditId(null); setDraft({}); setErrors([]); }}>Cancel</button>}
              {notice && errors.length === 0 && <span style={{ fontSize: 12, color: "#15803D" }}>{notice}</span>}
            </div>
            {errors.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: "#B91C1C" }}>
                {errors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            )}
          </div>

          <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", padding: 10, borderBottom: "1px solid #E2E8F0" }}>
              <input style={{ ...inputStyle, maxWidth: 260 }} placeholder="Search all columns" value={query} onChange={(e) => setQuery(e.target.value)} />
              <span style={{ fontSize: 12, color: "#64748B" }}>{visibleRows.length} of {table.rows.length} rows</span>
            </div>
            <div style={{ overflow: "auto", maxHeight: "56vh" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr>
                    {table.columns.map((col) => (
                      <th key={col.name} onClick={() => clickHeader(col.name)}
                        style={{ position: "sticky", top: 0, background: "#F8FAFC", textAlign: "left", padding: "8px 10px", borderBottom: "1px solid #E2E8F0", cursor: "pointer", whiteSpace: "nowrap" }}>
                        {col.name}{col.primaryKey ? " 🔑" : ""}{sortBy === col.name ? (direction === "asc" ? " ▲" : " ▼") : ""}
                      </th>
                    ))}
                    <th style={{ position: "sticky", top: 0, background: "#F8FAFC", borderBottom: "1px solid #E2E8F0", width: 120 }} />
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row) => (
                    <tr key={row.id} style={{ background: editId === row.id ? "#EFF7FF" : undefined }}>
                      {table.columns.map((col) => {
                        const v = row.values[col.name];
                        const numeric = col.type === "integer" || col.type === "decimal";
                        return (
                          <td key={col.name} style={{ padding: "7px 10px", borderBottom: "1px solid #F1F5F9", textAlign: numeric ? "right" : "left", whiteSpace: "nowrap" }}>
                            {v === null || v === undefined ? "" : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)}
                          </td>
                        );
                      })}
                      <td style={{ padding: "4px 8px", borderBottom: "1px solid #F1F5F9", whiteSpace: "nowrap" }}>
                        <button type="button" style={{ ...btn, padding: "3px 8px" }} onClick={() => startEdit(row.id)}>Edit</button>{" "}
                        <button type="button" style={{ ...btn, padding: "3px 8px", color: "#B91C1C", borderColor: "#FCA5A5" }} onClick={() => removeRow(row.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                  {visibleRows.length === 0 && (
                    <tr><td colSpan={table.columns.length + 1} style={{ padding: 28, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>
                      {table.rows.length === 0 ? "No rows yet. Fill the form above and press Add row." : "No row matches your search."}
                    </td></tr>
                  )}
                </tbody>
                {table.columns.some((c) => c.type === "integer" || c.type === "decimal") && table.rows.length > 0 && (
                  <tfoot>
                    <tr>
                      {table.columns.map((col) => {
                        const numeric = col.type === "integer" || col.type === "decimal";
                        const s = numeric ? summarise(table, col.name) : null;
                        return (
                          <td key={col.name} style={{ padding: "8px 10px", background: "#F8FAFC", fontSize: 11, color: "#475467", textAlign: numeric ? "right" : "left", borderTop: "1px solid #E2E8F0" }}>
                            {s && s.sum !== undefined ? `Σ ${s.sum.toLocaleString("en-US", { maximumFractionDigits: 2 })} · avg ${(s.average ?? 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}` : ""}
                          </td>
                        );
                      })}
                      <td style={{ background: "#F8FAFC", borderTop: "1px solid #E2E8F0" }} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
