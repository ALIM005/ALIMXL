import test from "node:test";
import assert from "node:assert/strict";
import { cleanTextStyle, mergeTextStyle, resolveTextStyle, setSlideTextStyle, setAllTextStyles } from "../lib/present-style.mjs";
import { THEMES, createDeck, addSlide, sanitizeDeck } from "../lib/present-model.mjs";
import { planSlide } from "../lib/present-export-plan.mjs";

const forest = THEMES.find((t) => t.id === "forest-gold");

test("cleanTextStyle keeps valid non default values and normalises colours", () => {
  const clean = cleanTextStyle({ titleFont: "georgia", bodyFont: "default", titleSize: "lg", bodySize: "md", titleColor: "#abc", textColor: "red", extra: 1 });
  assert.deepEqual(clean, { titleFont: "georgia", titleSize: "lg", titleColor: "#AABBCC" });
  assert.deepEqual(cleanTextStyle(null), {});
  assert.deepEqual(cleanTextStyle([]), {});
  assert.deepEqual(cleanTextStyle("x"), {});
});

test("mergeTextStyle sets, clears and ignores invalid values", () => {
  const a = mergeTextStyle({}, { titleFont: "arial", titleColor: "#ff0000" });
  assert.deepEqual(a, { titleFont: "arial", titleColor: "#FF0000" });
  assert.deepEqual(mergeTextStyle(a, { titleFont: null }), { titleColor: "#FF0000" });
  assert.deepEqual(mergeTextStyle(a, { titleFont: "nope" }), a);
  assert.deepEqual(mergeTextStyle(a, { titleColor: "" }), { titleFont: "arial" });
  assert.deepEqual(mergeTextStyle(a, { titleFont: "default" }), { titleColor: "#FF0000" });
  assert.deepEqual(mergeTextStyle(a, { bodySize: "md" }), a);
  assert.deepEqual(mergeTextStyle(a, null), {});
});

test("setSlideTextStyle and setAllTextStyles change only what they should", () => {
  const deck = addSlide(createDeck(), 1);
  const one = setSlideTextStyle(deck, 0, { bodySize: "xl" });
  assert.equal(one.slides[0].textStyle.bodySize, "xl");
  assert.equal(deck.slides[0].textStyle, undefined);
  assert.equal(one.slides[1].textStyle, undefined);
  assert.equal(setSlideTextStyle(one, 0, { bodySize: "xl" }), one);
  assert.equal(setSlideTextStyle(one, 9, { bodySize: "lg" }), one);
  assert.equal("textStyle" in setSlideTextStyle(one, 0, null).slides[0], false);
  const all = setAllTextStyles(one, one.slides[0].textStyle);
  assert.deepEqual(all.slides.map((s) => s.textStyle.bodySize), ["xl", "xl"]);
  assert.equal(setAllTextStyles(all, one.slides[0].textStyle), all);
  const cleared = setAllTextStyles(all, null);
  assert.ok(cleared.slides.every((s) => !("textStyle" in s)));
  assert.equal(setAllTextStyles(cleared, null), cleared);
});

test("sanitizeDeck keeps a valid text style and drops a broken one", () => {
  const deck = setSlideTextStyle(createDeck(), 0, { titleFont: "cambria", textColor: "#112233" });
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck))).deck;
  assert.deepEqual(back.slides[0].textStyle, { titleFont: "cambria", textColor: "#112233" });
  const raw = JSON.parse(JSON.stringify(createDeck()));
  raw.slides[0].textStyle = { titleFont: "comic", titleColor: "x", bodySize: "md" };
  assert.equal("textStyle" in sanitizeDeck(raw).deck.slides[0], false);
});

test("resolveTextStyle falls back to the theme and applies overrides", () => {
  const plain = resolveTextStyle({}, forest);
  assert.deepEqual([plain.titleFont, plain.bodyFont, plain.titlePptx, plain.bodyPptx, plain.titleScale, plain.bodyScale], [null, null, null, null, 1, 1]);
  assert.equal(plain.titleColor, forest.title);
  assert.equal(plain.textColor, forest.text);
  const styled = resolveTextStyle({ textStyle: { titleFont: "georgia", titleSize: "lg", textColor: "#00ff00" } }, forest);
  assert.ok(styled.titleFont.includes("Georgia"));
  assert.equal(styled.titlePptx, "Georgia");
  assert.equal(styled.titleScale, 1.2);
  assert.equal(styled.textColor, "#00FF00");
  assert.equal(styled.titleColor, forest.title);
});

test("the PowerPoint plan applies the text style and stays unchanged without one", () => {
  const slide = { id: "s", layout: "content", title: "Hello", body: ["a"], notes: "", elements: [] };
  const base = planSlide(slide, forest);
  const baseTexts = base.elements.filter((e) => e.kind === "text");
  assert.ok(baseTexts.length >= 2);
  assert.ok(baseTexts.every((e) => !("role" in e) && !("fontFace" in e)));
  const styled = planSlide({ ...slide, textStyle: { titleFont: "georgia", titleSize: "xl", bodyFont: "courier", bodySize: "sm", titleColor: "#ff0000", textColor: "#00ff00" } }, forest);
  const baseTitle = baseTexts.find((e) => e.bold);
  const baseBody = baseTexts.find((e) => !e.bold);
  const title = styled.elements.find((e) => e.kind === "text" && e.bold);
  const body = styled.elements.find((e) => e.kind === "text" && !e.bold);
  assert.deepEqual([title.fontFace, title.color, title.fontSize], ["Georgia", "FF0000", Math.round(baseTitle.fontSize * 1.4)]);
  assert.deepEqual([body.fontFace, body.color, body.fontSize], ["Courier New", "00FF00", Math.round(baseBody.fontSize * 0.85)]);
  assert.ok(styled.elements.filter((e) => e.kind === "text").every((e) => !("role" in e)));
});

test("align and bold are stored only when they differ from the defaults", () => {
  assert.deepEqual(cleanTextStyle({ titleAlign: "right", bodyAlign: "diagonal", titleBold: "bold", bodyBold: "bold" }), { titleAlign: "right", bodyBold: "bold" });
  assert.deepEqual(cleanTextStyle({ titleBold: "normal", bodyBold: "normal" }), { titleBold: "normal" });
  const a = mergeTextStyle({}, { titleAlign: "left", bodyBold: "bold" });
  assert.deepEqual(a, { titleAlign: "left", bodyBold: "bold" });
  assert.deepEqual(mergeTextStyle(a, { bodyBold: "normal" }), { titleAlign: "left" });
  assert.deepEqual(mergeTextStyle(a, { titleAlign: null }), { bodyBold: "bold" });
  assert.deepEqual(mergeTextStyle(a, { titleAlign: "diagonal" }), a);
  assert.deepEqual(mergeTextStyle({ titleBold: "normal" }, { titleBold: "bold" }), {});
});

test("resolveTextStyle reports alignment and bold overrides", () => {
  const plain = resolveTextStyle({}, forest);
  assert.deepEqual([plain.titleAlign, plain.bodyAlign, plain.titleBold, plain.bodyBold], [null, null, null, null]);
  const s = resolveTextStyle({ textStyle: { titleAlign: "right", bodyAlign: "center", titleBold: "normal", bodyBold: "bold" } }, forest);
  assert.deepEqual([s.titleAlign, s.bodyAlign, s.titleBold, s.bodyBold], ["right", "center", false, true]);
});

test("the PowerPoint plan applies alignment and bold overrides", () => {
  const slide = { id: "s", layout: "content", title: "Hello", body: ["a"], notes: "", elements: [] };
  const find = (plan, text) => plan.elements.find((e) => e.kind === "text" && e.lines && e.lines[0] === text);
  const base = planSlide(slide, forest);
  assert.equal(find(base, "Hello").bold, true);
  assert.equal(find(base, "a").bold, false);
  const styled = planSlide({ ...slide, textStyle: { titleAlign: "right", bodyAlign: "center", titleBold: "normal", bodyBold: "bold" } }, forest);
  assert.deepEqual([find(styled, "Hello").align, find(styled, "Hello").bold], ["right", false]);
  assert.deepEqual([find(styled, "a").align, find(styled, "a").bold], ["center", true]);
});
