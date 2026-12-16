import test from "node:test";
import assert from "node:assert/strict";
import { createDeck, createShapeElement, addElement, updateElement, sanitizeDeck, duplicateSlide, THEMES } from "../lib/present-model.mjs";
import { shapeTextColor } from "../lib/present-fx.mjs";
import { planSlide } from "../lib/present-export-plan.mjs";

function deckWith(kind) {
  const deck = addElement(createDeck("t"), 0, createShapeElement(kind));
  return { deck, id: deck.slides[0].elements[0].id };
}

test("a shape keeps the text typed inside it", () => {
  let { deck, id } = deckWith("rect");
  deck = updateElement(deck, 0, id, { text: "Hello\nworld", textColor: "#abcdef", textSize: 150, textBold: true, textItalic: true, textAlign: "left" });
  const el = deck.slides[0].elements[0];
  assert.equal(el.text, "Hello\nworld");
  assert.equal(el.textColor, "#ABCDEF");
  assert.equal(el.textSize, 150);
  assert.equal(el.textBold, true);
  assert.equal(el.textAlign, "left");
  assert.equal(updateElement(deck, 0, id, { text: "Hello\nworld" }), deck);
  assert.equal(duplicateSlide(deck, 0).slides[1].elements[0].text, "Hello\nworld");
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck)));
  assert.equal(back.deck.slides[0].elements[0].text, "Hello\nworld");
  assert.equal(back.deck.slides[0].elements[0].textItalic, true);
});

test("text settings are limited, cleaned and removable", () => {
  let { deck, id } = deckWith("ellipse");
  deck = updateElement(deck, 0, id, { text: "x".repeat(900), textSize: 9000, textColor: "red", textAlign: "middle" });
  const el = deck.slides[0].elements[0];
  assert.equal(el.text.length, 500);
  assert.equal(el.textSize, 400);
  assert.equal("textColor" in el, false);
  assert.equal("textAlign" in el, false);
  deck = updateElement(deck, 0, id, { text: "   ", textSize: 100, textBold: false });
  const cleared = deck.slides[0].elements[0];
  for (const key of ["text", "textSize", "textBold"]) assert.equal(key in cleared, false, key);
});

test("lines and pictures never get text", () => {
  let { deck, id } = deckWith("line");
  deck = updateElement(deck, 0, id, { text: "no" });
  assert.equal("text" in deck.slides[0].elements[0], false);
  const raw = JSON.parse(JSON.stringify(deck));
  raw.slides[0].elements[0].text = "sneaky";
  assert.equal("text" in sanitizeDeck(raw).deck.slides[0].elements[0], false);
});

test("the text colour contrasts with the shape fill", () => {
  assert.equal(shapeTextColor({ fill: "#1A73E8" }), "#FFFFFF");
  assert.equal(shapeTextColor({ fill: "#FFFFFF" }), "#000000");
  assert.equal(shapeTextColor({ fill: "#FFFFFF", textColor: "#FF0000" }), "#FF0000");
});

test("shape text is exported as a text box over the shape", () => {
  let { deck, id } = deckWith("rect");
  deck = updateElement(deck, 0, id, { text: "Label", textSize: 200, textBold: true, textAlign: "right" });
  const plan = planSlide(deck.slides[0], THEMES[0]);
  const shape = plan.elements.findIndex((e) => e.kind === "shape");
  const text = plan.elements.find((e) => e.kind === "text" && e.lines[0] === "Label");
  assert.ok(shape >= 0 && text);
  assert.equal(text.fontSize, 34);
  assert.equal(text.bold, true);
  assert.equal(text.align, "right");
  assert.equal(text.valign, "middle");
  assert.equal(text.color, "FFFFFF");
  assert.equal(text.x, plan.elements[shape].x);
});
