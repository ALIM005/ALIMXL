import test from "node:test";
import assert from "node:assert/strict";
import { LAYOUTS, addSlide, createDeck, createSlide, duplicateSlide, sanitizeDeck, updateSlide } from "../lib/present-model.mjs";
import { LAYOUT_DEFS } from "../lib/present-layouts.mjs";

test("present layouts: every layout is accepted and unknown ones fall back", () => {
  assert.equal(LAYOUTS.length, LAYOUT_DEFS.length);
  for (const id of LAYOUTS) assert.equal(createSlide(id).layout, id);
  assert.equal(createSlide("nope").layout, "content");
  assert.deepEqual(createSlide("six").more, []);
  const deck = addSlide(createDeck(), 1, "four");
  assert.equal(deck.slides[1].layout, "four");
  const changed = updateSlide(deck, 1, { layout: "six" });
  assert.equal(changed.slides[1].layout, "six");
  assert.equal(updateSlide(deck, 1, { layout: "nope" }).slides[1].layout, "four");
});

test("present layouts: extra content areas are stored, copied and cleaned", () => {
  const deck = addSlide(createDeck(), 1, "two-content");
  const withMore = updateSlide(deck, 1, { more: [["Right side"], ["Third"]] });
  assert.deepEqual(withMore.slides[1].more, [["Right side"], ["Third"]]);
  assert.deepEqual(deck.slides[1].more, []);

  const copy = duplicateSlide(withMore, 1);
  copy.slides[2].more[0].push("changed");
  assert.deepEqual(withMore.slides[1].more[0], ["Right side"]);

  const cleaned = sanitizeDeck({
    version: 1,
    slides: [{ id: "a", layout: "six", more: [["x"], "bad", ["y", "z"], [], [], [], ["too many"]] }, { id: "b", more: "nope" }, { id: "c" }],
  });
  assert.equal(cleaned.ok, true);
  assert.equal(cleaned.deck.slides[0].layout, "six");
  assert.equal(cleaned.deck.slides[0].more.length, 5);
  assert.deepEqual(cleaned.deck.slides[0].more[1], []);
  assert.deepEqual(cleaned.deck.slides[1].more, []);
  assert.deepEqual(cleaned.deck.slides[2].more, []);
});
