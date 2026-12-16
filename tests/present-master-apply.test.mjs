import test from "node:test";
import assert from "node:assert/strict";
import { applyMasterDesign } from "../lib/present-master-apply.mjs";
import { createDeck, addSlide, updateSlide, setTheme, MASTERS } from "../lib/present-model.mjs";
import { setMasterStyle } from "../lib/present-master-view.mjs";
import { setSlideTextStyle } from "../lib/present-style.mjs";

const withArt = MASTERS.find((m) => m.art);
const plain = MASTERS.find((m) => !m.art && m.id !== withArt.id);

test("a new master replaces slide backgrounds and master switches", () => {
  let deck = addSlide(createDeck("t"));
  deck = updateSlide(deck, 0, { background: "#FFFFFF", backgroundGradient: { from: "#000000", to: "#FFFFFF", angle: 10 }, masterBackground: false, masterObjects: false });
  deck = updateSlide(deck, 1, { backgroundImage: "data:image/png;base64,AAAA" });
  const out = applyMasterDesign(deck, plain.id);
  assert.equal(out.themeId, plain.id);
  for (const slide of out.slides) for (const key of ["background", "backgroundGradient", "backgroundImage", "masterBackground", "masterObjects"]) assert.equal(key in slide, false, key);
});

test("styles that came from the old master view are dropped but direct formatting stays", () => {
  let deck = addSlide(createDeck("t"));
  deck = setMasterStyle(deck, { titleColor: "#112233", bodyAlign: "right" });
  deck = setSlideTextStyle(deck, 1, { bodyItalic: "italic", titleColor: "#445566" });
  const out = applyMasterDesign(deck, plain.id);
  assert.equal("masterStyle" in out, false);
  assert.equal(out.slides[0].textStyle, undefined);
  assert.deepEqual(out.slides[1].textStyle, { titleColor: "#445566", bodyItalic: "italic" });
});

test("one blank slide becomes a Title Slide so the master artwork shows", () => {
  const deck = createDeck("t");
  const out = applyMasterDesign({ ...deck, slides: [{ ...deck.slides[0], layout: "content" }] }, withArt.id);
  assert.equal(out.slides[0].layout, "title");
  const typed = updateSlide({ ...deck, slides: [{ ...deck.slides[0], layout: "content" }] }, 0, { title: "Hello" });
  assert.equal(applyMasterDesign(typed, withArt.id).slides[0].layout, "content");
  const many = addSlide({ ...deck, slides: [{ ...deck.slides[0], layout: "content" }] });
  assert.equal(applyMasterDesign(many, withArt.id).slides[0].layout, "content");
  const noArt = applyMasterDesign({ ...deck, slides: [{ ...deck.slides[0], layout: "content" }] }, plain.id);
  assert.equal(noArt.slides[0].layout, "content");
});

test("nothing changes when the same master is applied to a clean deck", () => {
  const deck = createDeck("t");
  assert.equal(applyMasterDesign(deck, deck.themeId), deck);
  assert.equal(applyMasterDesign(deck, "no-such-master"), deck);
  assert.equal(setTheme(deck, "no-such-master"), deck);
});
