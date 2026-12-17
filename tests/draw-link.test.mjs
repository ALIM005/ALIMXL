import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const registry = readFileSync(new URL("../lib/document-types.mjs", import.meta.url), "utf8");
const lines = registry.split(/\r?\n/);
const lineOf = (id) => lines.find((l) => l.includes(`id: "${id}"`)) ?? "";
const pathOf = (id) => lineOf(id).match(/path: (null|"[^"]*")/)?.[1];

test("Drawing opens the new drawing screen", () => {
  assert.equal(pathOf("drawing"), '"/draw?new=1"');
});

test("the other unfinished types still show as Soon", () => {
  const soon = lines
    .filter((l) => /\bid: "[a-z-]+"/.test(l) && /path: null/.test(l))
    .map((l) => l.match(/\bid: "([a-z-]+)"/)[1])
    .sort();
  assert.deepEqual(soon, ["business-cards", "database", "formula", "html", "labels", "master", "xml-form"]);
});

test("the three working types are not marked Soon", () => {
  for (const id of ["text", "spreadsheet", "presentation"]) {
    const line = lineOf(id);
    assert.ok(line, id + " entry exists");
    assert.ok(!/path: null/.test(line), id + " is not Soon");
  }
});
