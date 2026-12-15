export function normalizeHex(value: unknown): string | null;
export function hslToHex(h: number, s: number, l: number): string;
export const PALETTE_HUES: number[];
export function buildPalette(): string[][];
export const PALETTE: string[][];
export function pushRecent(list: string[], color: string, max?: number): string[];
