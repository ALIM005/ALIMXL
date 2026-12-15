import test from "node:test";
import assert from "node:assert/strict";
import { MASTERS, THEMES, getTheme, setTheme, createDeck, createSlide, sanitizeDeck } from "../lib/present-model.mjs";
import { DESIGNED_MASTERS, decorColor, masterBackdrop } from "../lib/present-masters.mjs";
import { findShape } from "../lib/present-shapes.mjs";
import { planSlide } from "../lib/present-export-plan.mjs";

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("the master list keeps the six themes first and has thirty-nine unique designs", () => {
  assert.equal(MASTERS.length, 39);
  assert.deepEqual(MASTERS.slice(0, 6).map((m) => m.id), THEMES.map((t) => t.id));
  assert.equal(new Set(MASTERS.map((m) => m.id)).size, MASTERS.length);
  for (const m of MASTERS) {
    assert.ok(m.name);
    for (const key of ["background", "title", "text", "accent"]) assert.match(m[key], /^#[0-9A-F]{6}$/i, m.id + " " + key);
  }
});

test("designed masters stay readable and keep their decoration inside the slide", () => {
  for (const m of DESIGNED_MASTERS) {
    assert.ok(ratio(m.background, m.title) >= 3, m.id + " title contrast");
    assert.ok(ratio(m.background, m.text) >= 4.5, m.id + " text contrast");
    assert.ok(m.decor.length >= 2, m.id + " has decoration");
    for (const d of m.decor) {
      const def = findShape(d.shape);
      assert.ok(def && !def.line, m.id + " uses a bad shape " + d.shape);
      for (const v of [d.x, d.y, d.w, d.h]) assert.ok(v >= 0 && v <= 1, m.id + " coordinate");
      assert.ok(d.x + d.w <= 1.0001 && d.y + d.h <= 1.0001, m.id + " leaves the slide");
      assert.ok(d.opacity > 0 && d.opacity <= 1, m.id + " opacity");
      assert.match(decorColor(d.fill, m), /^#[0-9A-F]{6}$/i);
    }
  }
});

test("the 2026 designs all sit on a plain white background", () => {
  const ids = ["cloud-dancer", "transformative-teal", "warm-mocha", "soft-violet"];
  for (const id of ids) {
    const m = getTheme(id);
    assert.equal(m.id, id);
    assert.equal(m.background, "#FFFFFF");
    assert.equal(m.group, "Designs");
  }
});

test("getTheme and setTheme understand designed masters", () => {
  assert.equal(getTheme("aurora").name, "Aurora");
  assert.equal(getTheme("no-such-master").id, "clean-mint");
  const deck = setTheme(createDeck(), "navy-gold");
  assert.equal(deck.themeId, "navy-gold");
  assert.equal(setTheme(deck, "no-such-master"), deck);
  assert.equal(sanitizeDeck(JSON.parse(JSON.stringify(deck))).deck.themeId, "navy-gold");
});

test("masterBackdrop builds an image only for masters with decoration", () => {
  assert.equal(masterBackdrop(THEMES[0]), null);
  assert.equal(masterBackdrop(null), null);
  const css = masterBackdrop(getTheme("ocean"));
  assert.ok(css.startsWith('url("data:image/svg+xml,'));
  assert.ok(decodeURIComponent(css).includes("<path"));
});

test("the PowerPoint plan starts with the master decoration", () => {
  const slide = createSlide();
  const master = getTheme("aurora");
  const plan = planSlide(slide, master);
  const shapes = plan.elements.filter((e) => e.kind === "shape");
  assert.equal(shapes.length, master.decor.length);
  assert.deepEqual(plan.elements.slice(0, shapes.length).map((e) => e.kind), shapes.map(() => "shape"));
  assert.match(shapes[0].fill, /^[0-9A-F]{6}$/);
  assert.equal(shapes[1].opacity, 0.25);
});

test("themes without decoration add nothing to the plan", () => {
  const plan = planSlide(createSlide(), THEMES[0]);
  assert.equal(plan.elements.filter((e) => e.kind === "shape").length, 0);
});
