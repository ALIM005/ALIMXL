import test from "node:test";
import assert from "node:assert/strict";
import { planSlide, PPTX_WIDTH, PPTX_HEIGHT } from "../lib/present-export-plan.mjs";
import { LAYOUT_DEFS, bodySlots } from "../lib/present-layouts.mjs";

const theme = { title: "#111111", text: "#222222", accent: "#F2B705", background: "#FFFFFF" };

function build(def) {
  const slots = bodySlots(def.id);
  return {
    layout: def.id,
    title: "Title " + def.id,
    body: ["body 0"],
    more: Array.from({ length: Math.max(0, slots - 1) }, (_, i) => ["body " + (i + 1)]),
    notes: "",
    elements: [],
  };
}

for (const def of LAYOUT_DEFS) {
  if (def.id === "title" || def.id === "section") continue;
  test("pptx plan keeps every text box for layout " + def.id, () => {
    const plan = planSlide(build(def), theme);
    const texts = plan.elements.filter((el) => el.kind === "text");
    const all = texts.flatMap((el) => el.lines);
    const slots = bodySlots(def.id);
    for (let i = 0; i < slots; i += 1) assert.ok(all.includes("body " + i), "missing body " + i);
    const hasTitle = def.regions.some((r) => r.role === "title" || r.role === "vtitle");
    assert.equal(all.includes("Title " + def.id), hasTitle);
    if (def.regions.length === 0) assert.equal(plan.elements.length, 0);
    for (const el of plan.elements) {
      assert.ok(el.x >= 0 && el.y >= 0, "negative position");
      assert.ok(el.x + el.w <= PPTX_WIDTH + 0.01, "overflow x");
      assert.ok(el.y + el.h <= PPTX_HEIGHT + 0.01, "overflow y");
    }
    for (const el of texts) assert.ok(el.lines.length > 0, "empty text box");
  });
}

test("pptx plan draws the accent bar only when there is a title", () => {
  const make = (title) => ({ layout: "four", title, body: ["a"], more: [["b"], ["c"], ["d"]], notes: "" });
  const bars = (title) => planSlide(make(title), theme).elements.filter((el) => el.kind === "rect").length;
  assert.equal(bars(""), 0);
  assert.equal(bars("Title"), 1);
});
