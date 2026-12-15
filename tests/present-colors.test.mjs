import test from "node:test";
import assert from "node:assert/strict";
import { normalizeHex, hslToHex, PALETTE, pushRecent } from "../lib/present-colors.mjs";

test("normalizeHex accepts 3 and 6 digit colours with or without #", () => {
  assert.equal(normalizeHex("#abc"), "#AABBCC");
  assert.equal(normalizeHex("04290f"), "#04290F");
  assert.equal(normalizeHex("  #04290F "), "#04290F");
  for (const bad of ["", "#12", "#12345", "#gggggg", "red", null, 5]) assert.equal(normalizeHex(bad), null);
});

test("hslToHex returns exact primaries and greys", () => {
  assert.equal(hslToHex(0, 0, 0), "#000000");
  assert.equal(hslToHex(0, 0, 100), "#FFFFFF");
  assert.equal(hslToHex(0, 100, 50), "#FF0000");
  assert.equal(hslToHex(120, 100, 50), "#00FF00");
  assert.equal(hslToHex(240, 100, 50), "#0000FF");
});

test("the palette is a 9 by 12 grid of valid colours, black to white then colour rows", () => {
  assert.equal(PALETTE.length, 9);
  assert.ok(PALETTE.every((row) => row.length === 12));
  assert.equal(PALETTE[0][0], "#000000");
  assert.equal(PALETTE[0][11], "#FFFFFF");
  assert.ok(PALETTE.flat().every((c) => normalizeHex(c) === c));
  assert.ok(new Set(PALETTE.flat()).size > 90);
});

test("pushRecent puts the newest first, removes duplicates and limits the list", () => {
  assert.deepEqual(pushRecent(["#111111", "#222222"], "#333333"), ["#333333", "#111111", "#222222"]);
  assert.deepEqual(pushRecent(["#111111", "#222222"], "#222222"), ["#222222", "#111111"]);
  assert.deepEqual(pushRecent(["#111111", "xyz"], "nope"), ["#111111"]);
  const many = Array.from({ length: 12 }, (_, i) => "#" + String(i).padStart(6, "0"));
  assert.equal(pushRecent(many, "#ABCDEF").length, 8);
  assert.equal(pushRecent(many, "#ABCDEF")[0], "#ABCDEF");
});
