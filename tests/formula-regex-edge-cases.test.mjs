import { test } from "node:test";
import assert from "node:assert/strict";
import { runFeature } from "../lib/missing-features.mjs";

const run = (id, args) => {
  const result = runFeature(id, args);
  assert.equal(result.ok, true, result.error);
  return result.result;
};

test("REGEXTEST is case-sensitive by default", () => {
  assert.equal(run("REGEXTEST", { text: "ABC", pattern: "^abc$" }), false);
  assert.equal(run("REGEXTEST", { text: "ABC", pattern: "^abc$", caseInsensitive: true }), true);
});

test("REGEXEXTRACT returns a numbered capture group", () => {
  assert.equal(run("REGEXEXTRACT", { text: "abc123def", pattern: "([a-z]+)(\\d+)", group: 2 }), "123");
});

test("REGEXEXTRACT returns #N/A when there is no match", () => {
  const result = runFeature("REGEXEXTRACT", { text: "abc", pattern: "\\d+" });
  assert.equal(result.ok, false);
  assert.equal(result.error, "#N/A");
});

test("REGEXREPLACE supports capture-group references", () => {
  assert.equal(run("REGEXREPLACE", { text: "a1b22", pattern: "(\\d+)", replacement: "[$1]" }), "a[1]b[22]");
});

test("REGEX functions reject an invalid pattern", () => {
  const result = runFeature("REGEXTEST", { text: "x", pattern: "(" });
  assert.equal(result.ok, false);
});
