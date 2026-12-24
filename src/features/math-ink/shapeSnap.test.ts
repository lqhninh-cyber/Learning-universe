import { describe, expect, it } from 'vitest';
import {
  detectAndSnapShape,
  DRAW_HOLD_DURATION_MS,
  DRAW_HOLD_MAX_JITTER_PX,
  DRAW_HOLD_MIN_STROKE_LENGTH_PX,
  shouldTriggerDrawAndHold,
} from './shapeSnap';
import type { InkPoint } from './types';

function makeLineStroke(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  steps = 20,
  wobble = 1.2,
): InkPoint[] {
  const pts: InkPoint[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const jitter = i === 0 || i === steps ? 0 : Math.sin(t * Math.PI * 3) * wobble;
    pts.push({
      x: x1 + (x2 - x1) * t,
      y: y1 + (y2 - y1) * t + jitter,
      pressure: 0.6,
    });
  }
  return pts;
}

function makeEllipseStroke(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  steps = 48,
  wobble = 2,
): InkPoint[] {
  const pts: InkPoint[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const noise = Math.sin(theta * 5) * wobble;
    pts.push({
      x: cx + Math.cos(theta) * (rx + noise),
      y: cy + Math.sin(theta) * (ry + noise),
      pressure: 0.55,
    });
  }
  return pts;
}

function makeRectStroke(x: number, y: number, w: number, h: number): InkPoint[] {
  const corners = [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
    { x: x + 2, y: y + 1 },
  ];
  const pts: InkPoint[] = [];
  for (let side = 0; side < 4; side += 1) {
    const a = corners[side]!;
    const b = corners[side + 1]!;
    for (let s = 0; s < 10; s += 1) {
      const t = s / 10;
      pts.push({
        x: a.x + (b.x - a.x) * t + Math.sin(t * Math.PI) * 1.1,
        y: a.y + (b.y - a.y) * t,
        pressure: 0.6,
      });
    }
  }
  pts.push({ x: corners[4]!.x, y: corners[4]!.y, pressure: 0.6 });
  return pts;
}

function makeTriangleStroke(
  v0: { x: number; y: number },
  v1: { x: number; y: number },
  v2: { x: number; y: number },
  startAtMidEdge = false,
): InkPoint[] {
  const ordered = startAtMidEdge
    ? [
        { x: (v0.x + v1.x) / 2, y: (v0.y + v1.y) / 2 },
        v1,
        v2,
        v0,
        { x: (v0.x + v1.x) / 2 + 1.5, y: (v0.y + v1.y) / 2 + 1 },
      ]
    : [v0, v1, v2, { x: v0.x + 1.5, y: v0.y + 1 }];
  const pts: InkPoint[] = [];
  for (let side = 0; side < ordered.length - 1; side += 1) {
    const a = ordered[side]!;
    const b = ordered[side + 1]!;
    for (let s = 0; s < 12; s += 1) {
      const t = s / 12;
      pts.push({
        x: a.x + (b.x - a.x) * t + Math.sin(t * Math.PI) * 1.1,
        y: a.y + (b.y - a.y) * t,
        pressure: 0.6,
      });
    }
  }
  const last = ordered[ordered.length - 1]!;
  pts.push({ x: last.x, y: last.y, pressure: 0.6 });
  return pts;
}

describe('shapeSnap (Draw & Hold)', () => {
  it('kiểm tra đúng ngưỡng kích hoạt Draw & Hold (>= 380ms, <= 3px, >= 24px)', () => {
    expect(
      shouldTriggerDrawAndHold({
        strokeLengthPx: DRAW_HOLD_MIN_STROKE_LENGTH_PX,
        holdDurationMs: DRAW_HOLD_DURATION_MS,
        jitterRadiusPx: DRAW_HOLD_MAX_JITTER_PX,
      }),
    ).toBe(true);

    expect(
      shouldTriggerDrawAndHold({
        strokeLengthPx: 20,
        holdDurationMs: 420,
        jitterRadiusPx: 1,
      }),
    ).toBe(false);

    expect(
      shouldTriggerDrawAndHold({
        strokeLengthPx: 120,
        holdDurationMs: 300,
        jitterRadiusPx: 1,
      }),
    ).toBe(false);

    expect(
      shouldTriggerDrawAndHold({
        strokeLengthPx: 120,
        holdDurationMs: 400,
        jitterRadiusPx: 4.5,
      }),
    ).toBe(false);
  });

  it('nhận diện đoạn thẳng và tự bắt ngang/dọc khi lệch <= 5°', () => {
    // Nghiêng ~2.8° so với phương ngang -> phải nắn ngang tuyệt đối (y2 === y1)
    const almostHorizontal = makeLineStroke(100, 200, 300, 210);
    const snappedH = detectAndSnapShape(almostHorizontal);
    expect(snappedH?.kind).toBe('line');
    expect(snappedH!.points[0]!.y).toBeCloseTo(200, 2);
    expect(snappedH!.points[snappedH!.points.length - 1]!.y).toBeCloseTo(200, 2);

    // Nghiêng ~2.5° so với phương dọc -> phải nắn dọc tuyệt đối (x2 === x1)
    const almostVertical = makeLineStroke(150, 80, 158, 280);
    const snappedV = detectAndSnapShape(almostVertical);
    expect(snappedV?.kind).toBe('line');
    expect(snappedV!.points[0]!.x).toBeCloseTo(150, 2);
    expect(snappedV!.points[snappedV!.points.length - 1]!.x).toBeCloseTo(150, 2);

    // Nghiêng 45° -> giữ nguyên phương chéo
    const diagonal = makeLineStroke(100, 100, 260, 260);
    const snappedD = detectAndSnapShape(diagonal);
    expect(snappedD?.kind).toBe('line');
    expect(snappedD!.points[snappedD!.points.length - 1]!.x).toBeCloseTo(260, 1);
    expect(snappedD!.points[snappedD!.points.length - 1]!.y).toBeCloseTo(260, 1);
  });

  it('nhận diện đường tròn và elip khép kín', () => {
    const circleRaw = makeEllipseStroke(300, 300, 70, 68);
    const snappedCircle = detectAndSnapShape(circleRaw);
    expect(snappedCircle?.kind).toBe('circle');
    expect(snappedCircle!.points.length).toBeGreaterThan(30);

    const ellipseRaw = makeEllipseStroke(300, 300, 110, 52);
    const snappedEllipse = detectAndSnapShape(ellipseRaw);
    expect(snappedEllipse?.kind).toBe('ellipse');
    expect(snappedEllipse!.points.length).toBeGreaterThan(30);
  });

  it('nhận diện khung chữ nhật 4 góc rõ ràng (không nhầm với đường tròn)', () => {
    const rectRaw = makeRectStroke(120, 140, 180, 120);
    const snappedRect = detectAndSnapShape(rectRaw);
    expect(snappedRect?.kind).toBe('rect');
    expect(snappedRect!.points.length).toBeGreaterThan(10);

    const squareRaw = makeRectStroke(120, 140, 140, 140);
    const snappedSquare = detectAndSnapShape(squareRaw);
    expect(snappedSquare?.kind).toBe('rect');
  });

  it('nhận diện tam giác khép kín 3 đỉnh (cả khi bắt đầu vẽ giữa cạnh) và không nhầm với chữ nhật / đường tròn', () => {
    // Tam giác cân vẽ từ đỉnh
    const isoTri = makeTriangleStroke({ x: 240, y: 100 }, { x: 340, y: 260 }, { x: 140, y: 260 });
    const snappedIso = detectAndSnapShape(isoTri);
    expect(snappedIso?.kind).toBe('triangle');
    expect(snappedIso!.points[0]).toEqual(snappedIso!.points[snappedIso!.points.length - 1]);

    // Tam giác vuông bắt đầu vẽ từ giữa cạnh huyền
    const rightTriMid = makeTriangleStroke(
      { x: 120, y: 120 },
      { x: 120, y: 280 },
      { x: 300, y: 280 },
      true,
    );
    const snappedRight = detectAndSnapShape(rightTriMid);
    expect(snappedRight?.kind).toBe('triangle');

    // Khẳng định không nhận nhầm đường tròn và hình chữ nhật thành tam giác
    expect(detectAndSnapShape(makeEllipseStroke(300, 300, 75, 75))?.kind).toBe('circle');
    expect(detectAndSnapShape(makeRectStroke(100, 100, 180, 120))?.kind).toBe('rect');
  });

  it('từ chối nét viết chữ thường (chữ s uốn lượn, số 8, móc mở, nét quá ngắn < 24px)', () => {
    // Nét ngắn < 24px
    const shortTick = makeLineStroke(10, 10, 22, 12, 5, 0);
    expect(detectAndSnapShape(shortTick)).toBeNull();

    // Chữ 's' / sóng sin uốn lượn
    const letterS: InkPoint[] = [];
    for (let i = 0; i <= 36; i += 1) {
      const t = i / 36;
      letterS.push({
        x: 200 + Math.sin(t * Math.PI * 2.4) * 35,
        y: 100 + t * 90,
      });
    }
    expect(detectAndSnapShape(letterS)).toBeNull();

    // Hình số 8 (tự cắt, đảo chiều góc liên tục)
    const figure8: InkPoint[] = [];
    for (let i = 0; i <= 48; i += 1) {
      const t = (i / 48) * Math.PI * 2;
      figure8.push({
        x: 240 + Math.sin(t) * 50,
        y: 240 + Math.sin(2 * t) * 45,
      });
    }
    expect(detectAndSnapShape(figure8)).toBeNull();

    // Nét móc hở chữ 'C' (không khép kín, không thẳng)
    const letterC: InkPoint[] = [];
    for (let i = 0; i <= 24; i += 1) {
      const theta = Math.PI * 0.3 + (i / 24) * Math.PI * 1.4;
      letterC.push({
        x: 200 + Math.cos(theta) * 55,
        y: 200 + Math.sin(theta) * 55,
      });
    }
    expect(detectAndSnapShape(letterC)).toBeNull();
  });
});
