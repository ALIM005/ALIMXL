import test from "node:test";
import assert from "node:assert/strict";
import { reorderElement, alignElement, cloneElement, pasteElement } from "../lib/present-arrange.mjs";
import { createDeck, createShapeElement, addElement, getSlideSize } from "../lib/present-model.mjs";

function deckWith(n) {
  let deck = createDeck("t");
  for (let i = 0; i < n; i += 1) deck = addElement(deck, 0, { ...createShapeElement("rect"), x: 100 + i * 10, y: 100, w: 200, h: 100 });
  return deck;
}
const order = (deck) => deck.slides[0].elements.map((e) => e.id);

test("reorderElement moves an element through the stack", () => {
  const deck = deckWith(3);
  const [a, b, c] = order(deck);
  assert.deepEqual(order(reorderElement(deck, 0, a, "front")), [b, c, a]);
  assert.deepEqual(order(reorderElement(deck, 0, a, "forward")), [b, a, c]);
  assert.deepEqual(order(reorderElement(deck, 0, c, "back")), [c, a, b]);
  assert.deepEqual(order(reorderElement(deck, 0, c, "backward")), [a, c, b]);
  assert.equal(reorderElement(deck, 0, c, "front"), deck);
  assert.equal(reorderElement(deck, 0, a, "back"), deck);
  assert.equal(reorderElement(deck, 0, "nope", "front"), deck);
  assert.equal(reorderElement(deck, 0, a, "sideways"), deck);
});

test("alignElement places an element against the slide edges", () => {
  const deck = deckWith(1);
  const id = order(deck)[0];
  const size = getSlideSize(deck);
  const at = (how) => alignElement(deck, 0, id, how).slides[0].elements[0];
  assert.equal(at("left").x, 0);
  assert.equal(at("right").x, 1280 - 200);
  assert.equal(at("center").x, 540);
  assert.equal(at("top").y, 0);
  assert.equal(at("bottom").y, size.h - 100);
  assert.equal(at("middle").y, (size.h - 100) / 2);
  assert.equal(alignElement(deck, 0, id, "nope"), deck);
});

test("paste adds an offset copy with a new id and keeps the look", () => {
  const deck = deckWith(1);
  const original = deck.slides[0].elements[0];
  const copy = cloneElement({ ...original, name: "Mine" });
  assert.notEqual(copy.id, original.id);
  assert.equal(copy.x, original.x + 24);
  assert.equal(copy.name, undefined);
  const next = pasteElement(deck, 0, original);
  assert.equal(next.slides[0].elements.length, 2);
  assert.equal(next.slides[0].elements[1].fill, original.fill);
  assert.equal(pasteElement(deck, 0, null), deck);
});
