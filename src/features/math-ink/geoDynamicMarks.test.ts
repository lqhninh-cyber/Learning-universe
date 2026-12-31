import { describe, expect, it } from 'vitest';
import {
  computeCircleTangents,
  computeDynamicAngleGeometry,
  computeQuickPolygonVertices,
  computeSegmentMarkTransform,
  computeSmartLabelPosition,
  computeTriangleIncircle,
  constrainPointToCircleRadius,
  formatMathExpressionPretty,
  reflectPointAcrossLine,
  reflectPointAcrossPoint,
  resolveEffectiveSegmentMark,
  resolveLockedCircleConstraintForPoint,
  sampleGeometricParabola,
  shouldCreatePerpendicularFootPoint,
  type GraphAxesBounds,
  type LabelRect,
} from './geoDynamicMarks';
import { evaluateGeoScene } from './geoEngine';
import type { GeoObject } from './types';

function boxesOverlap(a: LabelRect, b: LabelRect): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}

describe('geoDynamicMarks — Vá lỗi H đè A, Tiếp tuyến, Khóa R & Ký hiệu động', () => {
  it('KHÔNG sinh điểm chân H phụ khi A đã nằm trên bán kính OA (dist < 2px) và neo ⊥ trực tiếp vào A', () => {
    const o = { x: 200, y: 200 };
    const a = { x: 300, y: 200 };
    const aSlightlyJittered = { x: 300, y: 201.4 };
    const outsidePt = { x: 250, y: 120 };

    expect(shouldCreatePerpendicularFootPoint(a, o, a)).toBe(false);
    expect(shouldCreatePerpendicularFootPoint(aSlightlyJittered, o, a)).toBe(false);
    expect(shouldCreatePerpendicularFootPoint(outsidePt, o, a)).toBe(true);

    const objs: GeoObject[] = [
      {
        id: 'O',
        kind: 'geo-point',
        pointMode: 'free',
        x: 200,
        y: 200,
        label: 'O',
        color: '#1D4ED8',
      },
      {
        id: 'A',
        kind: 'geo-point',
        pointMode: 'free',
        x: 300,
        y: 200,
        label: 'A',
        color: '#1D4ED8',
      },
      {
        id: 'OA',
        kind: 'geo-line',
        lineMode: 'segment',
        p1Id: 'O',
        p2Id: 'A',
        style: 'solid',
        color: '#1D4ED8',
        width: 2,
      },
      {
        id: 'perpAtA',
        kind: 'geo-line',
        lineMode: 'perpendicular',
        throughPointId: 'A',
        refLineId: 'OA',
        style: 'solid',
        color: '#DC2626',
        width: 2,
      },
    ];

    const scene = evaluateGeoScene(objs);
    // Không có điểm H phụ nào được sinh ra
    expect(scene.points.size).toBe(2);
    const perp = scene.lines.get('perpAtA');
    expect(perp).toBeDefined();
    expect(perp?.rightAngleAt?.anchorPointId).toBe('A');
    expect(perp?.rightAngleAt?.vertex.x).toBeCloseTo(300, 4);
    expect(perp?.rightAngleAt?.vertex.y).toBeCloseTo(200, 4);
    // Phương đường vuông góc OA (nằm ngang) phải thẳng đứng (dir.x ≈ 0, |dir.y| ≈ 1)
    expect(Math.abs(perp!.dir.x)).toBeLessThan(1e-5);
    expect(Math.abs(perp!.dir.y)).toBeCloseTo(1, 5);
  });

  it('điểm trượt on-circle và khóa bán kính Khóa R / Shift luôn giữ nguyên tuyệt đối bán kính R', () => {
    const baseCircle: GeoObject[] = [
      {
        id: 'O',
        kind: 'geo-point',
        pointMode: 'free',
        x: 150,
        y: 150,
        label: 'O',
        color: '#1D4ED8',
      },
      {
        id: 'A',
        kind: 'geo-point',
        pointMode: 'free',
        x: 250,
        y: 150,
        label: 'A',
        color: '#1D4ED8',
      },
      {
        id: 'C1',
        kind: 'geo-conic',
        conicMode: 'circle-center-point',
        centerId: 'O',
        throughId: 'A',
        style: 'solid',
        color: '#1D4ED8',
        width: 2,
        radiusLocked: true,
        lockedRadius: 100,
      },
      {
        id: 'M',
        kind: 'geo-point',
        pointMode: 'on-circle',
        targetId: 'C1',
        angleRad: Math.PI / 3,
        label: 'M',
        color: '#DC2626',
      },
    ];

    // Trượt M qua nhiều góc θ khác nhau -> bán kính R luôn = 100
    for (const theta of [0, Math.PI / 4, (2 * Math.PI) / 3, -Math.PI / 2, 2.75]) {
      const moved = baseCircle.map((o) =>
        o.id === 'M' && o.kind === 'geo-point' && o.pointMode === 'on-circle'
          ? { ...o, angleRad: theta }
          : o,
      );
      const scene = evaluateGeoScene(moved);
      const ptM = scene.points.get('M')!;
      const r = Math.hypot(ptM.x - 150, ptM.y - 150);
      expect(r).toBeCloseTo(100, 5);
      expect(scene.conics.get('C1')?.rx).toBeCloseTo(100, 5);
    }

    // Kéo điểm A khi bật Khóa R hoặc giữ Shift -> bán kính vẫn giữ nguyên 100, chỉ đổi góc θ
    const scene0 = evaluateGeoScene(baseCircle);
    const lock = resolveLockedCircleConstraintForPoint('A', baseCircle, scene0.points, false);
    expect(lock).not.toBeNull();
    expect(lock?.lockedRadius).toBe(100);

    const constrained = constrainPointToCircleRadius(
      lock!.center,
      { x: 150 + 240, y: 150 + 240 },
      lock!.lockedRadius,
    );
    expect(Math.hypot(constrained.point.x - 150, constrained.point.y - 150)).toBeCloseTo(100, 2);
    expect(constrained.angleRad).toBeCloseTo(Math.PI / 4, 4);
  });

  it('tiếp tuyến đường tròn: 1 tiếp tuyến khi P nằm trên (O, R), 2 tiếp tuyến PT1, PT2 khi P ngoài (O, R), rỗng khi trong', () => {
    const circle = { cx: 100, cy: 100, r: 50 };

    // 1. P nằm trong đường tròn
    expect(computeCircleTangents({ x: 110, y: 110 }, circle).mode).toBe('inside');

    // 2. P nằm trên đường tròn (sai số <= 2px)
    const onSol = computeCircleTangents({ x: 151.2, y: 100 }, circle);
    expect(onSol.mode).toBe('on-circle');
    if (onSol.mode === 'on-circle') {
      // Tiếp tuyến vuông góc với bán kính OP (OP nằm ngang -> tiếp tuyến thẳng đứng)
      const dot =
        onSol.branch.dir.x * onSol.branch.radDir.x + onSol.branch.dir.y * onSol.branch.radDir.y;
      expect(Math.abs(dot)).toBeLessThan(1e-6);
    }

    // 3. P nằm ngoài đường tròn (khoảng cách OP = 100 = 2R -> góc tiếp tuyến 30°)
    const outSol = computeCircleTangents({ x: 200, y: 100 }, circle);
    expect(outSol.mode).toBe('outside');
    if (outSol.mode === 'outside') {
      const [b0, b1] = outSol.branches;
      for (const b of [b0, b1]) {
        const distFromCenter = Math.hypot(b.touchPoint.x - circle.cx, b.touchPoint.y - circle.cy);
        expect(distFromCenter).toBeCloseTo(50, 4);
        // Bán kính OT vuông góc tiếp tuyến PT
        const dot = b.radDir.x * b.dir.x + b.radDir.y * b.dir.y;
        expect(Math.abs(dot)).toBeLessThan(1e-5);
      }
      // Hai tiếp điểm phân biệt đối xứng nhau qua trục OP
      expect(b0.touchPoint.y).toBeCloseTo(200 - b1.touchPoint.y, 4);
    }

    // Kiểm tra evaluateGeoScene cập nhật động cả 2 tiếp điểm tangent-touch T1, T2
    const objs: GeoObject[] = [
      {
        id: 'O',
        kind: 'geo-point',
        pointMode: 'free',
        x: 100,
        y: 100,
        label: 'O',
        color: '#111827',
      },
      {
        id: 'R',
        kind: 'geo-point',
        pointMode: 'free',
        x: 150,
        y: 100,
        label: 'R',
        color: '#111827',
      },
      {
        id: 'P',
        kind: 'geo-point',
        pointMode: 'free',
        x: 200,
        y: 100,
        label: 'P',
        color: '#111827',
      },
      {
        id: 'C',
        kind: 'geo-conic',
        conicMode: 'circle-center-point',
        centerId: 'O',
        throughId: 'R',
        style: 'solid',
        color: '#1D4ED8',
        width: 2,
      },
      {
        id: 'T1',
        kind: 'geo-point',
        pointMode: 'tangent-touch',
        throughPointId: 'P',
        circleId: 'C',
        branch: 0,
        label: 'T₁',
        color: '#DC2626',
      },
      {
        id: 'T2',
        kind: 'geo-point',
        pointMode: 'tangent-touch',
        throughPointId: 'P',
        circleId: 'C',
        branch: 1,
        label: 'T₂',
        color: '#DC2626',
      },
    ];
    const scene = evaluateGeoScene(objs);
    const t1 = scene.points.get('T1');
    const t2 = scene.points.get('T2');
    expect(t1).toBeDefined();
    expect(t2).toBeDefined();
    expect(Math.hypot(t1!.x - 100, t1!.y - 100)).toBeCloseTo(50, 4);
    expect(Math.hypot(t2!.x - 100, t2!.y - 100)).toBeCloseTo(50, 4);
  });

  it('góc động tự động chuyển sang ô vuông góc vuông tại 90° ± 0.5° và tính chính xác góc nhọn/tù', () => {
    const rightExact = computeDynamicAngleGeometry(
      { x: 100, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 100 },
    );
    expect(rightExact).not.toBeNull();
    expect(rightExact?.angleDeg).toBeCloseTo(90, 4);
    expect(rightExact?.isRightAngle).toBe(true);

    // 90.3° vẫn nằm trong ngưỡng ±0.5° -> tự bật ô vuông góc vuông
    const rad903 = (90.3 * Math.PI) / 180;
    const nearRight = computeDynamicAngleGeometry(
      { x: 100, y: 0 },
      { x: 0, y: 0 },
      { x: Math.cos(rad903) * 100, y: Math.sin(rad903) * 100 },
    );
    expect(nearRight?.isRightAngle).toBe(true);

    // 60° -> không phải góc vuông
    const deg60 = computeDynamicAngleGeometry(
      { x: 100, y: 0 },
      { x: 0, y: 0 },
      { x: 50, y: (100 * Math.sqrt(3)) / 2 },
    );
    expect(deg60?.angleDeg).toBeCloseTo(60, 4);
    expect(deg60?.isRightAngle).toBe(false);
  });

  it('segmentMark căn giữa chính xác tại trung điểm và xoay khớp góc phương khi kéo đầu mút', () => {
    const tr = computeSegmentMarkTransform({ x: 100, y: 200 }, { x: 200, y: 300 });
    expect(tr.midX).toBe(150);
    expect(tr.midY).toBe(250);
    expect(tr.angleRad).toBeCloseTo(Math.PI / 4, 5);
    expect(tr.length).toBeCloseTo(Math.hypot(100, 100), 5);

    // Kiểm tra tương thích ngược tickMarks cũ và segmentMark mới
    expect(
      resolveEffectiveSegmentMark({
        id: 'l1',
        kind: 'geo-line',
        lineMode: 'segment',
        p1Id: 'A',
        p2Id: 'B',
        style: 'solid',
        color: '#1D4ED8',
        width: 2,
        tickMarks: 2,
      }),
    ).toBe('tick-2');

    expect(
      resolveEffectiveSegmentMark({
        id: 'l2',
        kind: 'geo-line',
        lineMode: 'segment',
        p1Id: 'A',
        p2Id: 'B',
        style: 'solid',
        color: '#1D4ED8',
        width: 2,
        segmentMark: 'parallel-2',
      }),
    ).toBe('parallel-2');
  });

  it('hình học phẳng bổ sung: nội tiếp, parabol, đối xứng trục/tâm và mẫu đa giác nhanh hoạt động chính xác', () => {
    // Tam giác vuông 3-4-5 có bán kính đường tròn nội tiếp r = (3 + 4 - 5) / 2 = 1 (* 20 = 20)
    const inc = computeTriangleIncircle({ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 0, y: 80 });
    expect(inc).not.toBeNull();
    expect(inc?.r).toBeCloseTo(20, 4);
    expect(inc?.cx).toBeCloseTo(20, 4);
    expect(inc?.cy).toBeCloseTo(20, 4);

    // Parabol qua đỉnh (0, 0) và điểm (40, 80)
    const parabolaPts = sampleGeometricParabola({ x: 0, y: 0 }, { x: 40, y: 80 });
    expect(parabolaPts.length).toBeGreaterThan(20);

    // Đối xứng trục qua đường y = 100
    const refLine = reflectPointAcrossLine({ x: 50, y: 70 }, { x: 0, y: 100 }, { x: 200, y: 100 });
    expect(refLine.x).toBeCloseTo(50, 4);
    expect(refLine.y).toBeCloseTo(130, 4);

    // Đối xứng tâm qua O(100, 100)
    const refPt = reflectPointAcrossPoint({ x: 70, y: 60 }, { x: 100, y: 100 });
    expect(refPt.x).toBeCloseTo(130, 4);
    expect(refPt.y).toBeCloseTo(140, 4);

    // Tam giác đều & Lục giác đều
    const eqTri = computeQuickPolygonVertices('poly-equilateral', { x: 0, y: 0 }, { x: 100, y: 0 });
    expect(eqTri).toHaveLength(3);
    expect(Math.hypot(eqTri[2]!.x - eqTri[0]!.x, eqTri[2]!.y - eqTri[0]!.y)).toBeCloseTo(100, 4);

    const hex = computeQuickPolygonVertices('poly-hexagon', { x: 100, y: 100 }, { x: 150, y: 100 });
    expect(hex).toHaveLength(6);
  });
});

describe('geoDynamicMarks — Đồ thị f(x): formatMathExpressionPretty & computeSmartLabelPosition', () => {
  it('formatMathExpressionPretty chuẩn hóa số mũ Unicode, dấu trừ toán học −, bỏ * thừa, √ và π', () => {
    expect(formatMathExpressionPretty('x^2 - 2*x - 3')).toBe('x² − 2x − 3');
    expect(formatMathExpressionPretty('x^3 - 3*x')).toBe('x³ − 3x');
    expect(formatMathExpressionPretty('x^-1 + sqrt(x) + 2*pi')).toBe('x⁻¹ + √(x) + 2π');
    expect(formatMathExpressionPretty('x^n - 1')).toBe('xⁿ − 1');
    expect(formatMathExpressionPretty('-x^2 + 4')).toBe('−x² + 4');
    expect(formatMathExpressionPretty('3*(x - 1)')).toBe('3(x − 1)');
  });

  it('computeSmartLabelPosition đặt các nhãn gần nhau không chồng lấn và né trục Ox, Oy', () => {
    const axesRect: GraphAxesBounds = {
      x: 20,
      y: 20,
      width: 400,
      height: 260,
      axisX: 220,
      axisY: 150,
    };
    const placedBoxes: LabelRect[] = [];

    // 4 điểm đặc biệt gần trục tọa độ và gần nhau
    const samplePoints = [
      { pt: { x: 220, y: 110 }, tangent: { x: 1, y: -0.4 } },
      { pt: { x: 235, y: 150 }, tangent: { x: 1, y: 1.2 } },
      { pt: { x: 205, y: 150 }, tangent: { x: 1, y: -1.1 } },
      { pt: { x: 220, y: 132 }, tangent: { x: 1, y: 0.2 } },
    ];

    for (const item of samplePoints) {
      const placed = computeSmartLabelPosition(item.pt, item.tangent, axesRect, placedBoxes, {
        width: 54,
        height: 14,
      });

      // Luôn nằm trong vùng vẽ axesRect
      expect(placed.box.x).toBeGreaterThanOrEqual(axesRect.x);
      expect(placed.box.y).toBeGreaterThanOrEqual(axesRect.y);
      expect(placed.box.x + placed.box.width).toBeLessThanOrEqual(axesRect.x + axesRect.width);
      expect(placed.box.y + placed.box.height).toBeLessThanOrEqual(axesRect.y + axesRect.height);

      // Không chồng lấn với bất kỳ hộp nhãn nào đã đặt trước đó
      for (const prev of placedBoxes) {
        expect(boxesOverlap(placed.box, prev)).toBe(false);
      }

      placedBoxes.push(placed.box);
    }
  });
});
