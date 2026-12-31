import { describe, expect, it } from 'vitest';
import {
  buildVariableWidthOutline,
  createAdaptiveStrokeFilterState,
  doesEraserSegmentHitStroke,
  extractCoalescedCanvasPoints,
  filterStrokePoints,
  findStrokesHitByEraserSegment,
  pushAdaptiveStrokePoint,
} from './strokeEngine';
import type { InkPoint, InkStroke } from './types';

describe('strokeEngine', () => {
  describe('extractCoalescedCanvasPoints', () => {
    it('trích xuất toàn bộ mẫu phần cứng 120–240 Hz từ getCoalescedEvents và quy đổi sang tọa độ trang', () => {
      const rect = { left: 100, top: 50, width: 480, height: 679 };
      const event = {
        clientX: 220,
        clientY: 150,
        pressure: 0.7,
        timeStamp: 1012,
        getCoalescedEvents: () => [
          { clientX: 148, clientY: 117.9, pressure: 0.4, timeStamp: 1004 },
          { clientX: 196, clientY: 185.8, pressure: 0.65, timeStamp: 1008 },
          { clientX: 220, clientY: 150, pressure: 0.7, timeStamp: 1012 },
        ],
      };

      const pts = extractCoalescedCanvasPoints(event, rect, 960, 1358);
      expect(pts).toHaveLength(3);
      expect(pts[0]!.x).toBeCloseTo(96, 1);
      expect(pts[0]!.y).toBeCloseTo(135.8, 1);
      expect(pts[0]!.pressure).toBeCloseTo(0.4, 3);
      expect(pts[0]!.timestamp).toBe(1004);
      expect(pts[2]!.timestamp).toBe(1012);
    });

    it('tự fallback về [event] khi trình duyệt không hỗ trợ getCoalescedEvents', () => {
      const rect = { left: 0, top: 0, width: 960, height: 1358 };
      const pts = extractCoalescedCanvasPoints(
        { clientX: 120, clientY: 240, pressure: 0.5, timeStamp: 500 },
        rect,
        960,
        1358,
      );
      expect(pts).toHaveLength(1);
      expect(pts[0]!.x).toBeCloseTo(120, 6);
      expect(pts[0]!.y).toBeCloseTo(240, 6);
      expect(pts[0]!.timestamp).toBe(500);
    });
  });

  describe('adaptive velocity filter & deduplication', () => {
    it('loại bỏ hoàn toàn điểm trùng có khoảng cách < 0.5px', () => {
      const raw: InkPoint[] = [
        { x: 10, y: 10, pressure: 0.6, timestamp: 0 },
        { x: 10.2, y: 10.1, pressure: 0.6, timestamp: 4 },
        { x: 10.3, y: 10.2, pressure: 0.6, timestamp: 8 },
        { x: 18, y: 10, pressure: 0.6, timestamp: 16 },
      ];
      const filtered = filterStrokePoints(raw, { pointerType: 'pen', streamline: 0.6 });
      expect(filtered.length).toBe(2);
      expect(filtered[0]!.x).toBe(10);
      expect(filtered[1]!.x).toBeGreaterThan(10.5);
    });

    it('làm mượt mạnh hơn ở vận tốc thấp (< 0.25 px/ms) và giảm trễ sát 0 ở vận tốc cao (> 1.5 px/ms)', () => {
      // Vận tốc thấp: ~0.125 px/ms (2px / 16ms) kèm rung ngang ±2px
      const slowRaw: InkPoint[] = [];
      for (let i = 0; i <= 12; i += 1) {
        slowRaw.push({
          x: 100 + i * 2,
          y: 100 + (i % 2 === 0 ? 1.8 : -1.8),
          timestamp: i * 16,
        });
      }
      const slowFiltered = filterStrokePoints(slowRaw, {
        streamline: 0.72,
        pointerType: 'mouse',
      });
      const rawMaxYDev = Math.max(...slowRaw.map((p) => Math.abs(p.y - 100)));
      const filteredMaxYDev = Math.max(...slowFiltered.slice(1).map((p) => Math.abs(p.y - 100)));
      expect(filteredMaxYDev).toBeLessThan(rawMaxYDev * 0.75);

      // Vận tốc cao: 3 px/ms (48px / 16ms) -> độ bám sát đầu bút gần như không trễ
      const fastState = createAdaptiveStrokeFilterState();
      pushAdaptiveStrokePoint(fastState, { x: 0, y: 0, timestamp: 0 }, { streamline: 0.72 });
      pushAdaptiveStrokePoint(fastState, { x: 48, y: 0, timestamp: 16 }, { streamline: 0.72 });
      const fastPt = pushAdaptiveStrokePoint(
        fastState,
        { x: 96, y: 0, timestamp: 32 },
        { streamline: 0.72 },
      );
      expect(fastPt).not.toBeNull();
      // Trễ phải rất nhỏ (< 4px trên bước nhảy 48px)
      expect(96 - fastPt!.x).toBeLessThan(4);
    });
  });

  describe('buildVariableWidthOutline', () => {
    it('sinh đa giác viền thanh–đậm phản hồi rõ theo lực nhấn bút cảm ứng và vuốt thon hai đầu', () => {
      const penPoints: InkPoint[] = [
        { x: 0, y: 50, pressure: 0.2, timestamp: 0 },
        { x: 30, y: 50, pressure: 0.45, timestamp: 8 },
        { x: 60, y: 50, pressure: 0.95, timestamp: 16 },
        { x: 90, y: 50, pressure: 0.95, timestamp: 24 },
        { x: 120, y: 50, pressure: 0.25, timestamp: 32 },
      ];
      const outline = buildVariableWidthOutline(penPoints, {
        width: 4,
        pointerType: 'pen',
        streamline: 0.2,
      });
      expect(outline).not.toBeNull();
      expect(outline!.left.length).toBeGreaterThan(10);
      expect(outline!.right.length).toBe(outline!.left.length);
      expect(outline!.polygon.length).toBeGreaterThan(outline!.left.length * 2);

      const widthAt = (idx: number) =>
        Math.hypot(
          outline!.left[idx]!.x - outline!.right[idx]!.x,
          outline!.left[idx]!.y - outline!.right[idx]!.y,
        );

      const startW = widthAt(0);
      const midW = widthAt(Math.floor(outline!.left.length / 2));
      const endW = widthAt(outline!.left.length - 1);

      expect(midW).toBeGreaterThan(startW * 1.6);
      expect(midW).toBeGreaterThan(endW * 1.8);
    });

    it('tương thích ngược 100% với nét vẽ cũ không có pressure và không có timestamp', () => {
      const legacyPoints: InkPoint[] = [
        { x: 10, y: 20 },
        { x: 30, y: 25 },
        { x: 55, y: 38 },
        { x: 85, y: 42 },
      ];
      const outline = buildVariableWidthOutline(legacyPoints, { width: 3 });
      expect(outline).not.toBeNull();
      expect(outline!.polygon.length).toBeGreaterThan(10);
      for (const pt of outline!.polygon) {
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
      }
    });
  });

  describe('Stroke Eraser hit-test', () => {
    const strokeHorizontal: InkStroke = {
      id: 'st-h',
      penKind: 'ballpoint',
      color: '#111827',
      width: 4,
      opacity: 1,
      points: [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ],
    };

    const strokeFar: InkStroke = {
      id: 'st-far',
      penKind: 'ballpoint',
      color: '#111827',
      width: 4,
      opacity: 1,
      points: [
        { x: 500, y: 500 },
        { x: 600, y: 520 },
      ],
    };

    it('bắt trúng nét khi đoạn tẩy quẹt cắt ngang ngay cả khi 2 đầu đoạn tẩy nằm xa nét', () => {
      expect(
        doesEraserSegmentHitStroke(strokeHorizontal, { x: 150, y: 40 }, { x: 150, y: 160 }, 8),
      ).toBe(true);
    });

    it('tuân thủ chính xác ngưỡng khoảng cách <= eraserRadius + strokeWidth / 2 và lọc nhanh AABB', () => {
      // strokeWidth/2 = 2, eraserRadius = 10 => threshold = 12
      expect(
        doesEraserSegmentHitStroke(
          strokeHorizontal,
          { x: 120, y: 111.5 },
          { x: 180, y: 111.5 },
          10,
        ),
      ).toBe(true);
      expect(
        doesEraserSegmentHitStroke(strokeHorizontal, { x: 120, y: 113 }, { x: 180, y: 113 }, 10),
      ).toBe(false);

      const hits = findStrokesHitByEraserSegment(
        [strokeHorizontal, strokeFar],
        { x: 140, y: 95 },
        { x: 160, y: 105 },
        10,
      );
      expect(hits).toEqual(['st-h']);
    });
  });
});
