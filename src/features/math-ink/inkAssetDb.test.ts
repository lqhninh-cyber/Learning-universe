import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onStorageWarning, type StorageWarningEvent } from '@/utils/safeStorage';
import {
  clearInkAssetCaches,
  configureMemoryFallbackLimits,
  createAssetLruCache,
  DEFAULT_MEMORY_FALLBACK_MAX_BYTES,
  DEFAULT_MEMORY_FALLBACK_MAX_ENTRIES,
  deleteAssets,
  getAsset,
  getMemoryFallbackStats,
  listAllAssetIds,
  pruneUnusedAssets,
  putAsset,
  type CachedRenderableAsset,
} from './inkAssetDb';

function makeMockIdb(openImpl: (name: string, version?: number) => IDBOpenDBRequest) {
  return {
    open: vi.fn(openImpl),
  } as unknown as IDBFactory;
}

describe('inkAssetDb & AssetLruCache', () => {
  beforeEach(() => {
    clearInkAssetCaches();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    clearInkAssetCaches();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('LRU cache giới hạn số trang trong RAM và tự giải phóng bitmap.close() + URL.revokeObjectURL() khi đầy', () => {
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const closeFns = [vi.fn(), vi.fn(), vi.fn(), vi.fn()];

    const makeEntry = (id: string, idx: number): CachedRenderableAsset => ({
      assetId: id,
      source: { close: closeFns[idx]! } as unknown as ImageBitmap,
      width: 960,
      height: 1358,
      objectUrl: `blob:mock-${id}`,
    });

    const cache = createAssetLruCache(3);
    cache.set('a1', makeEntry('a1', 0));
    cache.set('a2', makeEntry('a2', 1));
    cache.set('a3', makeEntry('a3', 2));
    expect(cache.size()).toBe(3);

    // Đọc 'a1' để đẩy nó lên mới nhất -> 'a2' trở thành mục cũ nhất
    expect(cache.get('a1')?.assetId).toBe('a1');

    // Thêm 'a4' -> phải đẩy 'a2' ra khỏi cache và gọi close() + revokeObjectURL()
    cache.set('a4', makeEntry('a4', 3));
    expect(cache.size()).toBe(3);
    expect(cache.keys()).toEqual(['a3', 'a1', 'a4']);
    expect(closeFns[1]).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-a2');
    expect(closeFns[0]).not.toHaveBeenCalled();

    cache.clear();
    expect(cache.size()).toBe(0);
    expect(closeFns[0]).toHaveBeenCalledTimes(1);
    revokeSpy.mockRestore();
  });

  it('lưu, đọc, xóa và pruneUnusedAssets dọn sạch asset mồ côi', async () => {
    const blob1 = new Blob(['page-1-webp'], { type: 'image/webp' });
    const blob2 = new Blob(['page-2-webp'], { type: 'image/webp' });
    const blob3 = new Blob(['page-3-webp'], { type: 'image/webp' });

    const id1 = await putAsset(blob1, { width: 960, height: 1358, mimeType: 'image/webp' });
    const id2 = await putAsset(blob2, { width: 960, height: 1358, mimeType: 'image/webp' });
    const id3 = await putAsset(blob3, { width: 960, height: 1358, mimeType: 'image/webp' });

    const rec1 = await getAsset(id1);
    expect(rec1).not.toBeNull();
    expect(rec1!.width).toBe(960);
    expect(rec1!.mimeType).toBe('image/webp');

    // Chỉ giữ lại id1 -> pruneUnusedAssets phải xóa id2 và id3
    const prunedCount = await pruneUnusedAssets(new Set([id1]));
    expect(prunedCount).toBe(2);
    expect(await listAllAssetIds()).toEqual([id1]);
    expect(await getAsset(id2)).toBeNull();
    expect(await getAsset(id3)).toBeNull();

    await deleteAssets([id1]);
    expect(await getAsset(id1)).toBeNull();
  });

  it('reset dbPromise khi mở DB thất bại (onerror) hoặc bị chặn (onblocked) để lần sau mở lại được', async () => {
    const warnings: StorageWarningEvent[] = [];
    const unsub = onStorageWarning((ev) => warnings.push(ev));

    let attempt = 0;
    const closeSpy = vi.fn();
    const capturedDbRef: { current: IDBDatabase | null } = { current: null };

    const fakeIdb = makeMockIdb(() => {
      attempt += 1;
      const req = {} as {
        result: IDBDatabase;
        error: DOMException | null;
        onupgradeneeded: (() => void) | null;
        onsuccess: (() => void) | null;
        onerror: (() => void) | null;
        onblocked: (() => void) | null;
      };

      queueMicrotask(() => {
        if (attempt === 1) {
          req.error = Object.assign(new Error('Open failed'), {
            name: 'SecurityError',
          }) as unknown as DOMException;
          req.onerror?.();
        } else if (attempt === 2) {
          req.onblocked?.();
        } else {
          const fakeDb: Partial<IDBDatabase> = {
            close: closeSpy,
            transaction: () => {
              const tx = {
                error: null,
                oncomplete: null as (() => void) | null,
                onerror: null as (() => void) | null,
                onabort: null as (() => void) | null,
                objectStore: () => ({
                  get: () => {
                    const getReq = {
                      result: undefined,
                      onsuccess: null as (() => void) | null,
                      onerror: null as (() => void) | null,
                    };
                    queueMicrotask(() => getReq.onsuccess?.());
                    return getReq;
                  },
                }),
              };
              return tx as unknown as IDBTransaction;
            },
          };
          capturedDbRef.current = fakeDb as IDBDatabase;
          req.result = fakeDb as IDBDatabase;
          req.onsuccess?.();
        }
      });

      return req as unknown as IDBOpenDBRequest;
    });

    vi.stubGlobal('indexedDB', fakeIdb);

    try {
      // Lần 1: onerror -> reset dbPromise, phát cảnh báo fallback RAM (chống spam -> 1 lần)
      expect(await getAsset('missing-1')).toBeNull();
      // Lần 2: onblocked -> vẫn thử mở lại được (không kẹt Promise cũ) và reset dbPromise
      expect(await getAsset('missing-2')).toBeNull();
      // Lần 3: onsuccess -> mở kết nối thành công
      expect(await getAsset('missing-3')).toBeNull();
      expect(fakeIdb.open).toHaveBeenCalledTimes(3);
      expect(warnings).toHaveLength(1);
      expect(warnings[0]?.reason).toBe('security');

      // Khi tab khác nâng version (onversionchange) -> đóng kết nối cũ và reset dbPromise
      capturedDbRef.current?.onversionchange?.({} as IDBVersionChangeEvent);
      expect(closeSpy).toHaveBeenCalledTimes(1);

      // Lần gọi tiếp theo mở lại kết nối mới (lần thứ 4)
      expect(await getAsset('missing-4')).toBeNull();
      expect(fakeIdb.open).toHaveBeenCalledTimes(4);
    } finally {
      unsub();
    }
  });

  it('tx.onabort không treo Promise và QuotaExceededError kích hoạt emitStorageWarning', async () => {
    const warnings: StorageWarningEvent[] = [];
    const unsub = onStorageWarning((ev) => warnings.push(ev));

    const quotaErr = Object.assign(new Error('Disk full'), {
      name: 'QuotaExceededError',
      code: 22,
    }) as unknown as DOMException;

    const fakeDb: Partial<IDBDatabase> = {
      close: vi.fn(),
      transaction: (_storeName, mode) => {
        const tx = {
          error: mode === 'readwrite' ? quotaErr : null,
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onabort: null as (() => void) | null,
          objectStore: () => ({
            put: () => {
              const putReq = {
                error: quotaErr,
                onerror: null as (() => void) | null,
              };
              queueMicrotask(() => {
                putReq.onerror?.();
                tx.onabort?.();
              });
              return putReq;
            },
            get: () => {
              const getReq = {
                result: undefined,
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
              };
              // Giả lập transaction bị abort mà không bắn req.onsuccess/req.onerror
              queueMicrotask(() => tx.onabort?.());
              return getReq;
            },
            getAllKeys: () => {
              const keysReq = {
                result: [],
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
              };
              queueMicrotask(() => tx.onabort?.());
              return keysReq;
            },
            delete: () => {
              const delReq = {
                onerror: null as (() => void) | null,
              };
              queueMicrotask(() => tx.onabort?.());
              return delReq;
            },
          }),
        };
        return tx as unknown as IDBTransaction;
      },
    };

    const fakeIdb = makeMockIdb(() => {
      const req = {
        result: fakeDb as IDBDatabase,
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
        onblocked: null as (() => void) | null,
        onupgradeneeded: null as (() => void) | null,
      };
      queueMicrotask(() => req.onsuccess?.());
      return req as unknown as IDBOpenDBRequest;
    });

    vi.stubGlobal('indexedDB', fakeIdb);

    try {
      const id = await putAsset(new Blob(['img-data'], { type: 'image/webp' }), {
        width: 800,
        height: 600,
        mimeType: 'image/webp',
      });

      // QuotaExceededError chỉ phát 1 cảnh báo duy nhất (không nhân đôi req.onerror + tx.onabort)
      expect(warnings).toHaveLength(1);
      expect(warnings[0]?.reason).toBe('quota');
      expect(warnings[0]?.message).toContain('IndexedDB');

      // getAsset, listAllAssetIds, deleteAssets đều settle sạch dù tx.onabort bắn ra
      const fallbackRecord = await getAsset(id);
      expect(fallbackRecord?.assetId).toBe(id);
      expect(await listAllAssetIds()).toContain(id);
      await deleteAssets([id]);
      expect(await getAsset(id)).toBeNull();
    } finally {
      unsub();
    }
  });

  it('memoryFallbackStore tự đẩy mục cũ theo LRU khi vượt trần số lượng hoặc trần byte và chống spam cảnh báo', async () => {
    expect(getMemoryFallbackStats().maxEntries).toBe(DEFAULT_MEMORY_FALLBACK_MAX_ENTRIES);
    expect(getMemoryFallbackStats().maxBytes).toBe(DEFAULT_MEMORY_FALLBACK_MAX_BYTES);

    const warnings: StorageWarningEvent[] = [];
    const unsub = onStorageWarning((ev) => warnings.push(ev));

    try {
      // 1. Kiểm tra trần số lượng mục (maxEntries = 3)
      configureMemoryFallbackLimits({ maxEntries: 3, maxBytes: 1024 * 1024 });
      const id1 = await putAsset(new Blob(['aaaa']), {
        width: 10,
        height: 10,
        mimeType: 'image/webp',
      });
      const id2 = await putAsset(new Blob(['bbbb']), {
        width: 10,
        height: 10,
        mimeType: 'image/webp',
      });
      const id3 = await putAsset(new Blob(['cccc']), {
        width: 10,
        height: 10,
        mimeType: 'image/webp',
      });

      // Đọc id1 để làm mới LRU -> id2 trở thành mục cũ nhất
      expect((await getAsset(id1))?.assetId).toBe(id1);

      const id4 = await putAsset(new Blob(['dddd']), {
        width: 10,
        height: 10,
        mimeType: 'image/webp',
      });
      expect(getMemoryFallbackStats().entries).toBe(3);
      expect(await getAsset(id2)).toBeNull();
      expect((await getAsset(id1))?.assetId).toBe(id1);
      expect((await getAsset(id3))?.assetId).toBe(id3);
      expect((await getAsset(id4))?.assetId).toBe(id4);

      // Chống spam: nhiều lần rơi sang RAM fallback chỉ phát đúng 1 cảnh báo trong phiên
      expect(warnings).toHaveLength(1);

      // 2. Kiểm tra trần dung lượng byte (maxBytes = 100 bytes)
      clearInkAssetCaches();
      configureMemoryFallbackLimits({ maxEntries: 20, maxBytes: 100 });
      const b1 = await putAsset(new Blob(['x'.repeat(45)]), {
        width: 10,
        height: 10,
        mimeType: 'image/webp',
      });
      const b2 = await putAsset(new Blob(['y'.repeat(45)]), {
        width: 10,
        height: 10,
        mimeType: 'image/webp',
      });
      expect(getMemoryFallbackStats().bytes).toBe(90);

      // Chèn thêm 45 bytes -> vượt 100 bytes -> phải đẩy b1 ra để tổng còn 90 bytes
      const b3 = await putAsset(new Blob(['z'.repeat(45)]), {
        width: 10,
        height: 10,
        mimeType: 'image/webp',
      });
      expect(getMemoryFallbackStats().entries).toBe(2);
      expect(getMemoryFallbackStats().bytes).toBe(90);
      expect(await getAsset(b1)).toBeNull();
      expect((await getAsset(b2))?.assetId).toBe(b2);
      expect((await getAsset(b3))?.assetId).toBe(b3);
    } finally {
      unsub();
    }
  });
});
