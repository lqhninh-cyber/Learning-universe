/**
 * Tầng lưu trữ nhị phân nền trang PDF & ảnh dán bằng IndexedDB + bộ đệm đọc LRU trong RAM.
 * - Tuyệt đối không đưa base64 ảnh lớn vào localStorage.
 * - Tự động gọi `ImageBitmap.close()` / `URL.revokeObjectURL()` khi mục bị đẩy khỏi LRU cache.
 */

export const INK_ASSET_DB_NAME = 'learning-universe-ink-assets';
export const INK_ASSET_STORE_NAME = 'assets';
export const INK_ASSET_DB_VERSION = 1;
export const DEFAULT_LRU_MAX_ENTRIES = 10;

export interface InkAssetMetadata {
  readonly width: number;
  readonly height: number;
  readonly mimeType: string;
  readonly createdAt?: number;
}

export interface InkAssetRecord {
  readonly assetId: string;
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
  readonly mimeType: string;
  readonly createdAt: number;
}

export interface CachedRenderableAsset {
  readonly assetId: string;
  readonly source: ImageBitmap | HTMLImageElement;
  readonly width: number;
  readonly height: number;
  readonly objectUrl?: string;
}

export interface AssetLruCache {
  readonly maxEntries: number;
  get: (assetId: string) => CachedRenderableAsset | null;
  set: (assetId: string, entry: CachedRenderableAsset) => void;
  delete: (assetId: string) => void;
  clear: () => void;
  size: () => number;
  keys: () => string[];
}

function disposeCachedEntry(entry: CachedRenderableAsset): void {
  if (
    typeof ImageBitmap !== 'undefined' &&
    entry.source instanceof ImageBitmap &&
    typeof entry.source.close === 'function'
  ) {
    try {
      entry.source.close();
    } catch {
      // Bỏ qua nếu bitmap đã đóng
    }
  } else if (
    typeof (entry.source as { close?: unknown }).close === 'function'
  ) {
    try {
      (entry.source as { close: () => void }).close();
    } catch {
      // Bỏ qua
    }
  }

  if (entry.objectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    try {
      URL.revokeObjectURL(entry.objectUrl);
    } catch {
      // Bỏ qua
    }
  }
}

/**
 * Tạo bộ đệm LRU trong RAM (mặc định tối đa 10 trang) tự giải phóng GPU/ObjectURL khi đầy.
 */
export function createAssetLruCache(maxEntries = DEFAULT_LRU_MAX_ENTRIES): AssetLruCache {
  const safeMax = Math.max(1, maxEntries);
  const map = new Map<string, CachedRenderableAsset>();

  return {
    maxEntries: safeMax,
    get(assetId: string): CachedRenderableAsset | null {
      const existing = map.get(assetId);
      if (!existing) return null;
      // Đưa về cuối Map để đánh dấu vừa sử dụng gần nhất
      map.delete(assetId);
      map.set(assetId, existing);
      return existing;
    },
    set(assetId: string, entry: CachedRenderableAsset): void {
      const prev = map.get(assetId);
      if (prev && prev !== entry) {
        disposeCachedEntry(prev);
        map.delete(assetId);
      }
      map.set(assetId, entry);
      while (map.size > safeMax) {
        const oldestKey = map.keys().next().value;
        if (oldestKey === undefined) break;
        const oldest = map.get(oldestKey);
        map.delete(oldestKey);
        if (oldest) disposeCachedEntry(oldest);
      }
    },
    delete(assetId: string): void {
      const prev = map.get(assetId);
      if (prev) {
        disposeCachedEntry(prev);
        map.delete(assetId);
      }
    },
    clear(): void {
      map.forEach((entry) => disposeCachedEntry(entry));
      map.clear();
    },
    size(): number {
      return map.size;
    },
    keys(): string[] {
      return Array.from(map.keys());
    },
  };
}

const memoryFallbackStore = new Map<string, InkAssetRecord>();
const renderableLruCache = createAssetLruCache(DEFAULT_LRU_MAX_ENTRIES);
let dbPromise: Promise<IDBDatabase | null> | null = null;

function makeAssetId(): string {
  return `asset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function openAssetDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = indexedDB.open(INK_ASSET_DB_NAME, INK_ASSET_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(INK_ASSET_STORE_NAME)) {
          db.createObjectStore(INK_ASSET_STORE_NAME, { keyPath: 'assetId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

/**
 * Lưu một ảnh/trang PDF dạng `Blob` vào IndexedDB và trả về `assetId`.
 */
export async function putAsset(blob: Blob, meta: InkAssetMetadata): Promise<string> {
  const assetId = makeAssetId();
  const record: InkAssetRecord = {
    assetId,
    blob,
    width: meta.width,
    height: meta.height,
    mimeType: meta.mimeType || blob.type || 'image/webp',
    createdAt: meta.createdAt ?? Date.now(),
  };

  memoryFallbackStore.set(assetId, record);

  const db = await openAssetDb();
  if (!db) return assetId;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(INK_ASSET_STORE_NAME, 'readwrite');
      tx.objectStore(INK_ASSET_STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  return assetId;
}

/**
 * Đọc bản ghi nhị phân `InkAssetRecord` theo `assetId` từ IndexedDB (fallback RAM).
 */
export async function getAsset(assetId: string): Promise<InkAssetRecord | null> {
  if (!assetId) return null;
  const db = await openAssetDb();
  if (db) {
    const fromDb = await new Promise<InkAssetRecord | null>((resolve) => {
      try {
        const tx = db.transaction(INK_ASSET_STORE_NAME, 'readonly');
        const req = tx.objectStore(INK_ASSET_STORE_NAME).get(assetId);
        req.onsuccess = () => resolve((req.result as InkAssetRecord | undefined) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (fromDb) return fromDb;
  }
  return memoryFallbackStore.get(assetId) ?? null;
}

/**
 * Liệt kê toàn bộ khóa `assetId` hiện có trong IndexedDB + bộ nhớ tạm.
 */
export async function listAllAssetIds(): Promise<string[]> {
  const keys = new Set<string>(memoryFallbackStore.keys());
  const db = await openAssetDb();
  if (db) {
    const dbKeys = await new Promise<string[]>((resolve) => {
      try {
        const tx = db.transaction(INK_ASSET_STORE_NAME, 'readonly');
        const req = tx.objectStore(INK_ASSET_STORE_NAME).getAllKeys();
        req.onsuccess = () =>
          resolve(
            Array.isArray(req.result) ? req.result.map((k) => String(k)) : [],
          );
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
    for (const k of dbKeys) keys.add(k);
  }
  return Array.from(keys);
}

/**
 * Xóa một danh sách `assetIds` khỏi IndexedDB, bộ nhớ tạm và LRU cache.
 */
export async function deleteAssets(assetIds: readonly string[]): Promise<void> {
  if (assetIds.length === 0) return;
  for (const id of assetIds) {
    memoryFallbackStore.delete(id);
    renderableLruCache.delete(id);
  }

  const db = await openAssetDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(INK_ASSET_STORE_NAME, 'readwrite');
      const store = tx.objectStore(INK_ASSET_STORE_NAME);
      for (const id of assetIds) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Dọn sạch các `assetId` mồ côi không còn nằm trong tập `activeIds`. Trả về số lượng đã xóa.
 */
export async function pruneUnusedAssets(activeIds: ReadonlySet<string>): Promise<number> {
  const allIds = await listAllAssetIds();
  const stale = allIds.filter((id) => !activeIds.has(id));
  if (stale.length === 0) return 0;
  await deleteAssets(stale);
  return stale.length;
}

/**
 * Tải `ImageBitmap` (hoặc fallback `HTMLImageElement`) có bộ đệm LRU tối đa 10 trang.
 */
export async function loadRenderableAsset(assetId: string): Promise<CachedRenderableAsset | null> {
  const cached = renderableLruCache.get(assetId);
  if (cached) return cached;

  const record = await getAsset(assetId);
  if (!record) return null;

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(record.blob);
      const entry: CachedRenderableAsset = {
        assetId,
        source: bitmap,
        width: record.width || bitmap.width,
        height: record.height || bitmap.height,
      };
      renderableLruCache.set(assetId, entry);
      return entry;
    } catch {
      // Fallback sang HTMLImageElement bên dưới
    }
  }

  if (typeof Image === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return null;
  }

  const objectUrl = URL.createObjectURL(record.blob);
  const img = await new Promise<HTMLImageElement | null>((resolve) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    el.src = objectUrl;
  });

  if (!img) return null;

  const entry: CachedRenderableAsset = {
    assetId,
    source: img,
    width: record.width || img.naturalWidth,
    height: record.height || img.naturalHeight,
    objectUrl,
  };
  renderableLruCache.set(assetId, entry);
  return entry;
}

export function getCachedRenderableAssetSync(assetId: string): CachedRenderableAsset | null {
  return renderableLruCache.get(assetId);
}

export function clearInkAssetCaches(): void {
  renderableLruCache.clear();
  memoryFallbackStore.clear();
  dbPromise = null;
}
