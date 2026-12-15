import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { MASTERS, getTheme, createSlide } from "../lib/present-model.mjs";
import { SHOWCASE_MASTERS } from "../lib/present-showcase.mjs";
import { chipSize, textWidth, planArt, planDecor, masterBackgroundStyle } from "../lib/present-masters.mjs";
import { resolveTextStyle } from "../lib/present-style.mjs";
import { planSlide } from "../lib/present-export-plan.mjs";

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("fifteen showcase masters are registered with unique ids", () => {
  assert.equal(SHOWCASE_MASTERS.length, 15);
  assert.equal(new Set(SHOWCASE_MASTERS.map((m) => m.id)).size, 15);
  assert.equal(MASTERS.length, 35);
  for (const m of SHOWCASE_MASTERS) {
    assert.equal(getTheme(m.id).id, m.id);
    assert.equal(m.group, "Presentation designs");
    assert.equal(m.hero, true);
    assert.ok(m.fonts.title && m.fonts.body && m.fonts.titlePptx && m.fonts.bodyPptx);
  }
});

test("every master has its artwork file in public/present-masters", () => {
  for (const m of SHOWCASE_MASTERS) {
    assert.equal(m.art.src, "/present-masters/" + m.id + ".webp");
    assert.ok(fs.existsSync(path.join("public", m.art.src)), m.id + ": copy present-masters-art.zip into public/");
  }
});

test("showcase colours stay readable", () => {
  for (const m of SHOWCASE_MASTERS) {
    for (const key of ["background", "title", "text", "sub", "accent"]) assert.match(m[key], /^#[0-9A-F]{6}$/i, m.id + " " + key);
    assert.ok(ratio(m.background, m.title) >= 3, m.id + " title contrast");
    assert.ok(ratio(m.background, m.text) >= 4.5, m.id + " text contrast");
    assert.ok(ratio(m.background, m.sub) >= 3, m.id + " subtitle contrast");
  }
});

test("artwork and header decoration stay inside the slide and clear of each other", () => {
  for (const m of SHOWCASE_MASTERS) {
    const a = m.art;
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= 1.0001, m.id + " art width");
    assert.ok(a.y + a.w * a.ar * (16 / 9) <= 1.001, m.id + " art height");
    for (const d of m.decor) {
      const kind = d.type ?? "shape";
      assert.ok(d.x >= 0 && d.x <= 1 && d.y >= 0 && d.y <= 1, m.id + " position");
      if (kind === "chip") {
        const right = d.x * 100 + chipSize(d).w;
        assert.ok(right <= a.x * 100 - 0.5, m.id + " chip reaches the artwork");
      }
      if (kind === "text") {
        const tw = textWidth(d);
        if (d.anchor === "end") assert.ok(d.x * 100 - tw >= 0, m.id + " text leaves the slide");
        else assert.ok(d.x * 100 + tw <= 100 && (d.only !== "title" || d.x * 100 + tw <= a.x * 100 - 0.5), m.id + " text is too wide");
      }
      if (kind === "hline" || kind === "box") assert.ok(d.x + d.w <= 1.0001, m.id + " line width");
    }
  }
});

test("artwork and header chrome show on the title layout only", () => {
  const m = getTheme("education");
  const title = planDecor(m, "title", 10, 5.625);
  const content = planDecor(m, "content", 10, 5.625);
  assert.ok(title.length > content.length && content.length >= 2);
  assert.equal(planArt(m, "title", 10, 5.625).length, 1);
  assert.equal(planArt(m, "content", 10, 5.625).length, 0);
  const size = { w: 1280, h: 720 };
  const onTitle = masterBackgroundStyle(m, size, undefined, "title");
  const onContent = masterBackgroundStyle(m, size, undefined, "content");
  assert.ok(onTitle.backgroundImage.includes('url("/present-masters/education.webp")'));
  assert.ok(!onContent.backgroundImage.includes("present-masters"));
  assert.ok(onTitle.backgroundImage.includes("linear-gradient"));
  assert.ok(!masterBackgroundStyle(m, size, "#112233", "title").backgroundImage.includes("linear-gradient"));
  assert.equal(masterBackgroundStyle(m, size, "#112233", "title").backgroundColor, "#112233");
});

test("the PowerPoint plan puts the hero title on the left and keeps decoration text unscaled", () => {
  const slide = { ...createSlide("title"), title: "Hello", body: ["World"] };
  const plan = planSlide(slide, getTheme("tech"));
  const title = plan.elements.find((e) => e.kind === "text" && e.lines[0] === "Hello");
  const body = plan.elements.find((e) => e.kind === "text" && e.lines[0] === "World");
  const brand = plan.elements.find((e) => e.kind === "text" && e.lines[0] === "ALIMXL PRESENT");
  const art = plan.elements.find((e) => e.kind === "image");
  assert.deepEqual([title.x, title.align, title.fontSize], [0.65, "left", 35]);
  assert.deepEqual([body.x, body.color], [0.65, "5BD6E0"]);
  assert.deepEqual([brand.fontFace, brand.bold, brand.align], ["Consolas", true, "right"]);
  assert.equal(art.src, "/present-masters/tech.webp");
  assert.ok(plan.elements.filter((e) => e.kind === "text").every((e) => !("role" in e)));
  assert.equal(plan.elements[0].kind, "image");
});

test("master fonts and the subtitle colour feed the text style", () => {
  const tech = getTheme("tech");
  const onTitle = resolveTextStyle(createSlide("title"), tech);
  assert.equal(onTitle.textColor, "#5BD6E0");
  assert.ok(onTitle.titleFont.includes("Segoe UI"));
  assert.equal(onTitle.titlePptx, "Arial");
  assert.equal(resolveTextStyle(createSlide("content"), tech).textColor, "#AEB7C4");
  assert.ok(resolveTextStyle(createSlide("title"), getTheme("corporate-strategy")).titleFont.includes("Georgia"));
});
