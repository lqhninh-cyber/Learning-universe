import { describe, expect, it } from 'vitest';
import {
  duplicateStrokes,
  getSelectionBounds,
  isPointInsidePolygon,
  recolorStrokes,
  scaleStrokes,
  selectStrokesInLasso,
  translateStrokes,
} from './lassoEngine';
import type { InkStroke } from './types';

const SQUARE_LASSO = [
  { x: 100, y: 100 },
  { x: 200, y: 100 },
  { x: 200, y: 200 },
  { x: 100, y: 200 },
] as const;

function makeStroke(
  id: string,
  pts: readonly { x: number; y: number }[],
  color = '#111827',
): InkStroke {
  return {
    id,
    penKind: 'ballpoint',
    color,
    width: 2,
    opacity: 1,
    points: pts.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 })),
  };
}

describe('lassoEngine', () => {
  describe('hit-test đa giác & ngưỡng 60%', () => {
    it('nhận diện chính xác điểm trong / ngoài đa giác bằng Ray-Casting', () => {
      expect(isPointInsidePolygon(150, 150, SQUARE_LASSO)).toBe(true);
      expect(isPointInsidePolygon(50, 150, SQUARE_LASSO)).toBe(false);
      expect(isPointInsidePolygon(250, 250, SQUARE_LASSO)).toBe(false);
    });

    it('chọn nét khi >= 60% điểm nằm trong đa giác (và từ chối nếu < 60%)', () => {
      // 5 điểm: 3 điểm trong (60%), 2 điểm ngoài -> ĐƯỢC CHỌN
      const st60 = makeStroke('st-60', [
        { x: 110, y: 150 },
        { x: 140, y: 150 },
        { x: 170, y: 150 },
        { x: 220, y: 150 },
        { x: 250, y: 150 },
      ]);
      // 5 điểm: 2 điểm trong (40%), 3 điểm ngoài -> KHÔNG ĐƯỢC CHỌN
      const st40 = makeStroke('st-40', [
        { x: 120, y: 150 },
        { x: 150, y: 150 },
        { x: 220, y: 150 },
        { x: 240, y: 150 },
        { x: 260, y: 150 },
      ]);
      // Nét hoàn toàn ngoài AABB -> bị loại nhanh
      const stOut = makeStroke('st-out', [
        { x: 400, y: 400 },
        { x: 420, y: 410 },
        { x: 440, y: 420 },
        { x: 460, y: 430 },
      ]);

      const picked = selectStrokesInLasso([st60, st40, stOut], SQUARE_LASSO);
      expect(picked).toEqual(['st-60']);
    });

    it('yêu cầu toàn bộ điểm nằm trong vùng khoanh đối với nét ngắn (< 4 điểm)', () => {
      const shortAllIn = makeStroke('short-in', [
        { x: 120, y: 120 },
        { x: 150, y: 150 },
        { x: 180, y: 180 },
      ]);
      const shortPartial = makeStroke('short-partial', [
        { x: 120, y: 120 },
        { x: 150, y: 150 },
        { x: 230, y: 180 },
      ]);

      const picked = selectStrokesInLasso([shortAllIn, shortPartial], SQUARE_LASSO);
      expect(picked).toEqual(['short-in']);
    });
  });

  describe('các phép biến đổi bất biến (không làm biến đổi mảng gốc)', () => {
    const original = [
      makeStroke('s1', [
        { x: 10, y: 20 },
        { x: 50, y: 60 },
      ]),
      makeStroke('s2', [
        { x: 30, y: 40 },
        { x: 90, y: 100 },
      ]),
    ];

    it('getSelectionBounds tính đúng hộp bao tổng hợp', () => {
      const bbox = getSelectionBounds(original);
      expect(bbox).toEqual({
        minX: 10,
        minY: 20,
        maxX: 90,
        maxY: 100,
        width: 80,
        height: 80,
      });
    });

    it('translateStrokes dịch chuyển đúng và giữ nguyên dữ liệu gốc', () => {
      const moved = translateStrokes(original, 15, -5);
      expect(moved[0]!.points[0]).toMatchObject({ x: 25, y: 15 });
      expect(moved[1]!.points[1]).toMatchObject({ x: 105, y: 95 });
      // Mảng gốc không bị mutate
      expect(original[0]!.points[0]).toMatchObject({ x: 10, y: 20 });
    });

    it('scaleStrokes co giãn chính xác từ bbox cũ sang nextBbox và giữ nguyên bản gốc', () => {
      const bbox = getSelectionBounds(original)!;
      const nextBbox = {
        minX: 100,
        minY: 200,
        maxX: 260,
        maxY: 360,
        width: 160,
        height: 160,
      };
      const scaled = scaleStrokes(original, bbox, nextBbox);
      expect(scaled[0]!.points[0]).toMatchObject({ x: 100, y: 200 });
      expect(scaled[1]!.points[1]).toMatchObject({ x: 260, y: 360 });
      expect(scaled[0]!.points[1]).toMatchObject({ x: 180, y: 280 });
      // Mảng gốc không bị mutate
      expect(original[0]!.points[0]).toMatchObject({ x: 10, y: 20 });
    });

    it('recolorStrokes đổi màu mới mà không mutate mảng gốc', () => {
      const recolored = recolorStrokes(original, '#DC2626');
      expect(recolored.every((s) => s.color === '#DC2626')).toBe(true);
      expect(original.every((s) => s.color === '#111827')).toBe(true);
    });

    it('duplicateStrokes tạo bản sao có ID mới, dịch offset đúng và không mutate bản gốc', () => {
      const clones = duplicateStrokes(original, { x: 20, y: 30 }, (id, i) => `${id}-copy-${i}`);
      expect(clones).toHaveLength(2);
      expect(clones[0]!.id).toBe('s1-copy-0');
      expect(clones[1]!.id).toBe('s2-copy-1');
      expect(clones[0]!.points[0]).toMatchObject({ x: 30, y: 50 });
      expect(original[0]!.id).toBe('s1');
      expect(original[0]!.points[0]).toMatchObject({ x: 10, y: 20 });
    });
  });
});
