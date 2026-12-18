// Minimal IndexedDB key-value store (one record per note, not one giant blob).
// Falls back to an in-memory map if IndexedDB is unavailable (e.g. private mode).
const DB_NAME = 'versenote';
const STORE = 'notes';
let dbPromise: Promise<IDBDatabase | null> | null = null;
const memory = new Map<string, unknown>();

function open(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        // Migrations go here, keyed on event.oldVersion.
        req.result.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function wrap<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export async function putRecord<T extends { id: string }>(rec: T): Promise<void> {
  const db = await open();
  if (!db) return void memory.set(rec.id, rec);
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put(rec);
  await new Promise<void>((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}

export async function getAllRecords<T>(): Promise<T[]> {
  const db = await open();
  if (!db) return [...memory.values()] as T[];
  return wrap(db.transaction(STORE).objectStore(STORE).getAll()) as Promise<T[]>;
}

export async function deleteRecord(id: string): Promise<void> {
  const db = await open();
  if (!db) return void memory.delete(id);
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).delete(id);
  await new Promise<void>((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
