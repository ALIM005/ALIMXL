import test from "node:test";
import assert from "node:assert/strict";
import { createDeck, addSlide, setTransition, setAllTransitions, normalizeTransition, sanitizeDeck, TRANSITION_TYPES } from "../lib/present-model.mjs";
import { transitionXml } from "../lib/present-transition-xml.mjs";

const twoSlides = () => addSlide(createDeck(), 1, "content");

test("all 36 types are accepted and unknown ones fall back to none", () => {
  assert.equal(TRANSITION_TYPES.length, 36);
  assert.equal(normalizeTransition({ type: "honeycomb" }).type, "honeycomb");
  assert.equal(normalizeTransition({ type: "explode" }).type, "none");
});

test("variant, duration, sound and advance are kept only when valid", () => {
  const t = normalizeTransition({ type: "wipe", speed: "fast", variant: "top", duration: 2.26, sound: "chime", loop: true, advance: "auto", after: 3 });
  assert.deepEqual(t, { type: "wipe", speed: "fast", variant: "top", duration: 2.3, sound: "chime", loop: true, advance: "auto", after: 3 });
  const clean = normalizeTransition({ type: "wipe", variant: "diagonal", duration: "x", sound: "nope", loop: true, advance: "auto", after: "x" });
  assert.deepEqual(clean, { type: "wipe", speed: "medium" });
  assert.equal(normalizeTransition({ type: "fade", duration: 99 }).duration, 20);
  assert.equal(normalizeTransition({ type: "fade", duration: 0 }).duration, 0.1);
  assert.equal(normalizeTransition({ type: "fade", advance: "auto", after: 0 }).after, 0.5);
  assert.equal("loop" in normalizeTransition({ type: "fade", loop: true }), false);
});

test("changing the effect drops a variant that no longer applies", () => {
  let deck = setTransition(twoSlides(), 0, { type: "wheel", variant: "counter" });
  assert.equal(deck.slides[0].transition.variant, "counter");
  deck = setTransition(deck, 0, { type: "dissolve" });
  assert.equal("variant" in deck.slides[0].transition, false);
});

test("a slide with no effect keeps its sound or auto-advance and loses nothing else", () => {
  let deck = setTransition(twoSlides(), 0, { type: "fade", sound: "ding" });
  deck = setTransition(deck, 0, { type: "none" });
  assert.equal(deck.slides[0].transition.sound, "ding");
  deck = setTransition(deck, 0, { sound: undefined });
  assert.equal("transition" in deck.slides[0], false);
  deck = setTransition(deck, 0, { advance: "auto", after: 4 });
  assert.deepEqual(deck.slides[0].transition, { type: "none", speed: "medium", advance: "auto", after: 4 });
  const same = setTransition(deck, 0, { advance: "auto", after: 4 });
  assert.equal(same, deck);
});

test("setAllTransitions copies the new fields to every slide and sanitizeDeck keeps them", () => {
  const all = setAllTransitions(twoSlides(), { type: "cube", speed: "slow", variant: "left", duration: 1.5, sound: "whoosh" });
  for (const s of all.slides) assert.deepEqual(s.transition, { type: "cube", speed: "slow", variant: "left", duration: 1.5, sound: "whoosh" });
  const back = sanitizeDeck(JSON.parse(JSON.stringify(all)));
  assert.deepEqual(back.deck.slides[1].transition, all.slides[1].transition);
});

test("PowerPoint XML maps variants, advance timing and fallbacks", () => {
  assert.equal(transitionXml({ type: "fade", speed: "medium", variant: "black" }), '<p:transition spd="med"><p:fade thruBlk="1"/></p:transition>');
  assert.equal(transitionXml({ type: "wipe", speed: "fast", variant: "top" }), '<p:transition spd="fast"><p:wipe dir="u"/></p:transition>');
  assert.equal(transitionXml({ type: "push", speed: "medium", variant: "bottom" }), '<p:transition spd="med"><p:push dir="u"/></p:transition>');
  assert.equal(transitionXml({ type: "venetian", speed: "slow", variant: "vertical" }), '<p:transition spd="slow"><p:blinds dir="vert"/></p:transition>');
  assert.equal(transitionXml({ type: "shape", speed: "medium", variant: "diamond" }), '<p:transition spd="med"><p:diamond/></p:transition>');
  assert.equal(transitionXml({ type: "cube", speed: "medium" }), '<p:transition spd="med"><p:fade/></p:transition>');
  assert.equal(transitionXml({ type: "fade", speed: "slow", duration: 0.4 }), '<p:transition spd="fast"><p:fade/></p:transition>');
  assert.equal(transitionXml({ type: "fade", speed: "medium", advance: "auto", after: 3 }), '<p:transition spd="med" advClick="0" advTm="3000"><p:fade/></p:transition>');
  assert.equal(transitionXml({ type: "none", speed: "medium", advance: "auto", after: 2.5 }), '<p:transition spd="med" advClick="0" advTm="2500"/>');
  assert.equal(transitionXml({ type: "none", speed: "medium" }), "");
  assert.equal(transitionXml({ type: "constructor", speed: "fast" }), "");
});
