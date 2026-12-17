import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DOCUMENT_TYPES, TEMPLATES_ENTRY, documentColorFor, documentIconFor, DEFAULT_DOCUMENT_COLOR } from "../lib/document-types.mjs";

const ICON_KEYS = new Set(["text", "sheet", "slides", "draw", "formula", "database", "html", "form", "labels", "cards", "master"]);

test("registry keeps the LibreOffice order", () => {
  assert.deepEqual(
    DOCUMENT_TYPES.map((d) => d.label),
    ["Text Document", "Spreadsheet", "Presentation", "Drawing", "Formula", "Database", "HTML Document", "XML Form Document", "Labels", "Business Cards", "Master Document"],
  );
});

test("ids and labels are unique, icons are known", () => {
  assert.equal(new Set(DOCUMENT_TYPES.map((d) => d.id)).size, DOCUMENT_TYPES.length);
  assert.equal(new Set(DOCUMENT_TYPES.map((d) => d.label)).size, DOCUMENT_TYPES.length);
  for (const d of DOCUMENT_TYPES) assert.ok(ICON_KEYS.has(d.icon), d.id);
});

test("status always follows path", () => {
  for (const d of DOCUMENT_TYPES) {
    if (d.path === null) assert.equal(d.status, "soon", d.id);
    else {
      assert.equal(d.status, "available", d.id);
      assert.match(d.path, /^\/[^\s]*$/, d.id);
    }
  }
  const ready = DOCUMENT_TYPES.filter((d) => d.status === "available").map((d) => d.id);
  assert.deepEqual(ready, ["text", "spreadsheet", "presentation"]);
});

test("colours are hex and lookups fall back safely", () => {
  for (const d of DOCUMENT_TYPES) assert.match(d.color, /^#[0-9A-F]{6}$/i, d.id);
  assert.equal(documentColorFor("Drawing"), "#DFA600");
  assert.equal(documentColorFor(TEMPLATES_ENTRY.label), DEFAULT_DOCUMENT_COLOR);
  assert.equal(documentColorFor("nope"), DEFAULT_DOCUMENT_COLOR);
  assert.equal(documentIconFor("HTML Document"), "html");
  assert.equal(documentIconFor("nope"), "text");
});

test("no New menu keeps its own hard-coded copy of the list", () => {
  const files = ["../components/NewDocumentMenu.tsx", "../components/PresentEditor.tsx", "../app/page.tsx"];
  const soon = DOCUMENT_TYPES.filter((d) => d.status === "soon").map((d) => d.label);
  for (const rel of files) {
    const src = readFileSync(new URL(rel, import.meta.url), "utf8");
    for (const label of soon) {
      assert.ok(!src.includes('"' + label + '"'), rel + " still hard-codes " + label);
    }
  }
});
