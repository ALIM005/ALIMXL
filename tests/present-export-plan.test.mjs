import test from "node:test";
import assert from "node:assert/strict";
import { PPTX_HEIGHT, PPTX_WIDTH, planSlide, safeFileName } from "../lib/present-export-plan.mjs";
import { LAYOUTS, THEMES } from "../lib/present-model.mjs";
import { getLayoutDef } from "../lib/present-layouts.mjs";

const slide = (layout, extra = {}) => ({ id: "s", layout, title: "Quarterly plan", body: ["One", "Two"], notes: "", ...extra });

test("present export: every layout and theme stays inside the slide", () => {
  for (const theme of THEMES) {
    for (const layout of LAYOUTS) {
      const plan = planSlide(slide(layout), theme);
      assert.match(plan.background, /^[0-9A-F]{6}$/);
      const regions = getLayoutDef(layout).regions.length;
      assert.ok(plan.elements.length >= (regions ? 1 : 0), layout + " has elements");
      if (!regions) assert.equal(plan.elements.length, 0, layout + " draws nothing");
      for (const el of plan.elements) {
        assert.ok(el.x >= 0 && el.y >= 0, layout + " origin");
        assert.ok(el.x + el.w <= PPTX_WIDTH + 1e-9, layout + " right edge");
        assert.ok(el.y + el.h <= PPTX_HEIGHT + 1e-9, layout + " bottom edge");
        assert.match(el.color, /^[0-9A-F]{6}$/);
      }
    }
  }
});

test("present export: colours come from the theme without the hash", () => {
  const theme = THEMES.find((t) => t.id === "forest-gold");
  const plan = planSlide(slide("title"), theme);
  assert.equal(plan.background, "04290F");
  const title = plan.elements.find((el) => el.kind === "text");
  assert.equal(title.color, "F2B705");
  assert.equal(title.align, "center");
});

test("present export: only the content layout uses bullets", () => {
  const theme = THEMES[0];
  const bullets = (layout) => planSlide(slide(layout), theme).elements.filter((el) => el.kind === "text" && el.bullet).length;
  assert.equal(bullets("content"), 1);
  assert.equal(bullets("title"), 0);
  assert.equal(bullets("section"), 0);
});

test("present export: empty text is left out and blank lines are dropped", () => {
  const theme = THEMES[0];
  const plan = planSlide(slide("content", { title: "  ", body: ["", "  ", "Keep"], notes: "  note  " }), theme);
  const texts = plan.elements.filter((el) => el.kind === "text");
  assert.equal(texts.length, 1);
  assert.deepEqual(texts[0].lines, ["Keep"]);
  assert.equal(plan.notes, "note");
  const empty = planSlide(slide("content", { title: "", body: [] }), theme);
  assert.equal(empty.elements.filter((el) => el.kind === "text").length, 0);
});

test("present export: long titles get a smaller font", () => {
  const theme = THEMES[0];
  const size = (title) => planSlide(slide("content", { title }), theme).elements.find((el) => el.kind === "text").fontSize;
  assert.ok(size("x".repeat(60)) < size("short"));
  assert.ok(size("x".repeat(120)) < size("x".repeat(60)));
});

test("present export: file names are safe", () => {
  assert.equal(safeFileName("My plan", "pptx"), "My plan.pptx");
  assert.equal(safeFileName('a/b:c*d?"e<f>g|h', "pdf"), "a-b-c-d-e-f-g-h.pdf");
  assert.equal(safeFileName("   ", "pptx"), "presentation.pptx");
  assert.equal(safeFileName("..hidden..", "pptx"), "hidden.pptx");
  assert.equal(safeFileName("x".repeat(200), "pptx").length, 85);
});
