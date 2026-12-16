import test from "node:test";
import assert from "node:assert/strict";
import { GALLERY_GROUPS, GALLERY_ITEMS, galleryGeometry, filterGallery, captureGalleryItem, cleanCustomThemes } from "../lib/present-gallery.mjs";
import { SHAPE_KINDS, SLIDE_WIDTH, createDeck, createShapeElement, addElement, getSlideSize, updateSlide } from "../lib/present-model.mjs";

test("every gallery item uses a real shape, a hex fill and a known theme", () => {
  assert.equal(new Set(GALLERY_ITEMS.map((i) => i.id)).size, GALLERY_ITEMS.length);
  for (const it of GALLERY_ITEMS) {
    assert.ok(SHAPE_KINDS.includes(it.kind), it.id);
    assert.match(it.fill, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(GALLERY_GROUPS.some((g) => g.id === it.group), it.id);
  }
  for (const g of GALLERY_GROUPS) assert.ok(GALLERY_ITEMS.some((i) => i.group === g.id), g.id);
});

test("themes are listed alphabetically like LibreOffice", () => {
  const labels = GALLERY_GROUPS.map((g) => g.label);
  assert.deepEqual(labels, labels.slice().sort((a, b) => a.localeCompare(b)));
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
  const added = addElement(deck, 0, el).slides[0].elements.at(-1);
  assert.equal(added.fill, "#F5B301");
  assert.equal(added.w, 200);
});

test("background items set the slide background", () => {
  const bg = GALLERY_ITEMS.filter((i) => i.background);
  assert.ok(bg.length >= 10);
  const deck = updateSlide(createDeck("t"), 0, { background: bg[0].fill });
  assert.equal(deck.slides[0].background, bg[0].fill);
});

test("search looks in every theme, otherwise the chosen theme is shown", () => {
  const arrows = filterGallery(GALLERY_ITEMS, { theme: "arrows" });
  assert.ok(arrows.length > 20 && arrows.every((i) => i.group === "arrows"));
  const found = filterGallery(GALLERY_ITEMS, { theme: "arrows", query: "  HEART " });
  assert.ok(found.length > 0 && found.every((i) => i.label.toLowerCase().includes("heart")));
  assert.ok(found.some((i) => i.group !== "arrows"));
  assert.deepEqual(filterGallery(GALLERY_ITEMS, { theme: "arrows", query: "zzzz" }), []);
});

test("custom themes capture shapes and are cleaned on load", () => {
  const el = { ...createShapeElement("star", "#112233"), stroke: "#FF0000", strokeWidth: 5 };
  const entry = captureGalleryItem(el, "My star", "t-1-i1", "t-1");
  assert.equal(entry.kind, "star");
  assert.equal(entry.stroke, "#FF0000");
  assert.equal(captureGalleryItem({ type: "image", w: 10, h: 10 }, "x", "i", "t-1"), null);
  const cleaned = cleanCustomThemes([
    { id: "t-1", label: "Mine", items: [entry, { ...entry }, { id: "bad id", label: "x" }, { id: "i2", label: "Bad kind", kind: "nope", fill: "#000000", w: 10, h: 10 }] },
    { id: "t-1", label: "Dup", items: [] },
    { id: "nope", label: "Bad id", items: [] },
    { id: "t-2", label: " ", items: [] },
    null,
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].items.length, 1);
  assert.equal(cleaned[0].items[0].group, "t-1");
  assert.deepEqual(cleanCustomThemes("x"), []);
});
