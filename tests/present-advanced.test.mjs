import test from "node:test";
import assert from "node:assert/strict";
import { EXTRA_KEYS, validExtra, isExtraClear, extraCss, clearRolePatch, justifyFor, pxToCqw } from "../lib/present-text-extra.mjs";
import { cleanTextStyle, mergeTextStyle, resolveTextStyle, setSlideTextStyle, sizeScale, sizePercent, pctSizeId } from "../lib/present-style.mjs";
import { BACKGROUND_KINDS, backgroundKind, slideBackgroundStyle, gradientCss } from "../lib/present-slide-bg.mjs";
import { elementTransform, elementFx } from "../lib/present-fx.mjs";
import { createDeck, createShapeElement, addElement, updateElement, updateSlide, sanitizeDeck, duplicateSlide, getTheme } from "../lib/present-model.mjs";

test("extra text keys exist for both frames and reject bad values", () => {
  assert.equal(EXTRA_KEYS.length, 22);
  assert.equal(validExtra("bodyStrike", "strike"), "strike");
  assert.equal(validExtra("bodyStrike", "yes"), null);
  assert.equal(validExtra("titleSpacing", "wide"), "wide");
  assert.equal(validExtra("titleLine", "1.5"), "1.5");
  assert.equal(validExtra("titleLine", "3"), null);
  assert.equal(validExtra("bodyFill", "#abcdef"), "#ABCDEF");
  assert.equal(validExtra("bodyList", "number"), "number");
  assert.equal(validExtra("nope", "strike"), null);
  assert.ok(isExtraClear("bodyDir", "ltr"));
  assert.ok(isExtraClear("bodyDir", null));
  assert.ok(!isExtraClear("bodyDir", "rtl"));
});

test("text style keeps the new keys, clears them, and resolves them", () => {
  let deck = createDeck("t");
  deck = setSlideTextStyle(deck, 0, { bodyStrike: "strike", bodyList: "number", titleSpacing: "loose", bodyIndent: "32", titleVAlign: "middle", bodyDir: "rtl", titleFill: "#112233" });
  const slide = deck.slides[0];
  assert.equal(slide.textStyle.bodyList, "number");
  const rs = resolveTextStyle(slide, getTheme(deck.themeId));
  assert.equal(rs.ext.body.strike, true);
  assert.equal(rs.ext.body.list, "number");
  assert.equal(rs.ext.body.indent, 32);
  assert.equal(rs.ext.body.dir, "rtl");
  assert.equal(rs.ext.title.spacing, 0.12);
  assert.equal(rs.ext.title.valign, "middle");
  assert.equal(rs.ext.title.fill, "#112233");
  assert.equal(rs.ext.body.gap, null);
  const cleared = mergeTextStyle(slide.textStyle, { bodyStrike: "normal", bodyDir: "ltr", bodyList: null });
  assert.equal("bodyStrike" in cleared, false);
  assert.equal("bodyDir" in cleared, false);
  assert.equal("bodyList" in cleared, false);
  assert.deepEqual(cleanTextStyle({ bodyStrike: "bad" }), {});
});

test("clearRolePatch wipes every key for one frame only", () => {
  let deck = setSlideTextStyle(createDeck("t"), 0, { bodyStrike: "strike", titleStrike: "strike", bodyColorish: "x", textColor: "#112233", titleFont: "arial" });
  deck = setSlideTextStyle(deck, 0, clearRolePatch("body"));
  assert.deepEqual(deck.slides[0].textStyle, { titleStrike: "strike", titleFont: "arial" });
});

test("sizes accept exact percentages as well as the old names", () => {
  assert.equal(sizeScale("lg"), 1.2);
  assert.equal(sizeScale("p150"), 1.5);
  assert.equal(sizeScale(undefined), 1);
  assert.equal(sizePercent("xl"), 140);
  assert.equal(sizePercent("p75"), 75);
  assert.equal(sizePercent(undefined), 100);
  assert.equal(pctSizeId(100), null);
  assert.equal(pctSizeId(120.4), "p120");
  assert.equal(pctSizeId(10), "p40");
  assert.equal(pctSizeId(999), "p300");
  const deck = setSlideTextStyle(createDeck("t"), 0, { bodySize: "p180" });
  assert.equal(resolveTextStyle(deck.slides[0], getTheme(deck.themeId)).bodyScale, 1.8);
  assert.equal(setSlideTextStyle(deck, 0, { bodySize: "p100" }).slides[0].textStyle, undefined);
});

test("extraCss builds only what was asked for", () => {
  const rs = resolveTextStyle({ textStyle: { bodyStrike: "strike", bodyShadow: "shadow", bodyLine: "2", bodyScript: "super" } }, getTheme("clean-mint"));
  const css = extraCss(rs.ext.body, true);
  assert.equal(css.textDecoration, "underline line-through");
  assert.equal(css.lineHeight, 2);
  assert.equal(css.fontVariantPosition, "super");
  assert.ok(css.textShadow);
  assert.deepEqual(extraCss(resolveTextStyle({}, getTheme("clean-mint")).ext.body), {});
  assert.equal(justifyFor("middle"), "center");
  assert.equal(justifyFor(null), undefined);
  assert.equal(pxToCqw(128), "10.00cqw");
});

test("slide backgrounds: kind, gradient, image and master switches", () => {
  const theme = getTheme("aurora");
  const size = { w: 1280, h: 720 };
  assert.deepEqual(BACKGROUND_KINDS.map((k) => k.id), ["none", "color", "gradient", "image"]);
  assert.equal(backgroundKind({}), "none");
  assert.equal(backgroundKind({ background: "#FFFFFF" }), "color");
  assert.equal(backgroundKind({ background: "#FFFFFF", backgroundGradient: { from: "#000000", to: "#FFFFFF", angle: 90 } }), "gradient");
  assert.equal(backgroundKind({ backgroundImage: "data:image/png;base64,AAAA" }), "image");
  assert.equal(gradientCss({ from: "#000000", to: "#FFFFFF", angle: 45 }), "linear-gradient(45deg, #000000, #FFFFFF)");
  const grad = slideBackgroundStyle(theme, size, { backgroundGradient: { from: "#000000", to: "#FFFFFF", angle: 45 }, layout: "content" });
  assert.equal(grad.backgroundImage, "linear-gradient(45deg, #000000, #FFFFFF)");
  const img = slideBackgroundStyle(theme, size, { backgroundImage: "data:image/png;base64,AAAA", layout: "content" });
  assert.equal(img.backgroundSize, "cover");
  const plain = slideBackgroundStyle(theme, size, { masterBackground: false, masterObjects: false, layout: "content" });
  assert.equal(plain.backgroundColor, "#FFFFFF");
  assert.equal(plain.backgroundImage, undefined);
  const full = slideBackgroundStyle(theme, size, { layout: "content" });
  assert.ok(full.backgroundImage);
});

test("slides keep a gradient, an image and the master switches through updates and sanitizing", () => {
  let deck = createDeck("t");
  deck = updateSlide(deck, 0, { backgroundGradient: { from: "#112233", to: "#445566", angle: 400 }, masterBackground: false, masterObjects: false });
  assert.deepEqual(deck.slides[0].backgroundGradient, { from: "#112233", to: "#445566", angle: 40 });
  assert.equal(deck.slides[0].masterBackground, false);
  deck = updateSlide(deck, 0, { backgroundGradient: { from: "x", to: "#445566", angle: 1 } });
  assert.equal("backgroundGradient" in deck.slides[0], false);
  deck = updateSlide(deck, 0, { backgroundImage: "javascript:alert(1)" });
  assert.equal("backgroundImage" in deck.slides[0], false);
  deck = updateSlide(deck, 0, { backgroundImage: "data:image/png;base64,AAAA", masterBackground: true });
  assert.equal(deck.slides[0].backgroundImage, "data:image/png;base64,AAAA");
  assert.equal("masterBackground" in deck.slides[0], false);
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck)));
  assert.equal(back.deck.slides[0].backgroundImage, "data:image/png;base64,AAAA");
  assert.equal(back.deck.slides[0].masterObjects, false);
  assert.equal(duplicateSlide(deck, 0).slides[1].masterObjects, false);
});

test("elements keep opacity, shadow, rotation and flips", () => {
  let deck = addElement(createDeck("t"), 0, createShapeElement("rect"));
  const id = deck.slides[0].elements[0].id;
  deck = updateElement(deck, 0, id, { opacity: 0.4, shadow: true, rotation: 30, flipH: true, flipV: true });
  const el = deck.slides[0].elements[0];
  assert.equal(el.opacity, 0.4);
  assert.equal(el.shadow, true);
  assert.equal(el.rotation, 30);
  assert.equal(elementTransform(el), "rotate(30deg) scaleX(-1) scaleY(-1)");
  assert.deepEqual(elementFx(el), { opacity: 0.4, filter: "drop-shadow(0.4cqw 0.5cqw 0.6cqw rgba(0,0,0,0.45))" });
  assert.equal(updateElement(deck, 0, id, { opacity: 0.4 }), deck);
  const reset = updateElement(deck, 0, id, { opacity: 1, shadow: false, rotation: 0, flipH: false, flipV: null });
  const plain = reset.slides[0].elements[0];
  for (const key of ["opacity", "shadow", "rotation", "flipH", "flipV"]) assert.equal(key in plain, false, key);
  assert.equal(elementTransform(plain), undefined);
  assert.deepEqual(elementFx(plain), {});
  const back = sanitizeDeck(JSON.parse(JSON.stringify(deck)));
  assert.equal(back.deck.slides[0].elements[0].rotation, 30);
  assert.equal(updateElement(deck, 0, id, { opacity: 0 }).slides[0].elements[0].opacity, 0.05);
});
