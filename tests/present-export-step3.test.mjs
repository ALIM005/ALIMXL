import test from "node:test";
import assert from "node:assert/strict";
import { createDeck, createShapeElement, addElement, updateElement, updateSlide, THEMES } from "../lib/present-model.mjs";
import { setSlideTextStyle } from "../lib/present-style.mjs";
import { setSlideFrame } from "../lib/present-frames.mjs";
import { planSlide } from "../lib/present-export-plan.mjs";
import { footerLabels } from "../lib/present-master-view.mjs";

const theme = THEMES[0];

function slideWith(patch, layout = "content") {
  let deck = createDeck("t");
  deck = updateSlide(deck, 0, { title: "Hello", body: ["One", "Two"], layout, ...patch });
  return deck;
}
const texts = (plan, role) => plan.elements.filter((e) => e.kind === "text" && e.lines.length && (role ? e.lines[0] === role : true));

test("moved title and body frames are exported at their new place", () => {
  let deck = slideWith({});
  deck = setSlideFrame(deck, 0, "title", { x: 0.1, y: 0.2, w: 0.5, h: 0.2 });
  deck = setSlideFrame(deck, 0, "body", { x: 0.2, y: 0.5, w: 0.6, h: 0.3 });
  const plan = planSlide(deck.slides[0], theme);
  const title = texts(plan, "Hello")[0];
  const body = texts(plan, "One")[0];
  assert.deepEqual([title.x, title.y, title.w, title.h], [1, 1.13, 5, 1.13]);
  assert.deepEqual([body.x, body.y, body.w, body.h], [2, 2.81, 6, 1.69]);
  assert.equal(title.valign, "top");
  assert.equal(plan.elements.some((e) => e.kind === "rect"), false);
  const plain = planSlide(slideWith({}).slides[0], theme);
  assert.equal(plain.elements.some((e) => e.kind === "rect"), true);
});

test("text styles reach the export", () => {
  let deck = slideWith({});
  deck = setSlideTextStyle(deck, 0, { bodyStrike: "strike", bodyShadow: "shadow", bodySpacing: "wide", bodyScript: "super", bodyLine: "1.5", bodyGap: "16", bodyDir: "rtl", bodyFill: "#112233", bodyList: "number", bodyIndent: "32", titleVAlign: "middle" });
  const plan = planSlide(deck.slides[0], theme);
  const body = texts(plan, "One")[0];
  assert.equal(body.strike, true);
  assert.equal(body.textShadow, true);
  assert.equal(body.script, "super");
  assert.equal(body.lineSpacingMultiple, 1.5);
  assert.equal(body.paraSpaceAfter, 9);
  assert.equal(body.rtl, true);
  assert.equal(body.fillColor, "112233");
  assert.equal(body.bullet, true);
  assert.equal(body.bulletType, "number");
  assert.equal(body.indent, 18);
  assert.ok(body.charSpacing > 0);
  const title = texts(plan, "Hello")[0];
  assert.equal(title.valign, "middle");
  assert.equal(title.strike, undefined);
  const none = setSlideTextStyle(slideWith({}), 0, { bodyList: "none" });
  assert.equal(texts(planSlide(none.slides[0], theme), "One")[0].bullet, false);
});

test("shape and picture effects reach the export", () => {
  let deck = addElement(slideWith({}), 0, createShapeElement("rect"));
  const id = deck.slides[0].elements[0].id;
  deck = updateElement(deck, 0, id, { opacity: 0.5, rotation: 30, flipH: true, shadow: true, text: "Hi", textSize: 100 });
  const plan = planSlide(deck.slides[0], theme);
  const shape = plan.elements.find((e) => e.kind === "shape");
  assert.equal(shape.opacity, 0.5);
  assert.equal(shape.rotate, 30);
  assert.equal(shape.flipH, true);
  assert.equal(shape.shadow, true);
  const label = plan.elements.find((e) => e.kind === "text" && e.lines[0] === "Hi");
  assert.equal(label.rotate, 30);
  const turned = updateElement(deck, 0, id, { rotation: -90 });
  assert.equal(planSlide(turned.slides[0], theme).elements.find((e) => e.kind === "shape").rotate, 270);
});

test("backgrounds, master switches and footers are planned", () => {
  const grad = slideWith({ backgroundGradient: { from: "#112233", to: "#445566", angle: 90 } });
  const planGrad = planSlide(grad.slides[0], theme);
  assert.deepEqual(planGrad.backgroundGradient, { from: "#112233", to: "#445566", angle: 90 });
  assert.equal("backgroundImage" in planGrad, false);
  const img = slideWith({ backgroundImage: "data:image/png;base64,AAAA" });
  assert.equal(planSlide(img.slides[0], theme).backgroundImage, "data:image/png;base64,AAAA");
  const plainSlide = slideWith({ masterBackground: false, masterObjects: false });
  assert.equal(planSlide(plainSlide.slides[0], theme).background, "FFFFFF");
  const designed = THEMES.find((t) => (t.decor || []).length) ?? null;
  if (designed) {
    const withDecor = planSlide(slideWith({}).slides[0], designed).elements.length;
    const without = planSlide(plainSlide.slides[0], designed).elements.length;
    assert.ok(without <= withDecor);
  }
  const plan = planSlide(slideWith({}).slides[0], theme, undefined, { footer: footerLabels({ date: "16 Dec", text: "ALIMXL", number: true }, 2) });
  const foot = plan.elements.filter((e) => e.kind === "text" && ["16 Dec", "ALIMXL", "3"].includes(e.lines[0]));
  assert.equal(foot.length, 3);
  assert.deepEqual(foot.map((f) => f.align), ["left", "center", "right"]);
  assert.equal(plan.elements.filter((e) => e.kind === "text").every((e) => e.role === undefined), true);
  const none = planSlide(slideWith({}).slides[0], theme, undefined, { footer: footerLabels(undefined, 0) });
  assert.equal(none.elements.length, planSlide(slideWith({}).slides[0], theme).elements.length);
});
