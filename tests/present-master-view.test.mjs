import test from "node:test";
import assert from "node:assert/strict";
import { MASTER_LEVELS, normalizeFooter, footerLabels, setMasterStyle, setFooter, withMasterStyle, deckMasterFields } from "../lib/present-master-view.mjs";
import { createDeck, addSlide, duplicateSlide, sanitizeDeck } from "../lib/present-model.mjs";
import { setSlideTextStyle } from "../lib/present-style.mjs";

test("the master view lists seven outline levels", () => {
  assert.equal(MASTER_LEVELS.length, 7);
  assert.ok(MASTER_LEVELS[0].scale > MASTER_LEVELS[6].scale);
});

test("footer settings are cleaned and counted per slide", () => {
  assert.equal(normalizeFooter(null), null);
  assert.equal(normalizeFooter({ date: "  ", text: "", number: false }), null);
  assert.deepEqual(normalizeFooter({ date: " 16 Dec ", text: "ALIMXL\nPresent", number: true, junk: 1 }), { date: "16 Dec", text: "ALIMXL Present", number: true });
  assert.equal(normalizeFooter({ text: "x".repeat(200) }).text.length, 80);
  assert.deepEqual(footerLabels({ date: "d", text: "t", number: true }, 2), { date: "d", text: "t", number: "3" });
  assert.deepEqual(footerLabels(undefined, 0), { date: "", text: "", number: "" });
});

test("setFooter merges, keeps the same deck when nothing changes, and clears", () => {
  let deck = createDeck("t");
  assert.equal(setFooter(deck, { text: "" }), deck);
  deck = setFooter(deck, { text: "Hello" });
  deck = setFooter(deck, { number: true });
  assert.deepEqual(deck.footer, { text: "Hello", number: true });
  assert.equal(setFooter(deck, { number: true }), deck);
  deck = setFooter(deck, { text: "", number: false });
  assert.equal("footer" in deck, false);
});

test("a master style change reaches every slide and new slides", () => {
  let deck = addSlide(createDeck("t"));
  deck = setSlideTextStyle(deck, 1, { bodyItalic: "italic" });
  deck = setMasterStyle(deck, { titleColor: "#112233", bodyList: "number" });
  assert.deepEqual(deck.masterStyle, { titleColor: "#112233", bodyList: "number" });
  assert.equal(deck.slides[0].textStyle.titleColor, "#112233");
  assert.equal(deck.slides[1].textStyle.titleColor, "#112233");
  assert.equal(deck.slides[1].textStyle.bodyItalic, "italic");
  const grown = addSlide(deck);
  assert.equal(grown.slides[2].textStyle.bodyList, "number");
  assert.equal(duplicateSlide(grown, 2).slides[3].textStyle.bodyList, "number");
  const cleared = setMasterStyle(deck, { titleColor: null });
  assert.deepEqual(cleared.masterStyle, { bodyList: "number" });
  assert.equal("titleColor" in cleared.slides[0].textStyle, false);
  assert.equal(setMasterStyle(deck, { titleColor: "#112233" }), deck);
  const wiped = setMasterStyle(cleared, null);
  assert.equal("masterStyle" in wiped, false);
});

test("the master style and footer survive saving and loading", () => {
  let deck = setMasterStyle(createDeck("t"), { bodyAlign: "right" });
  deck = setFooter(deck, { date: "Today", number: true });
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck)));
  assert.deepEqual(back.deck.masterStyle, { bodyAlign: "right" });
  assert.deepEqual(back.deck.footer, { date: "Today", number: true });
  assert.deepEqual(deckMasterFields({ masterStyle: { bodyAlign: "bad" }, footer: {} }), {});
  assert.equal(withMasterStyle({ id: "s" }, {}).textStyle, undefined);
});
