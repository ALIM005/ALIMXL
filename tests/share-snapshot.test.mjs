import test from "node:test";
import assert from "node:assert/strict";
import {
  buildShareSnapshot,
  sanitizeShareSnapshot,
  isValidShareToken,
  newShareToken,
  parseShareKey,
  shareColLabel,
} from "../lib/share-snapshot.mjs";

function parseKey(key) {
  const m = /^([A-Z]+)(\d+)$/.exec(key);
  if (!m) return null;
  let col = 0;
  for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
  return { row: Number(m[2]) - 1, col: col - 1 };
}
const getValue = (sheet, key) => (sheet.cells[key].value.startsWith("=") ? 42 : sheet.cells[key].value);
const format = (value) => String(value);

test("share: uses computed values, never formulas", () => {
  const sheets = [{ name: "S", cells: { A1: { value: "=SUM(B1:B2)" }, B1: { value: "hello" } } }];
  const snap = buildShareSnapshot({ name: "W", sheets, getValue, format, parseKey });
  assert.equal(snap.sheets[0].cells.A1.t, "42");
  assert.equal(snap.sheets[0].cells.B1.t, "hello");
  assert.ok(!JSON.stringify(snap).includes("SUM"));
});

test("share: hidden rows and columns are not shared", () => {
  const sheets = [
    {
      name: "S",
      hiddenRows: [1],
      hiddenCols: [2],
      cells: { A1: { value: "a" }, A2: { value: "secret-row" }, C1: { value: "secret-col" } },
    },
  ];
  const text = JSON.stringify(buildShareSnapshot({ name: "W", sheets, getValue, format, parseKey }));
  assert.ok(text.includes('"a"'));
  assert.ok(!text.includes("secret"));
});

test("share: merged anchors keep spans and covered cells are skipped", () => {
  const sheets = [
    {
      name: "S",
      cells: { A1: { value: "m", rowSpan: 2, colSpan: 2 }, B1: { value: "", mergedInto: "A1" } },
    },
  ];
  const sheet = buildShareSnapshot({ name: "W", sheets, getValue, format, parseKey }).sheets[0];
  assert.equal(sheet.cells.A1.rs, 2);
  assert.equal(sheet.cells.A1.cs, 2);
  assert.equal(sheet.cells.B1, undefined);
  assert.equal(sheet.rows, 2);
  assert.equal(sheet.cols, 2);
});

test("share: a very sparse, huge area is refused", () => {
  const sheets = [{ name: "S", cells: { A1: { value: "x" }, CV4000: { value: "y" } } }];
  assert.throws(() => buildShareSnapshot({ name: "W", sheets, getValue, format, parseKey }));
});

test("share: sanitize drops unsafe colours and unknown fields", () => {
  const result = sanitizeShareSnapshot({
    v: 1,
    name: "W",
    truncated: false,
    sheets: [
      {
        name: "S",
        rows: 2,
        cols: 2,
        widths: {},
        cells: { A1: { t: "ok", c: "red; background:url(x)", bg: "#fff", evil: "<script>" } },
      },
    ],
  });
  assert.ok(result.ok);
  assert.deepEqual(result.snapshot.sheets[0].cells.A1, { t: "ok", bg: "#fff" });
});

test("share: sanitize rejects bad keys and oversized areas", () => {
  const base = { v: 1, name: "W", sheets: [{ name: "S", rows: 1, cols: 1, widths: {}, cells: {} }] };
  assert.ok(sanitizeShareSnapshot(base).ok);
  assert.ok(!sanitizeShareSnapshot({ ...base, sheets: [{ ...base.sheets[0], cells: { __proto__x: {} } }] }).ok);
  assert.ok(!sanitizeShareSnapshot({ ...base, sheets: [{ ...base.sheets[0], rows: 5000, cols: 100 }] }).ok);
  assert.ok(!sanitizeShareSnapshot({ v: 2 }).ok);
});

test("share: tokens are random, long and valid", () => {
  const a = newShareToken();
  const b = newShareToken();
  assert.notEqual(a, b);
  assert.ok(isValidShareToken(a));
  assert.ok(!isValidShareToken("short"));
  assert.ok(!isValidShareToken("../etc/passwd"));
});

test("share: key helpers", () => {
  assert.deepEqual(parseShareKey("AB12"), { row: 12, col: 28 });
  assert.equal(parseShareKey("a1"), null);
  assert.equal(shareColLabel(27), "AA");
});
