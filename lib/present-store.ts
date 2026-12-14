import { sanitizeDeck } from "./present-model.mjs";
import type { Deck } from "./present-model.mjs";

export interface StoredDeck {
  id: string;
  name: string;
  updatedAt: number;
  deck: Deck;
}

const DB_NAME = "alimxl-present";
const STORE = "decks";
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
        tx.onabort = () => reject(tx.error ?? new Error("Storage failed."));
      }),
  );
}

export async function listDecks(): Promise<StoredDeck[]> {
  const rows = await run<unknown[]>("readonly", (store) => store.getAll());
  const out: StoredDeck[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as { updatedAt?: unknown; deck?: unknown };
    const parsed = sanitizeDeck(record.deck);
    if (!parsed.ok) continue;
    out.push({
      id: parsed.deck.id,
      name: parsed.deck.name,
      updatedAt: typeof record.updatedAt === "number" ? record.updatedAt : 0,
      deck: parsed.deck,
    });
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveDeck(deck: Deck): Promise<void> {
  const parsed = sanitizeDeck(deck);
  if (!parsed.ok) throw new Error(parsed.message);
  try {
    void navigator.storage?.persist?.();
  } catch {
    // Persistence is a best-effort request.
  }
  await run("readwrite", (store) =>
    store.put({ id: parsed.deck.id, name: parsed.deck.name, updatedAt: Date.now(), deck: parsed.deck }),
  );
}

export async function deleteDeck(id: string): Promise<void> {
  await run("readwrite", (store) => store.delete(id));
}
