import type { StagedProduct, StoredBatch } from "./etsy/types";

const DATABASE_NAME = "etsy-bulk-uploader";
const DATABASE_VERSION = 1;
const BATCH_STORE = "batches";
const IMAGE_STORE = "images";

type StoredImage = {
  name: string;
  file: File;
};

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is unavailable in this browser."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(BATCH_STORE)) {
        database.createObjectStore(BATCH_STORE, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(IMAGE_STORE)) {
        database.createObjectStore(IMAGE_STORE, { keyPath: "name" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open IndexedDB."));
  });
}

function completeTransaction(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction failed."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction was aborted."));
  });
}

export async function saveProducts(products: StagedProduct[]): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(BATCH_STORE, "readwrite");
  transaction.objectStore(BATCH_STORE).put({
    id: "active",
    products,
    updatedAt: new Date().toISOString(),
  } satisfies StoredBatch);
  await completeTransaction(transaction);
  database.close();
}

export async function loadProducts(): Promise<StagedProduct[]> {
  const database = await openDatabase();
  const transaction = database.transaction(BATCH_STORE, "readonly");
  const request = transaction.objectStore(BATCH_STORE).get("active");
  const result = await new Promise<StoredBatch | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as StoredBatch | undefined);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not load the saved batch."));
  });
  await completeTransaction(transaction);
  database.close();
  return result?.products ?? [];
}

export async function saveImageFiles(files: File[]): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(IMAGE_STORE, "readwrite");
  const store = transaction.objectStore(IMAGE_STORE);
  files.forEach((file) => store.put({ name: file.name, file } satisfies StoredImage));
  await completeTransaction(transaction);
  database.close();
}

export async function loadImageFiles(): Promise<File[]> {
  const database = await openDatabase();
  const transaction = database.transaction(IMAGE_STORE, "readonly");
  const request = transaction.objectStore(IMAGE_STORE).getAll();
  const files = await new Promise<StoredImage[]>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as StoredImage[]);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not load saved local images."));
  });
  await completeTransaction(transaction);
  database.close();
  return files.map((image) => image.file);
}

export async function clearLocalSession(): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction([BATCH_STORE, IMAGE_STORE], "readwrite");
  transaction.objectStore(BATCH_STORE).clear();
  transaction.objectStore(IMAGE_STORE).clear();
  await completeTransaction(transaction);
  database.close();
}

export function readPreference<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : (JSON.parse(value) as T);
  } catch {
    return fallback;
  }
}

export function writePreference<T>(key: string, value: T): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}
