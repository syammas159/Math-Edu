import type { AppData } from '../types/ludoEdu';

const DB_NAME = 'MathEdu_Storage';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const RECORD_KEY = 'main_data';

export interface SaveStorageResult {
  ok: boolean;
  engine: 'indexeddb' | 'localstorage' | 'none';
  isQuotaExceeded?: boolean;
  errorMessage?: string;
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: string }).name || '';
  const message = (err as { message?: string }).message || '';
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    /quota|storage.*full|space/i.test(message)
  );
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
      reject(new Error('IndexedDB tidak tersedia di browser atau perangkat ini.'));
      return;
    }

    let request: IDBOpenDBRequest;
    try {
      request = window.indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(err);
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error || new Error('Gagal membuka penyimpanan IndexedDB.'));
    };

    request.onblocked = () => {
      reject(new Error('Penyimpanan sedang digunakan oleh jendela aplikasi lain.'));
    };
  });
}

export async function readAppDataFromIndexedDB(): Promise<unknown | null> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    return await new Promise<unknown | null>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);

      req.onsuccess = () => {
        resolve(req.result ?? null);
      };
      req.onerror = () => {
        reject(req.error || new Error('Gagal membaca data dari IndexedDB.'));
      };
    });
  } catch {
    return null;
  } finally {
    if (db) {
      try {
        db.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}

export async function writeAppDataToIndexedDB(
  data: AppData
): Promise<SaveStorageResult> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, RECORD_KEY);

      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        reject(tx.error || req.error || new Error('Gagal menyimpan data ke IndexedDB.'));
      };
      tx.onabort = () => {
        reject(tx.error || req.error || new Error('Penyimpanan data dibatalkan.'));
      };
    });

    return { ok: true, engine: 'indexeddb' };
  } catch (err) {
    const quota = isQuotaError(err);
    const detail = err instanceof Error ? err.message : String(err || '');
    return {
      ok: false,
      engine: 'indexeddb',
      isQuotaExceeded: quota,
      errorMessage: quota
        ? 'Ruang penyimpanan perangkat penuh. Hapus beberapa gambar berukuran besar atau lakukan Pencadangan (.json) terlebih dahulu.'
        : detail || 'Gagal menyimpan data ke penyimpanan perangkat.',
    };
  } finally {
    if (db) {
      try {
        db.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}

export function writeAppDataToLocalStorageFallback(
  storageKey: string,
  data: AppData
): SaveStorageResult {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    return { ok: true, engine: 'localstorage' };
  } catch (err) {
    const quota = isQuotaError(err);
    return {
      ok: false,
      engine: 'none',
      isQuotaExceeded: quota,
      errorMessage: quota
        ? 'Penyimpanan penuh (batas ~5 MB). Browser tidak mendukung penyimpanan besar (IndexedDB) pada mode ini, sehingga data terbaru gagal disimpan permanen.'
        : 'Data gagal disimpan permanen. Kemungkinan browser sedang dalam mode privat atau membatasi penyimpanan lokal.',
    };
  }
}
