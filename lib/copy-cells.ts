/* eslint-disable @typescript-eslint/no-explicit-any -- chunked proxy store keeps values untyped on purpose */
import { bigCellsInfo, copyBigCells, isBigCells } from "./big-cells.mjs";

const CHUNK_COUNT = 1024;
const BASE_DIRTY_LIMIT = 2000;

type AnyCells = Record<string, any>;
type Store = {
  chunks: AnyCells[];
  owned: Set<number>;
  base?: object;
  dirty: Set<string>;
};

const stores = new WeakMap<object, Store>();

function hashKey(key: string): number {
  let hash = 5381;
  for (let i = 0; i < key.length; i++) {
    hash = ((hash << 5) + hash + key.charCodeAt(i)) | 0;
  }
  return (hash >>> 0) & (CHUNK_COUNT - 1);
}

function cloneChunk(chunk: AnyCells): AnyCells {
  return Object.assign(Object.create(null), chunk);
}

function ownChunk(store: Store, index: number): AnyCells {
  if (!store.owned.has(index)) {
    store.chunks[index] = cloneChunk(store.chunks[index]);
    store.owned.add(index);
  }
  return store.chunks[index];
}

function markDirty(store: Store, key: string): void {
  if (!store.base || store.dirty.has(key)) return;
  if (store.dirty.size >= BASE_DIRTY_LIMIT) {
    store.base = undefined;
    store.dirty.clear();
    return;
  }
  store.dirty.add(key);
}

function createChunked(
  chunks: AnyCells[],
  base?: object,
  dirty?: Set<string>,
): AnyCells {
  const store: Store = {
    chunks,
    owned: new Set<number>(),
    base,
    dirty: dirty ?? new Set<string>(),
  };
  const proxy = new Proxy(store, {
    get(target, key) {
      if (typeof key !== "string") return undefined;
      const value = target.chunks[hashKey(key)][key];
      return value !== undefined ? value : (Object.prototype as any)[key];
    },
    has(target, key) {
      return typeof key === "string" && key in target.chunks[hashKey(key)];
    },
    set(target, key, value) {
      if (typeof key !== "string") return false;
      markDirty(target, key);
      ownChunk(target, hashKey(key))[key] = value;
      return true;
    },
    deleteProperty(target, key) {
      if (typeof key !== "string") return true;
      markDirty(target, key);
      delete ownChunk(target, hashKey(key))[key];
      return true;
    },
    ownKeys(target) {
      const keys: string[] = [];
      for (const chunk of target.chunks) {
        for (const key in chunk) keys.push(key);
      }
      return keys;
    },
    getOwnPropertyDescriptor(target, key) {
      if (typeof key !== "string") return undefined;
      const chunk = target.chunks[hashKey(key)];
      if (key in chunk) {
        return {
          value: chunk[key],
          enumerable: true,
          configurable: true,
          writable: true,
        };
      }
      return undefined;
    },
  }) as unknown as AnyCells;
  stores.set(proxy, store);
  return proxy;
}

export function copyCells<T extends object>(cells: T): T {
  if (isBigCells(cells)) return copyBigCells(cells) as unknown as T;
  const existing = stores.get(cells as object);
  if (existing) {
    existing.owned.clear();
    const keepBase =
      existing.base !== undefined && existing.dirty.size <= BASE_DIRTY_LIMIT;
    return createChunked(
      existing.chunks.slice(),
      keepBase ? existing.base : undefined,
      keepBase ? new Set(existing.dirty) : undefined,
    ) as unknown as T;
  }
  const source = cells as unknown as AnyCells;
  const chunks: AnyCells[] = Array.from({ length: CHUNK_COUNT }, () =>
    Object.create(null),
  );
  for (const key of Object.keys(source)) {
    chunks[hashKey(key)][key] = source[key];
  }
  return createChunked(chunks, source) as unknown as T;
}

export function plainCells(cells: unknown): AnyCells {
  const store = stores.get(cells as object);
  if (!store) return { ...((cells as AnyCells) ?? {}) };
  const out: AnyCells = {};
  for (const chunk of store.chunks) Object.assign(out, chunk);
  return out;
}

export function compareCells(
  a: unknown,
  b: unknown,
  same: (x: any, y: any) => boolean,
): boolean | null {
  const sa = stores.get(a as object);
  const sb = stores.get(b as object);
  if (!sa || !sb) {
    if (sb && sb.base === (a as object)) {
      for (const k of sb.dirty) {
        if (!same((a as AnyCells)[k], (b as AnyCells)[k])) return false;
      }
      return true;
    }
    if (sa && sa.base === (b as object)) {
      for (const k of sa.dirty) {
        if (!same((a as AnyCells)[k], (b as AnyCells)[k])) return false;
      }
      return true;
    }
    return null;
  }
  for (let i = 0; i < CHUNK_COUNT; i++) {
    const ca = sa.chunks[i];
    const cb = sb.chunks[i];
    if (ca === cb) continue;
    let nb = 0;
    for (const k in cb) {
      nb += 1;
      if (!same(ca[k], cb[k])) return false;
    }
    if (Object.keys(ca).length !== nb) return false;
  }
  return true;
}

export function setCell<T extends object>(cells: T, key: string, cell: unknown): T {
  const previousCell = (cells as unknown as AnyCells)[key];
  const next = copyCells(cells);
  (next as unknown as AnyCells)[key] = cell;
  inheritMergeFlags(cells, next, previousCell, cell);
  return next;
}

export function countCellsUpTo(cells: unknown, limit: number): number {
  if (isBigCells(cells)) {
    const info = bigCellsInfo(cells);
    return Math.min(limit, info.rows * info.cols + info.edits);
  }
  let n = 0;
  const store = stores.get(cells as object);
  if (store) {
    for (const chunk of store.chunks) {
      for (const key in chunk) {
        if (key && ++n >= limit) return n;
      }
    }
    return n;
  }
  for (const key in cells as AnyCells) {
    if (key && ++n >= limit) return n;
  }
  return n;
}

type MergeFlags = { row?: boolean; col?: boolean };
const mergeFlags = new WeakMap<object, MergeFlags>();

export function rememberMergeFlag(cells: unknown, axis: "row" | "col", value: boolean): void {
  if (typeof cells !== "object" || cells === null) return;
  const flags = mergeFlags.get(cells) ?? {};
  flags[axis] = value;
  mergeFlags.set(cells, flags);
}

export function recallMergeFlag(cells: unknown, axis: "row" | "col"): boolean | undefined {
  if (typeof cells !== "object" || cells === null) return undefined;
  return mergeFlags.get(cells)?.[axis];
}

function spanSignature(cell: any): string {
  if (!cell) return "";
  return String(cell.rowSpan ?? "") + "|" + String(cell.colSpan ?? "") + "|" + String(cell.mergedInto ?? "");
}

function inheritMergeFlags(prev: object, next: object, prevCell: unknown, nextCell: unknown): void {
  const flags = mergeFlags.get(prev);
  if (!flags) return;
  if (spanSignature(prevCell) !== spanSignature(nextCell)) return;
  mergeFlags.set(next, { ...flags });
}

// BIG_WIRING_DONE
