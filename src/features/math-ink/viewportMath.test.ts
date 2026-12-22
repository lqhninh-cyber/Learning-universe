import { describe, expect, it } from 'vitest';
import {
  computeAnchoredScrollPosition,
  computeAnchoredZoomTransform,
  computeTwoFingerPinchPan,
  computeWheelZoom,
  DEFAULT_MAX_ZOOM,
  DEFAULT_MIN_ZOOM,
  normalizeWheelDeltaY,
  screenToWorldPoint,
} from './viewportMath';

describe('viewportMath', () => {
  describe('computeWheelZoom & clamp', () => {
    it('áp dụng chính xác công thức hàm mũ cho cử chỉ chụm 2 ngón Touchpad (ctrlKey = true)', () => {
      const startZoom = 1.2;
      const deltaY = -80;
      const expected = startZoom * Math.exp(-deltaY * 0.0025);
      const result = computeWheelZoom(startZoom, {
        deltaY,
        deltaMode: 0,
        ctrlKey: true,
      });
      expect(result).toBeCloseTo(expected, 8);
    });

    it('giới hạn clamp an toàn trong [minZoom, maxZoom]', () => {
      const zoomedIn = computeWheelZoom(2.5, {
        deltaY: -1000,
        deltaMode: 0,
        ctrlKey: true,
      });
      expect(zoomedIn).toBe(DEFAULT_MAX_ZOOM);

      const zoomedOut = computeWheelZoom(0.5, {
        deltaY: 1000,
        deltaMode: 0,
        ctrlKey: true,
      });
      expect(zoomedOut).toBe(DEFAULT_MIN_ZOOM);

      const customClamp = computeWheelZoom(
        1,
        { deltaY: -500, deltaMode: 0, ctrlKey: true },
        { minZoom: 0.5, maxZoom: 2.0 },
      );
      expect(customClamp).toBe(2.0);
    });

    it('chuẩn hóa deltaMode và dùng bước dịu hơn cho chuột lăn thường (ctrlKey = false)', () => {
      expect(normalizeWheelDeltaY(3, 1)).toBe(48);
      expect(normalizeWheelDeltaY(1, 2, 700)).toBe(700);

      const touchpadZoom = computeWheelZoom(1, { deltaY: -100, deltaMode: 0, ctrlKey: true });
      const mouseZoom = computeWheelZoom(1, { deltaY: -100, deltaMode: 0, ctrlKey: false });
      expect(mouseZoom).toBeGreaterThan(1);
      expect(mouseZoom).toBeLessThan(touchpadZoom);
    });
  });

  describe('cursor-anchored zoom invariance', () => {
    it('giữ bất biến tuyệt đối tọa độ thế giới (world point) ngay dưới con trỏ khi phóng to/thu nhỏ', () => {
      const before = { zoom: 1.0, panX: -120, panY: -80 };
      const cursor = { x: 430, y: 295 };
      const worldBefore = screenToWorldPoint(cursor, before);

      const nextZoom = computeWheelZoom(before.zoom, {
        deltaY: -140,
        deltaMode: 0,
        ctrlKey: true,
      });
      const after = computeAnchoredZoomTransform(before, nextZoom, cursor);
      const worldAfter = screenToWorldPoint(cursor, after);

      expect(after.zoom).toBeCloseTo(nextZoom, 8);
      expect(worldAfter.x).toBeCloseTo(worldBefore.x, 8);
      expect(worldAfter.y).toBeCloseTo(worldBefore.y, 8);
    });

    it('tính chính xác scrollLeft/scrollTop neo theo con trỏ trên khung cuộn', () => {
      const oldZoom = 1.0;
      const newZoom = 1.5;
      const clientX = 500;
      const clientY = 350;
      const viewportLeft = 100;
      const viewportTop = 50;
      const pageRectLeft = 200; // worldX = (500 - 200) / 1 = 300
      const pageRectTop = 100; // worldY = (350 - 100) / 1 = 250
      const nextPageContentLeft = 100;
      const nextPageContentTop = 50;

      const { scrollLeft, scrollTop } = computeAnchoredScrollPosition({
        oldZoom,
        newZoom,
        clientX,
        clientY,
        viewportLeft,
        viewportTop,
        pageRectLeft,
        pageRectTop,
        nextPageContentLeft,
        nextPageContentTop,
      });

      // Sau khi cuộn: vị trí màn hình mới của worldX = viewportLeft + nextPageContentLeft - scrollLeft + worldX * newZoom
      const newScreenX = viewportLeft + nextPageContentLeft - scrollLeft + 300 * newZoom;
      const newScreenY = viewportTop + nextPageContentTop - scrollTop + 250 * newZoom;
      expect(newScreenX).toBeCloseTo(clientX, 6);
      expect(newScreenY).toBeCloseTo(clientY, 6);
    });
  });

  describe('computeTwoFingerPinchPan', () => {
    it('tính đồng thời thu phóng và tịnh tiến 2 ngón tay, giữ bất biến điểm thế giới dưới trung điểm', () => {
      const start = { zoom: 1.0, panX: 40, panY: 20 };
      const prevA = { x: 200, y: 200 };
      const prevB = { x: 300, y: 200 };
      const prevMid = { x: 250, y: 200 };
      const worldMidBefore = screenToWorldPoint(prevMid, start);

      // Tách rộng 1.5x (từ 100px -> 150px) đồng thời dịch trung điểm sang phải +30, xuống +20
      const currA = { x: 205, y: 220 };
      const currB = { x: 355, y: 220 };
      const res = computeTwoFingerPinchPan(prevA, prevB, currA, currB, start);

      expect(res.zoom).toBeCloseTo(1.5, 6);
      expect(res.deltaMidX).toBeCloseTo(30, 6);
      expect(res.deltaMidY).toBeCloseTo(20, 6);

      const worldAtCurrMid = screenToWorldPoint(res.midpoint, res);
      expect(worldAtCurrMid.x).toBeCloseTo(worldMidBefore.x, 6);
      expect(worldAtCurrMid.y).toBeCloseTo(worldMidBefore.y, 6);
    });

    it('clamp zoom an toàn khi người dùng tách 2 ngón quá mức tối đa', () => {
      const res = computeTwoFingerPinchPan(
        { x: 100, y: 100 },
        { x: 150, y: 100 },
        { x: 0, y: 100 },
        { x: 500, y: 100 },
        { zoom: 2.6, panX: 0, panY: 0 },
      );
      expect(res.zoom).toBe(DEFAULT_MAX_ZOOM);
    });
  });
});
