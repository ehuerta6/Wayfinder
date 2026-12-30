// IndexedDB cache (dj-mix-audio-cache v2) for audio features and track credits.
export function createCache() {
  // --- Local Audio-Features & Credits Cache (IndexedDB with in-memory fallback) ---
  const memCache = new Map();
  const creditsMem = new Map();
  const CREDITS_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  let dbPromise = null;

  function openCacheDB() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open("dj-mix-audio-cache", 2);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("features")) db.createObjectStore("features");
          if (!db.objectStoreNames.contains("credits")) db.createObjectStore("credits");
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function cacheGet(ids) {
    const found = Object.create(null);
    const missing = [];
    for (const id of ids) {
      if (memCache.has(id)) found[id] = memCache.get(id);
      else missing.push(id);
    }
    if (!missing.length) return found;
    const db = await openCacheDB();
    if (!db) return found;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction("features", "readonly");
        const store = tx.objectStore("features");
        let left = missing.length;
        for (const id of missing) {
          const req = store.get(id);
          req.onsuccess = () => {
            if (req.result) { found[id] = req.result; memCache.set(id, req.result); }
            if (--left === 0) resolve(undefined);
          };
          req.onerror = () => { if (--left === 0) resolve(undefined); };
        }
      } catch {
        resolve(undefined);
      }
    });
    return found;
  }

  async function cachePut(entries) {
    const keys = Object.keys(entries);
    if (!keys.length) return;
    for (const k of keys) memCache.set(k, entries[k]);
    const db = await openCacheDB();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction("features", "readwrite");
        const store = tx.objectStore("features");
        for (const k of keys) store.put(entries[k], k);
        tx.oncomplete = () => resolve(undefined);
        tx.onerror = tx.onabort = () => resolve(undefined);
      } catch {
        resolve(undefined);
      }
    });
  }

  const creditsCache = {
    async get(id) {
      if (!id) return null;
      if (creditsMem.has(id)) {
        const rec = creditsMem.get(id);
        if (rec && Date.now() - rec.ts <= CREDITS_TTL_MS) return rec.credits;
        creditsMem.delete(id);
      }
      const db = await openCacheDB();
      if (!db || !db.objectStoreNames?.contains?.("credits")) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction("credits", "readonly");
          const req = tx.objectStore("credits").get(id);
          req.onsuccess = () => {
            const rec = req.result;
            if (!rec || !Array.isArray(rec.credits) || !Number.isFinite(rec.ts)) { resolve(null); return; }
            if (Date.now() - rec.ts > CREDITS_TTL_MS) {
              try { db.transaction("credits", "readwrite").objectStore("credits").delete(id); } catch { /* ignore */ }
              resolve(null);
              return;
            }
            creditsMem.set(id, rec);
            resolve(rec.credits);
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    },
    async put(id, credits) {
      if (!id || !Array.isArray(credits)) return;
      const rec = { ts: Date.now(), credits };
      creditsMem.set(id, rec);
      const db = await openCacheDB();
      if (!db || !db.objectStoreNames?.contains?.("credits")) return;
      await new Promise((resolve) => {
        try {
          const tx = db.transaction("credits", "readwrite");
          tx.objectStore("credits").put(rec, id);
          tx.oncomplete = () => resolve(undefined);
          tx.onerror = tx.onabort = () => resolve(undefined);
        } catch {
          resolve(undefined);
        }
      });
    },
  };

  return { cacheGet, cachePut, creditsCache };
}
