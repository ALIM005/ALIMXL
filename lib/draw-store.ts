import { normalizeDocument } from "./draw-model.mjs";
import type { DrawDocument } from "./draw-model.mjs";

export interface StoredDrawing {
  id: string;
  name: string;
  updatedAt: number;
  doc: DrawDocument;
}

const DB_NAME = "alimxl-draw";
const STORE = "drawings";
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const opened = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Saving is not available in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error ?? new Error("Could not open storage."));
    request.onblocked = () => reject(new Error("Storage is blocked by another tab."));
  });
  opened.catch(() => {
    dbPromise = null;
  });
  dbPromise = opened;
  return opened;
}

function run<T>(mode: IDBTransactionMode, make: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = make(tx.objectStore(STORE));
        let result: T;
        request.onsuccess = () => {
          result = request.result;
        };
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error ?? request.error ?? new Error("Storage failed."));
        tx.onabort = () => reject(tx.error ?? request.error ?? new Error("Storage failed."));
      }),
  );
}

export async function listDrawings(): Promise<StoredDrawing[]> {
  const rows = await run<unknown[]>("readonly", (store) => store.getAll());
  const out: StoredDrawing[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as { updatedAt?: unknown; doc?: unknown };
    const parsed = normalizeDocument(record.doc);
    if (!parsed.doc) continue;
    out.push({
      id: parsed.doc.id,
      name: parsed.doc.name,
      updatedAt: typeof record.updatedAt === "number" ? record.updatedAt : 0,
      doc: parsed.doc,
    });
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveDrawing(doc: DrawDocument): Promise<void> {
  const parsed = normalizeDocument(doc);
  if (!parsed.doc) throw new Error("This drawing could not be saved.");
  try {
    void navigator.storage?.persist?.();
  } catch {
    // Persistence is a best-effort request.
  }
  const clean = parsed.doc;
  await run("readwrite", (store) => store.put({ id: clean.id, name: clean.name, updatedAt: Date.now(), doc: clean }));
}

export async function deleteDrawing(id: string): Promise<void> {
  await run("readwrite", (store) => store.delete(id));
}
