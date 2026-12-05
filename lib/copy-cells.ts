const CHUNK_COUNT = 1024;

type AnyCells = Record<string, any>;
type Store = { chunks: AnyCells[]; owned: Set<number> };

const stores = new WeakMap<object, Store>();

function hashKey(key: string): number {
  let hash = 5381;
  for (let i = 0; i < key.length; i++) {
    hash = ((hash << 5) + hash + key.charCodeAt(i)) | 0;
  }
  return (hash >>> 0) & (CHUNK_COUNT - 1);
}

function isChunked(value: unknown): boolean {
  return typeof value === "object" && value !== null && stores.has(value);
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

function createChunked(chunks: AnyCells[]): AnyCells {
  const store: Store = { chunks, owned: new Set<number>() };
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
      ownChunk(target, hashKey(key))[key] = value;
      return true;
    },
    deleteProperty(target, key) {
      if (typeof key !== "string") return true;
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
  const existing = stores.get(cells as object);
  if (existing) {
    existing.owned.clear();
    return createChunked(existing.chunks.slice()) as unknown as T;
  }
  const source = cells as unknown as AnyCells;
  const chunks: AnyCells[] = Array.from({ length: CHUNK_COUNT }, () =>
    Object.create(null),
  );
  for (const key of Object.keys(source)) {
    chunks[hashKey(key)][key] = source[key];
  }
  return createChunked(chunks) as unknown as T;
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
  if (!sa || !sb) return null;
  for (let i = 0; i < CHUNK_COUNT; i++) {
    const ca = sa.chunks[i];
    const cb = sb.chunks[i];
    if (ca === cb) continue;
    let nb = 0;
    for (const k in cb) {
      nb += 1;
      if (!same(ca[k], cb[k])) return false;
    }
    let na = 0;
    for (const k in ca) na += 1;
    if (na !== nb) return false;
  }
  return true;
}
