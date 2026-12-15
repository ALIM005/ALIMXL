import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_SLIDES,
  THEMES,
  addSlide,
  contrastRatio,
  createDeck,
  deleteSlide,
  duplicateSlide,
  getTheme,
  moveSlide,
  renameDeck,
  sanitizeDeck,
  setTheme,
  updateSlide,
} from "../lib/present-model.mjs";

test("present: six themes with unique ids and readable colours", () => {
  assert.equal(THEMES.length, 6);
  assert.equal(new Set(THEMES.map((t) => t.id)).size, 6);
  for (const t of THEMES) {
    assert.ok(contrastRatio(t.text, t.background) >= 4.5, t.id + " text contrast");
    assert.ok(contrastRatio(t.title, t.background) >= 3, t.id + " title contrast");
  }
});

test("present: contrast ratio matches known values", () => {
  assert.ok(Math.abs(contrastRatio("#000000", "#FFFFFF") - 21) < 0.01);
  assert.ok(Math.abs(contrastRatio("#FFFFFF", "#FFFFFF") - 1) < 0.01);
  assert.throws(() => contrastRatio("red", "#FFFFFF"));
});

test("present: a new deck has one content slide and the brand theme", () => {
  const deck = createDeck();
  assert.equal(deck.slides.length, 1);
  assert.equal(deck.slides[0].layout, "content");
  assert.equal(deck.themeId, "clean-mint");
  assert.equal(createDeck("  ", "nope").name, "Untitled presentation");
  assert.equal(createDeck("A", "nope").themeId, "clean-mint");
  assert.equal(getTheme("missing").id, "clean-mint");
});

test("present: add, duplicate, move and delete never change the original deck", () => {
  const base = createDeck();
  const added = addSlide(base, 1, "section");
  assert.equal(base.slides.length, 1);
  assert.equal(added.slides.length, 2);
  assert.equal(added.slides[1].layout, "section");

  const dup = duplicateSlide(updateSlide(added, 1, { title: "Hello", body: ["a"] }), 1);
  assert.equal(dup.slides.length, 3);
  assert.equal(dup.slides[2].title, "Hello");
  assert.notEqual(dup.slides[1].id, dup.slides[2].id);
  assert.notEqual(dup.slides[1].body, dup.slides[2].body);

  const moved = moveSlide(dup, 0, 2);
  assert.equal(moved.slides[2].id, dup.slides[0].id);
  assert.equal(moveSlide(dup, 0, 0), dup);
  assert.equal(moveSlide(dup, 0, 9), dup);

  const removed = deleteSlide(moved, 0);
  assert.equal(removed.slides.length, 2);
});

test("present: the last slide cannot be deleted and bad indexes do nothing", () => {
  const deck = createDeck();
  assert.equal(deleteSlide(deck, 0), deck);
  const two = addSlide(deck);
  assert.equal(deleteSlide(two, 5), two);
  assert.equal(deleteSlide(two, -1), two);
  assert.equal(updateSlide(two, 7, { title: "x" }), two);
});

test("present: a deck stops at the slide limit", () => {
  let deck = createDeck();
  for (let i = 0; i < MAX_SLIDES + 5; i += 1) deck = addSlide(deck);
  assert.equal(deck.slides.length, MAX_SLIDES);
  assert.equal(addSlide(deck), deck);
  assert.equal(duplicateSlide(deck, 0), deck);
});

test("present: slide text is cleaned and limited", () => {
  const deck = createDeck();
  const long = "x".repeat(900);
  const next = updateSlide(deck, 0, {
    title: long,
    body: Array.from({ length: 50 }, () => long),
    notes: "n\u0000ote",
    layout: "bogus",
  });
  assert.equal(next.slides[0].title.length, 200);
  assert.equal(next.slides[0].body.length, 30);
  assert.equal(next.slides[0].body[0].length, 500);
  assert.equal(next.slides[0].notes, "note");
  assert.equal(next.slides[0].layout, "content");
});

test("present: theme and name changes ignore bad values", () => {
  const deck = createDeck();
  assert.equal(setTheme(deck, "nope"), deck);
  assert.equal(setTheme(deck, "midnight").themeId, "midnight");
  assert.equal(renameDeck(deck, "   "), deck);
  assert.equal(renameDeck(deck, " Plan ").name, "Plan");
});

test("present: loading a saved deck repairs or refuses damaged data", () => {
  const good = sanitizeDeck(createDeck("Saved", "paper"));
  assert.equal(good.ok, true);
  assert.equal(good.deck.themeId, "paper");

  assert.equal(sanitizeDeck(null).ok, false);
  assert.equal(sanitizeDeck([]).ok, false);
  assert.equal(sanitizeDeck({ version: 2, slides: [{}] }).ok, false);
  assert.equal(sanitizeDeck({ version: 1, slides: [] }).ok, false);
  assert.equal(sanitizeDeck({ version: 1, slides: [5] }).ok, false);
  assert.equal(sanitizeDeck({ version: 1, slides: new Array(MAX_SLIDES + 1).fill({}) }).ok, false);

  const repaired = sanitizeDeck({
    version: 1,
    id: "bad id!",
    name: "",
    themeId: "gone",
    slides: [
      { id: "a", layout: "weird", title: 7, body: "no", notes: null },
      { id: "a", title: "dup" },
    ],
  });
  assert.equal(repaired.ok, true);
  assert.equal(repaired.deck.themeId, "clean-mint");
  assert.equal(repaired.deck.name, "Untitled presentation");
  assert.notEqual(repaired.deck.slides[0].id, repaired.deck.slides[1].id);
  assert.equal(repaired.deck.slides[0].layout, "content");
  assert.deepEqual(repaired.deck.slides[0].body, []);
  assert.equal(repaired.deck.slides[0].title, "7");
  assert.match(repaired.deck.id, /^deck_/);
});
