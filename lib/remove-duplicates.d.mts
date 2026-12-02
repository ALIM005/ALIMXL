export function removeDuplicateRows(
  cells: Record<string, { value?: unknown }>,
  range: { r1: number; c1: number; r2: number; c2: number },
  options?: { hasHeader?: boolean; keyColumns?: number[]; caseSensitive?: boolean },
): { cells: Record<string, { value?: unknown }>; removedRows: number[]; keptRows: number; scannedRows: number };
