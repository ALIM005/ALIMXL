import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const m = JSON.parse(fs.readFileSync("docs/FUNCTIONS.json", "utf8"));
const seed = fs.readFileSync("scripts/function-seed.txt", "utf8").split(/\s+/).filter(Boolean);

test("manifest count matches function list", () => {
  assert.equal(m.count, m.functions.length);
});
test("every seed function is in the manifest", () => {
  const names = new Set(m.functions.map((f) => f.name));
  assert.deepEqual(seed.filter((n) => !names.has(n)), []);
});
test("at least 526 functions", () => {
  assert.ok(m.count >= 526);
});
