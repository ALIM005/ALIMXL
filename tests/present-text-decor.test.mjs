import test from "node:test";
import assert from "node:assert/strict";
import { cleanTextStyle, mergeTextStyle, resolveTextStyle } from "../lib/present-style.mjs";
import { THEMES } from "../lib/present-model.mjs";
import { planSlide } from "../lib/present-export-plan.mjs";

const forest = THEMES.find((t) => t.id === "forest-gold");

test("italic, underline and justify are valid and stored only when on", () => {
  assert.deepEqual(
    cleanTextStyle({ titleItalic: "italic", bodyUnderline: "underline", bodyAlign: "justify", bodyItalic: "normal", titleUnderline: "x" }),
    { titleItalic: "italic", bodyUnderline: "underline", bodyAlign: "justify" }
  );
  const on = mergeTextStyle({}, { bodyItalic: "italic" });
  assert.deepEqual(on, { bodyItalic: "italic" });
  assert.deepEqual(mergeTextStyle(on, { bodyItalic: "normal" }), {});
});

test("resolveTextStyle reports italic, underline and justify", () => {
  const plain = resolveTextStyle({}, forest);
  assert.deepEqual([plain.titleItalic, plain.bodyItalic, plain.titleUnderline, plain.bodyUnderline], [null, null, null, null]);
  const s = resolveTextStyle({ textStyle: { titleItalic: "italic", bodyUnderline: "underline", bodyAlign: "justify" } }, forest);
  assert.deepEqual([s.titleItalic, s.bodyUnderline, s.bodyAlign], [true, true, "justify"]);
});

test("the PowerPoint plan carries italic, underline and justify", () => {
  const slide = { layout: "content", title: "Hello", body: ["One", "Two"], textStyle: { titleItalic: "italic", bodyUnderline: "underline", bodyAlign: "justify" } };
  const texts = planSlide(slide, forest).elements.filter((e) => e.kind === "text");
  const title = texts.find((e) => e.lines[0] === "Hello");
  const body = texts.find((e) => e.lines[0] === "One");
  assert.equal(title.italic, true);
  assert.equal(title.underline, undefined);
  assert.equal(body.underline, true);
  assert.equal(body.align, "justify");
});
