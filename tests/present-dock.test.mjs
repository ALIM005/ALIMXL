import test from "node:test";
import assert from "node:assert/strict";
import { DOCK_PANELS, DEFAULT_PANEL, readyPanels, normalizePanel, nextPanel } from "../lib/present-dock.mjs";

test("the dock lists all eight panels in LibreOffice order with unique ids and labels", () => {
  assert.deepEqual(
    DOCK_PANELS.map((p) => p.id),
    ["properties", "styles", "gallery", "navigator", "shapes", "transition", "animation", "master"],
  );
  assert.equal(new Set(DOCK_PANELS.map((p) => p.id)).size, DOCK_PANELS.length);
  assert.equal(new Set(DOCK_PANELS.map((p) => p.label)).size, DOCK_PANELS.length);
});

test("readyPanels keeps only finished panels, in dock order, and includes the default", () => {
  const ready = readyPanels();
  assert.ok(ready.length >= 1);
  assert.ok(ready.every((p) => p.ready));
  assert.ok(ready.some((p) => p.id === DEFAULT_PANEL));
  const order = DOCK_PANELS.map((p) => p.id);
  const positions = ready.map((p) => order.indexOf(p.id));
  assert.deepEqual(positions, positions.slice().sort((a, b) => a - b));
});

test("normalizePanel keeps a ready panel and falls back for anything else", () => {
  for (const p of readyPanels()) assert.equal(normalizePanel(p.id), p.id);
  assert.equal(normalizePanel("nope"), DEFAULT_PANEL);
  assert.equal(normalizePanel(42), DEFAULT_PANEL);
  assert.equal(normalizePanel(undefined), DEFAULT_PANEL);
  assert.equal(normalizePanel("constructor"), DEFAULT_PANEL);
  const notReady = DOCK_PANELS.find((p) => !p.ready);
  if (notReady) assert.equal(normalizePanel(notReady.id), DEFAULT_PANEL);
});

test("nextPanel moves through ready panels and wraps at both ends", () => {
  const ids = readyPanels().map((p) => p.id);
  assert.equal(nextPanel(ids[ids.length - 1], 1), ids[0]);
  assert.equal(nextPanel(ids[0], -1), ids[ids.length - 1]);
  if (ids.length > 1) {
    assert.equal(nextPanel(ids[0], 1), ids[1]);
    assert.equal(nextPanel(ids[1], -1), ids[0]);
  }
});

test("nextPanel starts from the first panel when the current one is unknown", () => {
  const ids = readyPanels().map((p) => p.id);
  assert.equal(nextPanel("nope", 1), ids[ids.length > 1 ? 1 : 0]);
});
