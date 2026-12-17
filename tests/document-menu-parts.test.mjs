import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DOCUMENT_TYPES } from "../lib/document-types.mjs";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");

test("shared parts know every icon key that has its own icon", () => {
  const src = read("../components/DocumentTypeParts.tsx");
  for (const key of ["text", "sheet", "slides", "draw", "database", "html"]) {
    assert.ok(new RegExp("\\b" + key + ":").test(src), "missing icon key " + key);
  }
  const keys = new Set(DOCUMENT_TYPES.map((d) => d.icon));
  for (const key of ["text", "sheet", "slides", "draw", "database", "html"]) assert.ok(keys.has(key), key);
});

test("all three New menus use the shared icon and Soon badge", () => {
  for (const rel of ["../components/NewDocumentMenu.tsx", "../components/PresentEditor.tsx", "../app/page.tsx"]) {
    const src = read(rel);
    assert.ok(src.includes("DocumentTypeParts"), rel + " must import DocumentTypeParts");
    assert.ok(src.includes("<DocumentTypeIcon"), rel + " must render <DocumentTypeIcon");
    assert.ok(src.includes("<SoonBadge"), rel + " must render <SoonBadge");
  }
});

test("Present no longer keeps private copies of the document icons", () => {
  const src = read("../components/PresentEditor.tsx");
  for (const name of ["DocSheetIcon", "DocSlidesIcon", "DocDrawIcon", "DocDbIcon", "DocHtmlIcon"]) {
    assert.ok(!src.includes(name), "PresentEditor still has " + name);
  }
});
