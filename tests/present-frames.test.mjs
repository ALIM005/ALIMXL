import test from "node:test";
import assert from "node:assert/strict";
import { cleanFrame, cleanFrames, setSlideFrame, resetSlideFrames, MIN_FRAME } from "../lib/present-frames.mjs";
import { createDeck, duplicateSlide, sanitizeDeck } from "../lib/present-model.mjs";

test("cleanFrame rejects bad input and keeps the frame inside the slide", () => {
  assert.equal(cleanFrame(null), null);
  assert.equal(cleanFrame({ x: 0, y: 0, w: "1", h: 1 }), null);
  assert.equal(cleanFrame({ x: 0, y: 0, w: NaN, h: 1 }), null);
  assert.deepEqual(cleanFrame({ x: 0.9, y: 0.9, w: 0.5, h: 0.5 }), { x: 0.5, y: 0.5, w: 0.5, h: 0.5 });
  assert.deepEqual(cleanFrame({ x: -1, y: -1, w: 0.001, h: 5 }), { x: 0, y: 0, w: MIN_FRAME, h: 1 });
});

test("cleanFrames keeps only title and body", () => {
  const f = { x: 0.1, y: 0.1, w: 0.5, h: 0.2 };
  assert.deepEqual(cleanFrames({ title: f, body: f, extra: f, more: f }), { title: f, body: f });
  assert.deepEqual(cleanFrames([]), {});
});

test("setSlideFrame sets, ignores no-ops and clears", () => {
  const deck = createDeck();
  const f = { x: 0.1, y: 0.1, w: 0.5, h: 0.2 };
  const a = setSlideFrame(deck, 0, "title", f);
  assert.deepEqual(a.slides[0].frames, { title: f });
  assert.equal(setSlideFrame(a, 0, "title", f), a);
  assert.equal(setSlideFrame(a, 0, "nope", f), a);
  assert.equal(setSlideFrame(a, 5, "title", f), a);
  assert.equal(setSlideFrame(deck, 0, "title", null), deck);
  const b = setSlideFrame(a, 0, "title", null);
  assert.equal("frames" in b.slides[0], false);
  assert.equal("frames" in deck.slides[0], false);
});

test("resetSlideFrames removes every custom frame", () => {
  const deck = createDeck();
  const f = { x: 0.1, y: 0.1, w: 0.5, h: 0.2 };
  const a = setSlideFrame(setSlideFrame(deck, 0, "title", f), 0, "body", f);
  assert.equal(resetSlideFrames(deck, 0), deck);
  assert.equal("frames" in resetSlideFrames(a, 0).slides[0], false);
});

test("sanitizeDeck keeps valid frames and drops broken ones", () => {
  const f = { x: 0.1, y: 0.1, w: 0.5, h: 0.2 };
  const deck = setSlideFrame(createDeck(), 0, "title", f);
  const ok = sanitizeDeck(JSON.parse(JSON.stringify(deck)));
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.deck.slides[0].frames, { title: f });
  const broken = JSON.parse(JSON.stringify(deck));
  broken.slides[0].frames = { title: { x: "a" }, body: 5 };
  const bad = sanitizeDeck(broken);
  assert.equal(bad.ok, true);
  assert.equal("frames" in bad.deck.slides[0], false);
});

test("duplicateSlide copies frames without sharing them", () => {
  const f = { x: 0.1, y: 0.1, w: 0.5, h: 0.2 };
  const deck = setSlideFrame(createDeck(), 0, "body", f);
  const dup = duplicateSlide(deck, 0);
  assert.deepEqual(dup.slides[1].frames, { body: f });
  assert.notEqual(dup.slides[1].frames, dup.slides[0].frames);
  assert.notEqual(dup.slides[1].frames.body, dup.slides[0].frames.body);
});
