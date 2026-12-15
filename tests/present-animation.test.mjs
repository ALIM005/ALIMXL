import test from "node:test";
import assert from "node:assert/strict";
import {
  createDeck,
  createShapeElement,
  addElement,
  deleteElement,
  duplicateSlide,
  sanitizeDeck,
  addAnimation,
  updateAnimation,
  removeAnimation,
  moveAnimation,
  playableAnimations,
} from "../lib/present-model.mjs";

const withShape = () => addElement(createDeck(), 0, createShapeElement("fc_decision"));

test("addAnimation stores title, text and element animations in click order", () => {
  let deck = withShape();
  const shapeId = deck.slides[0].elements[0].id;
  deck = addAnimation(deck, 0, { target: "title", effect: "fly-in" });
  deck = addAnimation(deck, 0, { target: shapeId });
  const list = deck.slides[0].animations;
  assert.deepEqual(list.map((a) => a.target), ["title", shapeId]);
  assert.equal(list[0].effect, "fly-in");
  assert.deepEqual([list[1].effect, list[1].speed], ["fade", "medium"]);
  assert.equal(new Set(list.map((a) => a.id)).size, 2);
});

test("addAnimation rejects unknown targets and bad slides", () => {
  const deck = createDeck();
  assert.equal(addAnimation(deck, 0, { target: "nope" }), deck);
  assert.equal(addAnimation(deck, 5, { target: "title" }), deck);
  assert.equal(addAnimation(deck, 0, null), deck);
});

test("updateAnimation, moveAnimation and removeAnimation behave and keep unchanged decks identical", () => {
  let deck = addAnimation(addAnimation(createDeck(), 0, { target: "title" }), 0, { target: "body" });
  const [a, b] = deck.slides[0].animations;
  const same = updateAnimation(deck, 0, a.id, { effect: a.effect });
  assert.equal(same, deck);
  deck = updateAnimation(deck, 0, a.id, { effect: "zoom", speed: "fast" });
  assert.deepEqual([deck.slides[0].animations[0].effect, deck.slides[0].animations[0].speed], ["zoom", "fast"]);
  assert.equal(moveAnimation(deck, 0, a.id, -1), deck);
  deck = moveAnimation(deck, 0, a.id, 1);
  assert.deepEqual(deck.slides[0].animations.map((x) => x.id), [b.id, a.id]);
  deck = removeAnimation(removeAnimation(deck, 0, a.id), 0, b.id);
  assert.equal("animations" in deck.slides[0], false);
});

test("deleting an element removes its animations", () => {
  let deck = withShape();
  const id = deck.slides[0].elements[0].id;
  deck = addAnimation(addAnimation(deck, 0, { target: id }), 0, { target: "title" });
  deck = deleteElement(deck, 0, id);
  assert.deepEqual(deck.slides[0].animations.map((x) => x.target), ["title"]);
});

test("duplicating a slide re-points animations to the copied elements", () => {
  let deck = withShape();
  const id = deck.slides[0].elements[0].id;
  deck = addAnimation(deck, 0, { target: id });
  deck = duplicateSlide(deck, 0);
  const copy = deck.slides[1];
  assert.equal(copy.animations[0].target, copy.elements[0].id);
  assert.notEqual(copy.animations[0].target, id);
  assert.notEqual(copy.animations[0].id, deck.slides[0].animations[0].id);
});

test("sanitizeDeck keeps valid animations and drops broken ones", () => {
  const deck = withShape();
  const id = deck.slides[0].elements[0].id;
  const dirty = {
    ...deck,
    slides: [
      {
        ...deck.slides[0],
        animations: [
          { id: "a1", target: "title", effect: "spin", speed: "warp" },
          { id: "a1", target: "body", effect: "zoom" },
          { id: "a2", target: "ghost", effect: "fade" },
          { id: "a3", target: id, effect: "appear", speed: "slow" },
          "junk",
        ],
      },
    ],
  };
  const out = sanitizeDeck(dirty);
  assert.ok(out.ok);
  assert.deepEqual(out.deck.slides[0].animations, [
    { id: "a1", target: "title", effect: "fade", speed: "medium" },
    { id: "a3", target: id, effect: "appear", speed: "slow" },
  ]);
  const none = sanitizeDeck({ ...deck, slides: [{ ...deck.slides[0], animations: "x" }] });
  assert.equal("animations" in none.deck.slides[0], false);
});

test("playableAnimations skips targets that no longer exist", () => {
  const slide = { elements: [{ id: "e1" }], animations: [{ id: "a", target: "e1" }, { id: "b", target: "e2" }, { id: "c", target: "body" }] };
  assert.deepEqual(playableAnimations(slide).map((a) => a.id), ["a", "c"]);
  assert.deepEqual(playableAnimations(undefined), []);
});
