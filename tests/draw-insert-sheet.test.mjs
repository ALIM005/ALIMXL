import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");

test("Spreadsheet Insert menu offers Drawing and puts it in the active cell", () => {
  assert.ok(page.includes('import DrawingPicker from "../components/DrawingPicker";'));
  assert.ok(page.includes('{ label: "Drawing...", action: "INSERT_DRAWING" },'));
  assert.ok(page.includes('case "INSERT_DRAWING":'));
  assert.ok(page.includes("setCellData(activeCell, { image: image.dataUrl });"));
  assert.ok(page.includes("<DrawingPicker onPick={onDrawingPicked}"));
});
