import test from "node:test";
import assert from "node:assert/strict";
import { hasLowContrast } from "../lib/present-properties.mjs";
import { THEMES, createDeck, addSlide, addElement, createShapeElement, updateSlide, updateElement, setAllBackgrounds, sanitizeDeck } from "../lib/present-model.mjs";
import { planSlide } from "../lib/present-export-plan.mjs";

const forest = THEMES.find((t) => t.id === "forest-gold");
const mint = THEMES.find((t) => t.id === "clean-mint");

test("hasLowContrast flags backgrounds that hide the theme text", () => {
  assert.equal(hasLowContrast(forest.background, forest), false);
  assert.equal(hasLowContrast("#FFFFFF", forest), true);
  assert.equal(hasLowContrast(mint.background, mint), false);
  assert.equal(hasLowContrast("not a colour", forest), false);
});

test("updateSlide sets, clears and validates the slide background", () => {
  const deck = createDeck();
  const red = updateSlide(deck, 0, { background: "#ff0000" });
  assert.equal(red.slides[0].background, "#FF0000");
  assert.equal(deck.slides[0].background, undefined);
  assert.equal(updateSlide(red, 0, { background: "red" }).slides[0].background, "#FF0000");
  assert.equal("background" in updateSlide(red, 0, { background: null }).slides[0], false);
  assert.equal("background" in updateSlide(red, 0, { background: "" }).slides[0], false);
  assert.equal(updateSlide(red, 0, { title: "x" }).slides[0].background, "#FF0000");
});

test("setAllBackgrounds copies one colour to every slide and clears it again", () => {
  const deck = addSlide(createDeck(), 1);
  const all = setAllBackgrounds(deck, "#00ff00");
  assert.deepEqual(all.slides.map((s) => s.background), ["#00FF00", "#00FF00"]);
  assert.equal(setAllBackgrounds(all, "#00FF00"), all);
  const cleared = setAllBackgrounds(all, null);
  assert.ok(cleared.slides.every((s) => !("background" in s)));
  assert.equal(setAllBackgrounds(cleared, null), cleared);
  assert.equal(setAllBackgrounds(deck, "bad"), deck);
});

test("sanitizeDeck keeps a valid slide background and drops a broken one", () => {
  const deck = updateSlide(createDeck(), 0, { background: "#112233" });
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck)));
  assert.equal(back.deck.slides[0].background, "#112233");
  const bad = JSON.parse(JSON.stringify(deck));
  bad.slides[0].background = "url(x)";
  assert.equal("background" in sanitizeDeck(bad).deck.slides[0], false);
  bad.slides[0].background = 12;
  assert.equal("background" in sanitizeDeck(bad).deck.slides[0], false);
});

test("updateElement sets, limits and clears a shape outline", () => {
  const base = addElement(createDeck(), 0, createShapeElement("rect"));
  const id = base.slides[0].elements[0].id;
  const get = (d) => d.slides[0].elements[0];
  const outlined = updateElement(base, 0, id, { stroke: "#ff0000", strokeWidth: 8 });
  assert.equal(get(outlined).stroke, "#FF0000");
  assert.equal(get(outlined).strokeWidth, 8);
  assert.equal(get(updateElement(outlined, 0, id, { strokeWidth: 500 })).strokeWidth, 40);
  assert.equal(get(updateElement(outlined, 0, id, { strokeWidth: 0 })).strokeWidth, 1);
  assert.equal(updateElement(outlined, 0, id, { stroke: "red" }), outlined);
  assert.equal(updateElement(outlined, 0, id, { stroke: "#FF0000", strokeWidth: 8 }), outlined);
  const cleared = updateElement(outlined, 0, id, { stroke: null, strokeWidth: null });
  assert.equal("stroke" in get(cleared), false);
  assert.equal("strokeWidth" in get(cleared), false);
});

test("sanitizeDeck keeps valid outlines and repairs broken ones", () => {
  let deck = addElement(createDeck(), 0, createShapeElement("ellipse"));
  const id = deck.slides[0].elements[0].id;
  deck = updateElement(deck, 0, id, { stroke: "#00ff00", strokeWidth: 6 });
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck))).deck.slides[0].elements[0];
  assert.equal(back.stroke, "#00FF00");
  assert.equal(back.strokeWidth, 6);
  const bad = JSON.parse(JSON.stringify(deck));
  bad.slides[0].elements[0].stroke = "javascript:1";
  bad.slides[0].elements[0].strokeWidth = 9999;
  const fixed = sanitizeDeck(bad).deck.slides[0].elements[0];
  assert.equal("stroke" in fixed, false);
  assert.equal(fixed.strokeWidth, 40);
});

test("the PowerPoint plan uses the slide background and carries outlines", () => {
  const rect = { ...createShapeElement("rect"), stroke: "#FF0000", strokeWidth: 8 };
  const line = createShapeElement("line");
  const slide = { id: "s", layout: "content", title: "T", body: [], notes: "", background: "#112233", elements: [rect, line, createShapeElement("ellipse")] };
  const plan = planSlide(slide, forest);
  assert.equal(plan.background, "112233");
  const shapes = plan.elements.filter((e) => e.kind === "shape");
  assert.equal(shapes[0].stroke, "FF0000");
  assert.equal(shapes[0].strokeWidth, 4.5);
  assert.equal(shapes[1].strokeWidth, 2.25);
  assert.equal("stroke" in shapes[2], false);
  assert.equal("strokeWidth" in shapes[2], false);
  const plain = planSlide({ id: "s", layout: "content", title: "T", body: [], notes: "", elements: [] }, forest);
  assert.equal(plain.background, "04290F");
});
