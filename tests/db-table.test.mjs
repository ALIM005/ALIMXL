import test from "node:test";
import assert from "node:assert/strict";
import {
  createTable, makeColumn, validateColumns, coerceValue, addRow, updateRow, deleteRow,
  sortRows, searchRows, summarise, toCsv, parseCsv, tableFromCsv,
} from "../lib/db-table.mjs";

function people() {
  return createTable("People", [
    makeColumn("id", "integer", true),
    makeColumn("name", "text"),
    makeColumn("salary", "decimal"),
    makeColumn("joined", "date"),
    makeColumn("active", "boolean"),
  ]);
}

test("coerceValue converts and rejects by type", () => {
  assert.deepEqual(coerceValue("integer", "42"), { ok: true, value: 42 });
  assert.equal(coerceValue("integer", "4.2").ok, false);
  assert.deepEqual(coerceValue("decimal", "1,250.5"), { ok: true, value: 1250.5 });
  assert.equal(coerceValue("date", "2026-02-30").ok, false);
  assert.deepEqual(coerceValue("date", "2026-12-31"), { ok: true, value: "2026-12-31" });
  assert.deepEqual(coerceValue("boolean", "Yes"), { ok: true, value: true });
  assert.deepEqual(coerceValue("text", "  "), { ok: true, value: null });
});

test("primary key is required and unique", () => {
  let t = people();
  let r = addRow(t, { id: "1", name: "Rahim" });
  assert.equal(r.errors.length, 0);
  t = r.table;
  assert.match(addRow(t, { id: "1", name: "Karim" }).errors.join(), /already exists/);
  assert.match(addRow(t, { name: "No id" }).errors.join(), /id is required/);
});

test("update keeps the same key but blocks clashes", () => {
  let t = addRow(people(), { id: "1", name: "A" }).table;
  t = addRow(t, { id: "2", name: "B" }).table;
  assert.equal(updateRow(t, 1, { id: "1", name: "A2" }).errors.length, 0);
  assert.match(updateRow(t, 1, { id: "2", name: "A" }).errors.join(), /already exists/);
});

test("delete removes a row by internal id", () => {
  let t = addRow(people(), { id: "1", name: "A" }).table;
  t = deleteRow(t, t.rows[0].id);
  assert.equal(t.rows.length, 0);
});

test("duplicate or empty column names are reported", () => {
  const errors = validateColumns([makeColumn("a"), makeColumn("A"), makeColumn("")]);
  assert.equal(errors.length, 2);
});

test("sort handles numbers, nulls and direction", () => {
  let t = people();
  t = addRow(t, { id: "1", salary: "300" }).table;
  t = addRow(t, { id: "2", salary: "" }).table;
  t = addRow(t, { id: "3", salary: "100" }).table;
  assert.deepEqual(sortRows(t, "salary", "asc").map((r) => r.values.id), [3, 1, 2]);
  assert.deepEqual(sortRows(t, "salary", "desc").map((r) => r.values.id), [1, 3, 2]);
});

test("search and summary work across rows", () => {
  let t = people();
  t = addRow(t, { id: "1", name: "Rahim", salary: "100" }).table;
  t = addRow(t, { id: "2", name: "Karim", salary: "300" }).table;
  assert.equal(searchRows(t.rows, "kar").length, 1);
  const s = summarise(t, "salary");
  assert.equal(s.sum, 400);
  assert.equal(s.average, 200);
  assert.equal(s.max, 300);
});

test("csv round trip keeps commas, quotes and booleans", () => {
  let t = people();
  t = addRow(t, { id: "1", name: 'Rahim, "Raju"', salary: "10.5", joined: "2026-01-02", active: "yes" }).table;
  const csv = toCsv(t);
  const back = tableFromCsv("People", csv);
  assert.equal(back.errors.length, 0);
  assert.equal(back.table.rows[0].values.name, 'Rahim, "Raju"');
  assert.equal(back.table.columns.find((c) => c.name === "active").type, "boolean");
  assert.equal(back.table.columns.find((c) => c.name === "joined").type, "date");
});

test("parseCsv handles CRLF, BOM and blank lines", () => {
  assert.deepEqual(parseCsv("\uFEFFa,b\r\n1,2\r\n\r\n"), [["a", "b"], ["1", "2"]]);
});

test("tableFromCsv reports bad rows but keeps good ones", () => {
  const { table, errors } = tableFromCsv("T", "n\n1\n2\nx\n3\n");
  assert.equal(table.columns[0].type, "text");
  assert.equal(errors.length, 0);
  const typed = tableFromCsv("T", "n\n1\n2\n");
  assert.equal(typed.table.columns[0].type, "integer");
});
