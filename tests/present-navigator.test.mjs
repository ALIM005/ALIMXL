import test from "node:test";
import assert from "node:assert/strict";
import { slideLabel, elementLabel, filterSlides, filterElements } from "../lib/present-navigator.mjs";
import { createDeck, addElement, createShapeElement, updateSlide, updateElement, sanitizeDeck } from "../lib/present-model.mjs";

test("slideLabel prefers the name, then the title, then the number", () => {
  assert.equal(slideLabel({ name: "Intro", title: "Welcome" }, 0), "Intro");
  assert.equal(slideLabel({ title: "  Welcome  " }, 0), "Welcome");
  assert.equal(slideLabel({ title: "   " }, 2), "Slide 3");
  assert.equal(slideLabel({}, 0), "Slide 1");
});

test("elementLabel prefers the name, then alt text, then the shape or picture kind", () => {
  assert.equal(elementLabel({ type: "shape", kind: "ellipse", name: "Logo" }), "Logo");
  assert.equal(elementLabel({ type: "shape", kind: "ellipse" }), "Circle");
  assert.equal(elementLabel({ type: "shape", kind: "rect" }), "Rectangle");
  assert.equal(elementLabel({ type: "shape", kind: "arrow" }), "Arrow");
  assert.equal(elementLabel({ type: "image", alt: "Team photo" }), "Team photo");
  assert.equal(elementLabel({ type: "image", alt: "" }), "Picture");
  assert.equal(elementLabel({ type: "shape", kind: "constructor" }), "Shape");
});

test("filterSlides searches names, titles, body, extra cells and notes", () => {
  const deck = {
    slides: [
      { id: "a", title: "Welcome", body: ["Hello team"], notes: "", more: [["alpha"]] },
      { id: "b", title: "", name: "Budget", body: [], notes: "mention revenue" },
      { id: "c", title: "Roadmap", body: ["Q1 launch"], notes: "" },
    ],
  };
  assert.deepEqual(filterSlides(deck, "").map((s) => s.index), [0, 1, 2]);
  assert.deepEqual(filterSlides(deck, "   ").map((s) => s.index), [0, 1, 2]);
  assert.deepEqual(filterSlides(deck, "welcome").map((s) => s.index), [0]);
  assert.deepEqual(filterSlides(deck, "BUDGET").map((s) => s.index), [1]);
  assert.deepEqual(filterSlides(deck, "revenue").map((s) => s.index), [1]);
  assert.deepEqual(filterSlides(deck, "launch").map((s) => s.index), [2]);
  assert.deepEqual(filterSlides(deck, "alpha").map((s) => s.index), [0]);
  assert.deepEqual(filterSlides(deck, "zzz"), []);
  assert.equal(filterSlides(deck, "")[1].label, "Budget");
  assert.equal(filterSlides(deck, "")[0].label, "Welcome");
});

test("filterElements lists the slide objects and filters by label", () => {
  const slide = {
    elements: [
      { id: "e1", type: "shape", kind: "rect", name: "Header bar" },
      { id: "e2", type: "shape", kind: "ellipse" },
      { id: "e3", type: "image", alt: "Team photo" },
    ],
  };
  assert.deepEqual(filterElements(slide, "").map((e) => e.id), ["e1", "e2", "e3"]);
  assert.deepEqual(filterElements(slide, "circle").map((e) => e.id), ["e2"]);
  assert.deepEqual(filterElements(slide, "photo").map((e) => e.id), ["e3"]);
  assert.deepEqual(filterElements(slide, "header").map((e) => e.id), ["e1"]);
  assert.deepEqual(filterElements(slide, "nothing"), []);
  assert.deepEqual(filterElements({}, ""), []);
});

test("updateSlide stores a trimmed name and clears it when emptied", () => {
  const deck = createDeck();
  const renamed = updateSlide(deck, 0, { name: "  Intro  " });
  assert.equal(renamed.slides[0].name, "Intro");
  assert.equal(deck.slides[0].name, undefined);
  assert.equal(updateSlide(renamed, 0, { title: "x" }).slides[0].name, "Intro");
  const cleared = updateSlide(renamed, 0, { name: "   " });
  assert.equal("name" in cleared.slides[0], false);
});

test("updateElement renames objects, keeps the name when moving, and ignores no-ops", () => {
  const deck = addElement(createDeck(), 0, createShapeElement("rect"));
  const id = deck.slides[0].elements[0].id;
  const renamed = updateElement(deck, 0, id, { name: " Header " });
  assert.equal(renamed.slides[0].elements[0].name, "Header");
  assert.equal(updateElement(renamed, 0, id, { name: "Header" }), renamed);
  const moved = updateElement(renamed, 0, id, { x: 10 });
  assert.equal(moved.slides[0].elements[0].name, "Header");
  const cleared = updateElement(renamed, 0, id, { name: "" });
  assert.equal("name" in cleared.slides[0].elements[0], false);
});

test("sanitizeDeck keeps valid names and drops invalid ones", () => {
  let deck = updateSlide(createDeck(), 0, { name: "Intro" });
  deck = addElement(deck, 0, createShapeElement("ellipse"));
  const id = deck.slides[0].elements[0].id;
  deck = updateElement(deck, 0, id, { name: "Logo" });
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck)));
  assert.equal(back.ok, true);
  assert.equal(back.deck.slides[0].name, "Intro");
  assert.equal(back.deck.slides[0].elements[0].name, "Logo");
  const bad = JSON.parse(JSON.stringify(deck));
  bad.slides[0].name = 42;
  bad.slides[0].elements[0].name = { x: 1 };
  const cleaned = sanitizeDeck(bad).deck;
  assert.equal("name" in cleaned.slides[0], false);
  assert.equal("name" in cleaned.slides[0].elements[0], false);
});

test("names are limited to 120 characters", () => {
  const long = "x".repeat(500);
  const deck = addElement(updateSlide(createDeck(), 0, { name: long }), 0, createShapeElement("rect"));
  assert.equal(deck.slides[0].name.length, 120);
  const id = deck.slides[0].elements[0].id;
  assert.equal(updateElement(deck, 0, id, { name: long }).slides[0].elements[0].name.length, 120);
});
