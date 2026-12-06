import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const names = ["print-pages", "print-layout", "print-render", "print-borders", "print-preparation", "print-preparation-async", "print-text-measure"];
let folder = process.env.ALIMXL_COMPILED_PRINT_ROOT;
if (!folder || !fs.existsSync(path.join(folder, "print-preparation-async.mjs"))) {
  const ts = createRequire(import.meta.url)("typescript");
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "alimxl-print-async-"));
  const temp = folder; process.on("exit", () => fs.rmSync(temp, { recursive: true, force: true }));
  for (const name of names) {
    const source = fs.readFileSync(new URL(`../lib/${name}.ts`, import.meta.url), "utf8");
    const result = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
    fs.writeFileSync(path.join(folder, `${name}.mjs`), result.outputText.replace(/from "(\.\/[^".]+)"/g, 'from "$1.mjs"'));
  }
}
const load = (name) => import(pathToFileURL(path.join(folder, `${name}.mjs`)).href);
const { preparePrintSnapshot } = await load("print-preparation");
const { preparePrintSnapshotAsync, PrintCancelledError, isPrintCancelledError } = await load("print-preparation-async");

const measure = (text, size) => text.length * size * 0.5;
function makeSheet(rows, cols = 6) {
  const cells = {};
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    cells[`${String.fromCharCode(65 + c)}${r + 1}`] = { value: `v${r}-${c}`, style: { borders: { top: true, bottom: true }, borderWidth: 1 } };
  }
  return { gridRows: rows, gridCols: cols, cells, colWidths: {}, rowHeights: {} };
}
const settings = (rows, extra = {}) => ({
  paperSize: "A4", orientation: "portrait", margins: { top: 10, right: 10, bottom: 10, left: 10 }, scale: 100,
  printArea: `A1:F${rows}`, autoFitRowHeight: true, wrapTextForPrint: true, ...extra,
});

test("async snapshot equals the synchronous snapshot", async () => {
  const s = makeSheet(120);
  const display = (key) => s.cells[key]?.value ?? "";
  const sync = preparePrintSnapshot(s, settings(120), display, measure);
  const asyncResult = await preparePrintSnapshotAsync(s, settings(120), display, measure, { sliceMs: 0 });
  assert.deepEqual(asyncResult.range, sync.range);
  assert.deepEqual(asyncResult.snapshot, sync.snapshot);
});

test("async snapshot reports progress in many slices", async () => {
  const s = makeSheet(60);
  const calls = [];
  await preparePrintSnapshotAsync(s, settings(60), (key) => s.cells[key]?.value ?? "", measure, {
    sliceMs: 0, onProgress: (done, total) => calls.push([done, total]),
  });
  assert.ok(calls.length > 10);
  assert.ok(calls.every(([done, total], i) => done <= total && total === 120 && (i === 0 || done >= calls[i - 1][0])));
});

test("async snapshot hands control back to the event loop", async () => {
  const s = makeSheet(40);
  let ticked = false;
  setTimeout(() => { ticked = true; }, 0);
  await preparePrintSnapshotAsync(s, settings(40), (key) => s.cells[key]?.value ?? "", measure, { sliceMs: 0 });
  assert.equal(ticked, true);
});

test("async snapshot can be cancelled", async () => {
  const s = makeSheet(60);
  let calls = 0;
  await assert.rejects(
    preparePrintSnapshotAsync(s, settings(60), (key) => s.cells[key]?.value ?? "", measure, {
      sliceMs: 0, onProgress: () => { calls += 1; }, isCancelled: () => calls >= 3,
    }),
    (error) => error instanceof PrintCancelledError && isPrintCancelledError(error),
  );
});

test("async snapshot does not change the source sheet", async () => {
  const s = makeSheet(30);
  const before = JSON.stringify(s);
  await preparePrintSnapshotAsync(s, settings(30), (key) => s.cells[key]?.value ?? "", measure, { sliceMs: 0 });
  assert.equal(JSON.stringify(s), before);
});

test("async snapshot rejects ranges over the cell limit", async () => {
  const s = { gridRows: 10_000_000, gridCols: 6, cells: { A1: { value: "a" }, F10000000: { value: "b" } }, colWidths: {}, rowHeights: {} };
  await assert.rejects(
    preparePrintSnapshotAsync(s, settings(10_000_000), () => "", measure, { sliceMs: 0 }),
    RangeError,
  );
});
