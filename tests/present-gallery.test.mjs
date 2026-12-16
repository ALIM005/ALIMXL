import test from "node:test";
import assert from "node:assert/strict";
import { GALLERY_GROUPS, GALLERY_ITEMS, galleryGeometry } from "../lib/present-gallery.mjs";
import { SHAPE_KINDS, SLIDE_WIDTH, createDeck, createShapeElement, addElement, getSlideSize } from "../lib/present-model.mjs";

test("every gallery item uses a real shape, a hex fill and a known group", () => {
  assert.equal(new Set(GALLERY_ITEMS.map((i) => i.id)).size, GALLERY_ITEMS.length);
  for (const it of GALLERY_ITEMS) {
    assert.ok(SHAPE_KINDS.includes(it.kind), it.id);
    assert.match(it.fill, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(GALLERY_GROUPS.some((g) => g.id === it.group));
  }
});

test("geometry stays inside the slide for every format", () => {
  for (const format of ["wide", "standard", "square"]) {
    const deck = { ...createDeck("t"), format };
    const size = getSlideSize(deck);
    for (const it of GALLERY_ITEMS) {
      const g = galleryGeometry(it, size);
      assert.ok(g.x >= 0 && g.x + g.w <= SLIDE_WIDTH + 0.1, it.id);
      assert.ok(g.y >= 0 && g.y + g.h <= size.h + 0.1, it.id);
    }
  }
});

test("an inserted gallery item lands on the slide with its fill", () => {
  const deck = createDeck("t");
  const it = GALLERY_ITEMS.find((i) => i.id === "badge-gold");
  const el = { ...createShapeElement(it.kind, it.fill), ...galleryGeometry(it, getSlideSize(deck)) };
  const next = addElement(deck, 0, el);
  const added = next.slides[0].elements.at(-1);
  assert.equal(added.fill, "#F5B301");
  assert.equal(added.w, 200);
});
