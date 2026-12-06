// lib/print-preparation-async.ts
// Time-sliced twin of preparePrintSnapshot(): copies and measures a big sheet in small slices
// and hands control back to the browser between slices, so a 100k-row sheet never freezes the page.
import type { PrintSheetLike } from "./print-pages";
import { getLayoutContentRange } from "./print-layout";
import { buildRenderRow, type PrintRenderOptions } from "./print-render";
import {
  PRINT_CELL_LIMIT,
  PRINT_LIMIT_MESSAGE,
  type PrintPreparationSettings,
  type PrintSnapshot,
} from "./print-preparation";

export interface PrintPrepareControl {
  /** Return true to stop early (for example when the print dialog was closed). */
  isCancelled?: () => boolean;
  /** Called once per time slice with finished and total units of work (rows). */
  onProgress?: (done: number, total: number) => void;
  /** Maximum milliseconds of work before yielding to the browser. Default 12. */
  sliceMs?: number;
}

export class PrintCancelledError extends Error {
  constructor() {
    super("Print preparation cancelled");
    this.name = "PrintCancelledError";
  }
}

export function isPrintCancelledError(error: unknown): boolean {
  return error instanceof Error && error.name === "PrintCancelledError";
}

const nowMs = (): number => (typeof performance !== "undefined" ? performance.now() : Date.now());
const pause = (): Promise<void> => new Promise<void>((resolve) => { setTimeout(resolve, 0); });

function createKey(row: number, col: number): string {
  let n = col + 1, letters = "";
  while (n > 0) { letters = String.fromCharCode(65 + (n - 1) % 26) + letters; n = Math.floor((n - 1) / 26); }
  return `${letters}${row + 1}`;
}

export async function preparePrintSnapshotAsync(
  source: PrintSheetLike, requested: PrintPreparationSettings, getDisplayValue: (key: string) => string,
  measureText?: PrintRenderOptions["measureText"], control: PrintPrepareControl = {},
): Promise<PrintSnapshot> {
  if (control.isCancelled?.()) throw new PrintCancelledError();
  const range = getLayoutContentRange(source, requested.printArea);
  if (range && (range.r2 - range.r1 + 1) > Math.floor(PRINT_CELL_LIMIT / (range.c2 - range.c1 + 1))) {
    throw new RangeError(PRINT_LIMIT_MESSAGE);
  }
  const snapshot: PrintSheetLike = { ...source, cells: {}, colWidths: { ...source.colWidths }, rowHeights: { ...source.rowHeights } };
  if (!range) return { snapshot, range };

  const sliceMs = control.sliceMs ?? 12;
  const rowCount = range.r2 - range.r1 + 1;
  const total = requested.autoFitRowHeight ? rowCount * 2 : rowCount;
  let done = 0;
  let sliceStart = nowMs();
  const yieldNow = async (): Promise<void> => {
    control.onProgress?.(done, total);
    await pause();
    if (control.isCancelled?.()) throw new PrintCancelledError();
    sliceStart = nowMs();
  };

  for (let row = range.r1; row <= range.r2; row += 1) {
    for (let col = range.c1; col <= range.c2; col += 1) {
      const key = createKey(row, col);
      const cell = source.cells[key];
      if (!cell) continue;
      snapshot.cells[key] = { ...cell, value: getDisplayValue(key), style: {
        ...cell.style,
        ...(cell.style?.borders ? { borders: { ...cell.style.borders } } : {}),
        ...(requested.wrapTextForPrint ? { wrap: true } : {}),
      } };
    }
    done += 1;
    if (nowMs() - sliceStart >= sliceMs) await yieldNow();
  }

  if (requested.autoFitRowHeight) {
    for (let row = range.r1; row <= range.r2; row += 1) {
      const rendered = buildRenderRow(snapshot, row, range.c1, range.c2, 0, { measureText });
      let height = rendered.height;
      for (const cell of rendered.cells) {
        const border = Number.isFinite(cell.style?.borderWidth) ? Math.max(0, cell.style?.borderWidth ?? 2) : 2;
        const extra = (cell.style?.borders?.top ? border : 0) + (cell.style?.borders?.bottom ? border : 0);
        height = Math.max(height, Math.ceil(cell.textHeight + extra + 1));
      }
      snapshot.rowHeights[row] = height;
      done += 1;
      if (nowMs() - sliceStart >= sliceMs) await yieldNow();
    }
  }
  return { snapshot, range };
}
