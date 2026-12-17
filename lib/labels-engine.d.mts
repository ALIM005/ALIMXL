export type PaperSize = { readonly id: string; readonly label: string; readonly widthMm: number; readonly heightMm: number };
export type LabelPreset = {
  readonly id: string; readonly label: string; readonly paper: string;
  readonly columns: number; readonly rows: number; readonly marginTopMm: number;
  readonly marginLeftMm: number; readonly widthMm: number; readonly heightMm: number;
  readonly gapXMm: number; readonly gapYMm: number;
};
export type Slot = {
  readonly index: number; readonly row: number; readonly column: number;
  readonly xMm: number; readonly yMm: number; readonly widthMm: number; readonly heightMm: number;
};
export type Layout = { readonly paper: PaperSize; readonly slots: readonly Slot[]; readonly perPage: number };
export type FilledSlot<T> = Slot & { readonly item: T };
export type Sheet<T> = { readonly paper: PaperSize; readonly slots: readonly FilledSlot<T>[]; readonly number: number };

export const PAPER_SIZES: Readonly<Record<string, PaperSize>>;
export const LABEL_PRESETS: readonly LabelPreset[];
export function paperFor(id: string): PaperSize;
export function presetFor(id: string): LabelPreset;
export function layoutSlots(preset: LabelPreset): Layout;
export function pageCount(itemCount: number, perPage: number): number;
export function buildSheets<T>(items: readonly T[], preset: LabelPreset, options?: { startSlot?: number }): readonly Sheet<T>[];
export function millimetresToPoints(mm: number): number;
export function sheetSizePoints(preset: LabelPreset): {
  width: number; height: number; marginTop: number; marginLeft: number;
  slotWidth: number; slotHeight: number; gapX: number; gapY: number;
};
