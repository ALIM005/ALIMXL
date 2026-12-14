export const SHARE_VERSION: 1;
export const SHARE_MAX_BYTES: number;
export const SHARE_MAX_SHEETS: number;
export const SHARE_MAX_ROWS: number;
export const SHARE_MAX_COLS: number;
export const SHARE_MAX_GRID: number;
export const SHARE_MAX_CELLS: number;
export const SHARE_MAX_TEXT: number;
export const SHARE_MAX_LINKS_PER_USER: number;
export const SHARE_EXPIRY_DAYS: number;

export interface ShareCell {
  t?: string;
  b?: 1;
  i?: 1;
  c?: string;
  bg?: string;
  a?: "left" | "center" | "right";
  rs?: number;
  cs?: number;
}
export interface ShareSheet {
  name: string;
  rows: number;
  cols: number;
  cells: Record<string, ShareCell>;
  widths: Record<string, number>;
}
export interface ShareSnapshot {
  v: 1;
  name: string;
  truncated: boolean;
  sheets: ShareSheet[];
}

export interface ShareSourceCell {
  value?: string;
  style?: { bold?: boolean; italic?: boolean; color?: string; bg?: string; align?: string };
  rowSpan?: number;
  colSpan?: number;
  mergedInto?: string;
}
export interface ShareSourceSheet {
  name: string;
  cells: Record<string, ShareSourceCell>;
  hiddenRows?: number[];
  hiddenCols?: number[];
  colWidths?: Record<number, number>;
}

export function isValidShareToken(token: unknown): token is string;
export function newShareToken(): string;
export function parseShareKey(key: string): { row: number; col: number } | null;
export function shareColLabel(col: number): string;
export function buildShareSnapshot<S extends ShareSourceSheet, V>(args: {
  name: string;
  sheets: readonly S[];
  getValue: (sheet: S, key: string) => V;
  format: (value: V, style: S["cells"][string]["style"]) => string;
  parseKey: (key: string) => { row: number; col: number } | null;
}): ShareSnapshot;
export function sanitizeShareSnapshot(
  input: unknown,
): { ok: true; snapshot: ShareSnapshot } | { ok: false; message: string };
