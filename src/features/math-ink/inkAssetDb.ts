import {
  emitStorageWarning,
  estimateLocalStorageUsage,
  isQuotaExceededError,
  isSecurityStorageError,
  LOCAL_STORAGE_QUOTA_KB,
} from '@/utils/safeStorage';

/**
 * Tầng lưu trữ nhị phân nền trang PDF & ảnh dán bằng IndexedDB + bộ đệm đọc LRU trong RAM.
 * - Tuyệt đối không đưa base64 ảnh lớn vào localStorage.
 * - Tự động gọi `ImageBitmap.close()` / `URL.revokeObjectURL()` khi mục bị đẩy khỏi LRU cache.
 * - Tự reset `dbPromise` khi mở DB lỗi / `onblocked` / `onversionchange` / `onclose`.
 * - Gắn đủ `tx.oncomplete` / `tx.onerror` / `tx.onabort` và phát cảnh báo mềm khi đầy quota.
 * - Giới hạn trần RAM cứng cho `memoryFallbackStore` theo chiến lược LRU (tối đa 20 mục hoặc 32 MB).
 */

export const INK_ASSET_DB_NAME = 'learning-universe-ink-assets';
export const INK_ASSET_STORE_NAME = 'assets';
export const INK_ASSET_DB_VERSION = 1;
export const DEFAULT_LRU_MAX_ENTRIES = 10;
export const DEFAULT_MEMORY_FALLBACK_MAX_ENTRIES = 20;
export const DEFAULT_MEMORY_FALLBACK_MAX_BYTES = 32 * 1024 * 1024;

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

export interface MemoryFallbackStats {
  readonly entries: number;
  readonly bytes: number;
  readonly maxEntries: number;
  readonly maxBytes: number;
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
  } else if (typeof (entry.source as { close?: unknown }).close === 'function') {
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
let memoryFallbackBytes = 0;
let memoryFallbackMaxEntries = DEFAULT_MEMORY_FALLBACK_MAX_ENTRIES;
let memoryFallbackMaxBytes = DEFAULT_MEMORY_FALLBACK_MAX_BYTES;
let dbPromise: Promise<IDBDatabase | null> | null = null;
let openDbInstance: IDBDatabase | null = null;
let hasEmittedRamFallbackWarning = false;

function getRecordBlobBytes(record: InkAssetRecord): number {
  const size = record.blob?.size;
  return typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : 0;
}

function setMemoryFallbackRecord(record: InkAssetRecord): void {
  const existing = memoryFallbackStore.get(record.assetId);
  if (existing) {
    memoryFallbackBytes = Math.max(0, memoryFallbackBytes - getRecordBlobBytes(existing));
    memoryFallbackStore.delete(record.assetId);
  }

  memoryFallbackStore.set(record.assetId, record);
  memoryFallbackBytes += getRecordBlobBytes(record);

  while (
    memoryFallbackStore.size > memoryFallbackMaxEntries ||
    (memoryFallbackStore.size > 1 && memoryFallbackBytes > memoryFallbackMaxBytes)
  ) {
    const oldestKey = memoryFallbackStore.keys().next().value;
    if (oldestKey === undefined) break;
    const oldest = memoryFallbackStore.get(oldestKey);
    memoryFallbackStore.delete(oldestKey);
    if (oldest) {
      memoryFallbackBytes = Math.max(0, memoryFallbackBytes - getRecordBlobBytes(oldest));
    }
    renderableLruCache.delete(oldestKey);
  }
}

function getMemoryFallbackRecord(assetId: string): InkAssetRecord | null {
  const existing = memoryFallbackStore.get(assetId);
  if (!existing) return null;
  // Cập nhật mức độ sử dụng gần nhất (LRU)
  memoryFallbackStore.delete(assetId);
  memoryFallbackStore.set(assetId, existing);
  return existing;
}

function deleteMemoryFallbackRecord(assetId: string): void {
  const existing = memoryFallbackStore.get(assetId);
  if (!existing) return;
  memoryFallbackBytes = Math.max(0, memoryFallbackBytes - getRecordBlobBytes(existing));
  memoryFallbackStore.delete(assetId);
}

function emitIdbQuotaWarning(): void {
  const usage = estimateLocalStorageUsage();
  emitStorageWarning({
    reason: 'quota',
    key: INK_ASSET_DB_NAME,
    usedKB: usage.totalKB,
    quotaKB: LOCAL_STORAGE_QUOTA_KB,
    message:
      'Dung lượng bộ nhớ trình duyệt (IndexedDB) đã đầy, ảnh nền/PDF mới chỉ được giữ tạm trong RAM. Hãy xóa bớt trang cũ hoặc xuất bản sao lưu.',
  });
}

function emitRamFallbackWarningOnce(err?: unknown): void {
  if (isQuotaExceededError(err)) {
    emitIdbQuotaWarning();
    return;
  }
  if (hasEmittedRamFallbackWarning) return;
  hasEmittedRamFallbackWarning = true;
  const usage = estimateLocalStorageUsage();
  const isSecurity = isSecurityStorageError(err);
  emitStorageWarning({
    reason: isSecurity ? 'security' : 'unknown',
    key: INK_ASSET_DB_NAME,
    usedKB: usage.totalKB,
    quotaKB: LOCAL_STORAGE_QUOTA_KB,
    message:
      'Không thể ghi ảnh vào IndexedDB (trình duyệt chặn hoặc chế độ ẩn danh). Dữ liệu ảnh phiên này chỉ được lưu tạm trong RAM.',
  });
}

function makeAssetId(): string {
  return `asset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function openAssetDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  const pending = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      if (!db && dbPromise === pending) {
        dbPromise = null;
      }
      resolve(db);
    };

    try {
      const request = indexedDB.open(INK_ASSET_DB_NAME, INK_ASSET_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(INK_ASSET_STORE_NAME)) {
          db.createObjectStore(INK_ASSET_STORE_NAME, { keyPath: 'assetId' });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        openDbInstance = db;
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // Bỏ qua lỗi khi đóng kết nối cũ
          }
          if (openDbInstance === db) openDbInstance = null;
          if (dbPromise === pending) dbPromise = null;
        };
        db.onclose = () => {
          if (openDbInstance === db) openDbInstance = null;
          if (dbPromise === pending) dbPromise = null;
        };
        finish(db);
      };
      request.onerror = () => {
        emitRamFallbackWarningOnce(request.error);
        finish(null);
      };
      request.onblocked = () => {
        emitRamFallbackWarningOnce();
        finish(null);
      };
    } catch (err) {
      emitRamFallbackWarningOnce(err);
      finish(null);
    }
  });

  dbPromise = pending;
  return pending;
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

  setMemoryFallbackRecord(record);

  const db = await openAssetDb();
  if (!db) {
    emitRamFallbackWarningOnce();
    return assetId;
  }

  await new Promise<void>((resolve) => {
    let settled = false;
    let warned = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const reportError = (err: unknown) => {
      if (warned) return;
      warned = true;
      if (isQuotaExceededError(err)) {
        emitIdbQuotaWarning();
      } else {
        emitRamFallbackWarningOnce(err);
      }
    };

    try {
      const tx = db.transaction(INK_ASSET_STORE_NAME, 'readwrite');
      const req = tx.objectStore(INK_ASSET_STORE_NAME).put(record);
      req.onerror = () => {
        reportError(req.error ?? tx.error);
      };
      tx.oncomplete = () => done();
      tx.onerror = () => {
        reportError(tx.error ?? req.error);
        done();
      };
      tx.onabort = () => {
        reportError(tx.error ?? req.error);
        done();
      };
    } catch (err) {
      reportError(err);
      done();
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
      let settled = false;
      const done = (val: InkAssetRecord | null) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };

      try {
        const tx = db.transaction(INK_ASSET_STORE_NAME, 'readonly');
        const req = tx.objectStore(INK_ASSET_STORE_NAME).get(assetId);
        req.onsuccess = () => done((req.result as InkAssetRecord | undefined) ?? null);
        req.onerror = () => done(null);
        tx.onerror = () => done(null);
        tx.onabort = () => done(null);
      } catch {
        done(null);
      }
    });
    if (fromDb) return fromDb;
  }
  return getMemoryFallbackRecord(assetId);
}

/**
 * Liệt kê toàn bộ khóa `assetId` hiện có trong IndexedDB + bộ nhớ tạm.
 */
export async function listAllAssetIds(): Promise<string[]> {
  const keys = new Set<string>(memoryFallbackStore.keys());
  const db = await openAssetDb();
  if (db) {
    const dbKeys = await new Promise<string[]>((resolve) => {
      let settled = false;
      const done = (val: string[]) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };

      try {
        const tx = db.transaction(INK_ASSET_STORE_NAME, 'readonly');
        const req = tx.objectStore(INK_ASSET_STORE_NAME).getAllKeys();
        req.onsuccess = () =>
          done(Array.isArray(req.result) ? req.result.map((k) => String(k)) : []);
        req.onerror = () => done([]);
        tx.onerror = () => done([]);
        tx.onabort = () => done([]);
      } catch {
        done([]);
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
    deleteMemoryFallbackRecord(id);
    renderableLruCache.delete(id);
  }

  const db = await openAssetDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    try {
      const tx = db.transaction(INK_ASSET_STORE_NAME, 'readwrite');
      const store = tx.objectStore(INK_ASSET_STORE_NAME);
      for (const id of assetIds) {
        const req = store.delete(id);
        req.onerror = () => {
          // Để tx.onerror / tx.onabort quyết định kết thúc giao dịch sạch
        };
      }
      tx.oncomplete = () => done();
      tx.onerror = () => done();
      tx.onabort = () => done();
    } catch {
      done();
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

export function getMemoryFallbackStats(): MemoryFallbackStats {
  return {
    entries: memoryFallbackStore.size,
    bytes: memoryFallbackBytes,
    maxEntries: memoryFallbackMaxEntries,
    maxBytes: memoryFallbackMaxBytes,
  };
}

/**
 * Cho phép tùy chỉnh ngưỡng RAM fallback (chủ yếu phục vụ kiểm thử đơn vị).
 */
export function configureMemoryFallbackLimits(limits?: {
  readonly maxEntries?: number;
  readonly maxBytes?: number;
}): void {
  memoryFallbackMaxEntries =
    typeof limits?.maxEntries === 'number' &&
    Number.isFinite(limits.maxEntries) &&
    limits.maxEntries >= 1
      ? Math.floor(limits.maxEntries)
      : DEFAULT_MEMORY_FALLBACK_MAX_ENTRIES;
  memoryFallbackMaxBytes =
    typeof limits?.maxBytes === 'number' && Number.isFinite(limits.maxBytes) && limits.maxBytes >= 1
      ? Math.floor(limits.maxBytes)
      : DEFAULT_MEMORY_FALLBACK_MAX_BYTES;
}

export function clearInkAssetCaches(): void {
  renderableLruCache.clear();
  memoryFallbackStore.clear();
  memoryFallbackBytes = 0;
  memoryFallbackMaxEntries = DEFAULT_MEMORY_FALLBACK_MAX_ENTRIES;
  memoryFallbackMaxBytes = DEFAULT_MEMORY_FALLBACK_MAX_BYTES;
  hasEmittedRamFallbackWarning = false;
  if (openDbInstance) {
    try {
      openDbInstance.close();
    } catch {
      // Bỏ qua
    }
    openDbInstance = null;
  }
  dbPromise = null;
}
