import type { TaddySearchRequest, TaddySearchResponse } from "../types";

const DB_NAME = "podcast-search-cache";
const DB_VERSION = 1;
const STORE = "pages";

export interface CachedSearchPage {
  cacheKey: string;
  page: number;
  fetchedAt: number;
  data: TaddySearchResponse;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open IndexedDB"));
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: ["cacheKey", "page"] });
      }
    };
  });
}

export function buildCacheKey(request: TaddySearchRequest): string {
  const normalized = {
    term: request.term.trim(),
    contentType: request.contentType,
    matchBy: request.matchBy,
    sortBy: request.sortBy,
    language: request.language ?? null,
    genre: request.genre?.trim() || null,
    publishedAfter: request.publishedAfter ?? null,
    publishedBefore: request.publishedBefore ?? null,
    durationMin: request.durationMin ?? null,
    durationMax: request.durationMax ?? null,
    isSafeMode: request.isSafeMode,
    // Left out when empty, so results cached without blocked shows stay valid.
    excludedShowUuids: request.excludedShowUuids?.length
      ? [...request.excludedShowUuids].sort()
      : undefined,
  };
  return JSON.stringify(normalized);
}

export function pageCacheId(cacheKey: string, page: number): string {
  return `${cacheKey}::${page}`;
}

export async function getCachedPage(
  cacheKey: string,
  page: number,
): Promise<CachedSearchPage | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const req = store.get([cacheKey, page]);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as CachedSearchPage | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Cache read failed"));
    };
  });
}

export async function setCachedPage(entry: CachedSearchPage): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    store.put(entry);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Cache write failed"));
    };
  });
}

export async function deleteCachedPagesForKey(cacheKey: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        const row = cursor.value as CachedSearchPage;
        if (row.cacheKey === cacheKey) {
          cursor.delete();
        }
        cursor.continue();
      } else {
        db.close();
        resolve();
      }
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Cache delete failed"));
    };
  });
}
