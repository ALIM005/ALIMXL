import test from "node:test";
import assert from "node:assert/strict";
import { createDeck, addSlide, setTransition, setAllTransitions, sanitizeDeck, duplicateSlide } from "../lib/present-model.mjs";
import { transitionXml, injectTransition } from "../lib/present-transition-xml.mjs";

const twoSlides = () => addSlide(createDeck(), 1, "content");
const clr = "<p:cSld/><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>";
const sld = (inner) => "<p:sld>" + inner + "</p:sld>";

test("setTransition stores a clean transition and fills the default speed", () => {
  const deck = setTransition(twoSlides(), 0, { type: "fade" });
  assert.deepEqual(deck.slides[0].transition, { type: "fade", speed: "medium" });
  const fast = setTransition(deck, 0, { speed: "fast" });
  assert.equal(fast.slides[0].transition.speed, "fast");
});

test("setTransition returns the same deck when nothing changes or input is invalid", () => {
  const deck = twoSlides();
  assert.equal(setTransition(deck, 0, { type: "spin" }), deck);
  assert.equal(setTransition(deck, 9, { type: "fade" }), deck);
  const withFade = setTransition(deck, 0, { type: "fade" });
  assert.equal(setTransition(withFade, 0, { type: "fade" }), withFade);
});

test("choosing none removes the transition field", () => {
  const withFade = setTransition(twoSlides(), 0, { type: "fade" });
  const cleared = setTransition(withFade, 0, { type: "none" });
  assert.equal("transition" in cleared.slides[0], false);
});

test("setAllTransitions applies one transition to every slide", () => {
  const deck = setAllTransitions(twoSlides(), { type: "wipe", speed: "slow" });
  for (const slide of deck.slides) assert.deepEqual(slide.transition, { type: "wipe", speed: "slow" });
});

test("sanitizeDeck keeps a valid transition and drops an unknown one", () => {
  const deck = setTransition(twoSlides(), 0, { type: "push", speed: "fast" });
  const raw = JSON.parse(JSON.stringify(deck));
  const kept = sanitizeDeck(raw);
  assert.equal(kept.ok, true);
  assert.deepEqual(kept.deck.slides[0].transition, { type: "push", speed: "fast" });
  raw.slides[0].transition = { type: "explode", speed: "fast" };
  const dropped = sanitizeDeck(raw);
  assert.equal("transition" in dropped.deck.slides[0], false);
});

test("duplicateSlide copies the transition", () => {
  const deck = setTransition(twoSlides(), 0, { type: "fade", speed: "slow" });
  assert.deepEqual(duplicateSlide(deck, 0).slides[1].transition, { type: "fade", speed: "slow" });
});

test("transitionXml writes one element per effect and nothing for none or unknown", () => {
  assert.equal(transitionXml({ type: "fade", speed: "medium" }), '<p:transition spd="med"><p:fade/></p:transition>');
  assert.equal(transitionXml({ type: "push", speed: "slow" }), '<p:transition spd="slow"><p:push dir="l"/></p:transition>');
  assert.equal(transitionXml({ type: "wipe", speed: "fast" }), '<p:transition spd="fast"><p:wipe dir="l"/></p:transition>');
  assert.equal(transitionXml({ type: "none", speed: "fast" }), "");
  assert.equal(transitionXml({ type: "constructor", speed: "fast" }), "");
  assert.equal(transitionXml(undefined), "");
});

test("injectTransition puts the element right after clrMapOvr", () => {
  const out = injectTransition(sld(clr), { type: "fade", speed: "fast" });
  assert.equal(out, sld(clr + '<p:transition spd="fast"><p:fade/></p:transition>'));
});

test("injectTransition keeps the element before p:timing", () => {
  const out = injectTransition(sld(clr + "<p:timing/>"), { type: "fade", speed: "medium" });
  assert.equal(out, sld(clr + '<p:transition spd="med"><p:fade/></p:transition><p:timing/>'));
});

test("injectTransition is idempotent and ignores none", () => {
  const once = injectTransition(sld(clr), { type: "wipe", speed: "slow" });
  assert.equal(injectTransition(once, { type: "wipe", speed: "slow" }), once);
  assert.equal(injectTransition(sld(clr), { type: "none", speed: "slow" }), sld(clr));
});

test("injectTransition falls back to before the closing p:sld tag", () => {
  const out = injectTransition("<p:sld><p:cSld/></p:sld>", { type: "fade", speed: "medium" });
  assert.equal(out, '<p:sld><p:cSld/><p:transition spd="med"><p:fade/></p:transition></p:sld>');
});

test("injectTransition leaves text without p:sld unchanged", () => {
  assert.equal(injectTransition("<x/>", { type: "fade", speed: "medium" }), "<x/>");
});
