import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearInkAssetCaches,
  createAssetLruCache,
  deleteAssets,
  getAsset,
  listAllAssetIds,
  pruneUnusedAssets,
  putAsset,
  type CachedRenderableAsset,
} from './inkAssetDb';

describe('inkAssetDb & AssetLruCache', () => {
  beforeEach(() => {
    clearInkAssetCaches();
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
});
