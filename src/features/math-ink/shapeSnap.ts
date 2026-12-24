import type { InkPoint } from './types';

export type DrawHoldShapeKind = 'line' | 'circle' | 'ellipse' | 'rect' | 'triangle';

export interface SnappedShapeResult {
  readonly kind: DrawHoldShapeKind;
  readonly points: readonly InkPoint[];
}

export interface DrawHoldTriggerCheck {
  readonly strokeLengthPx: number;
  readonly holdDurationMs: number;
  readonly jitterRadiusPx: number;
}

export const DRAW_HOLD_DURATION_MS = 380;
export const DRAW_HOLD_MAX_JITTER_PX = 3;
export const DRAW_HOLD_MIN_STROKE_LENGTH_PX = 24;
export const LINE_AXIS_SNAP_DEG = 5;

export function computeStrokePathLength(points: readonly InkPoint[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i += 1) {
    len += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  }
  return len;
}

export function isPointWithinHoldJitter(
  anchor: Pick<InkPoint, 'x' | 'y'>,
  current: Pick<InkPoint, 'x' | 'y'>,
  maxRadiusPx = DRAW_HOLD_MAX_JITTER_PX,
): boolean {
  return Math.hypot(current.x - anchor.x, current.y - anchor.y) <= maxRadiusPx;
}

/**
 * Kiểm tra điều kiện kích hoạt Draw & Hold:
 * giữ yên `>= 380ms` trong bán kính rung `<= 3px`, nét dài `>= 24px`.
 */
export function shouldTriggerDrawAndHold(check: DrawHoldTriggerCheck): boolean {
  return (
    check.strokeLengthPx >= DRAW_HOLD_MIN_STROKE_LENGTH_PX &&
    check.holdDurationMs >= DRAW_HOLD_DURATION_MS &&
    check.jitterRadiusPx <= DRAW_HOLD_MAX_JITTER_PX
  );
}

function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-8) return Math.hypot(px - ax, py - ay);
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function resampleSegmentPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stepPx = 6,
  pressure = 0.56,
): InkPoint[] {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.min(120, Math.ceil(dist / stepPx)));
  const out: InkPoint[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    out.push({
      x: x1 + (x2 - x1) * t,
      y: y1 + (y2 - y1) * t,
      pressure,
    });
  }
  return out;
}

function buildEllipsePoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  segments = 72,
  pressure = 0.56,
): InkPoint[] {
  const out: InkPoint[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    out.push({
      x: cx + Math.cos(theta) * rx,
      y: cy + Math.sin(theta) * ry,
      pressure,
    });
  }
  return out;
}

function buildPolygonStrokePoints(
  vertices: readonly { readonly x: number; readonly y: number }[],
  pressure = 0.56,
): InkPoint[] {
  const out: InkPoint[] = [];
  for (let i = 0; i < vertices.length; i += 1) {
    const a = vertices[i]!;
    const b = vertices[(i + 1) % vertices.length]!;
    const seg = resampleSegmentPoints(a.x, a.y, b.x, b.y, 8, pressure);
    for (let j = i === 0 ? 0 : 1; j < seg.length; j += 1) {
      out.push(seg[j]!);
    }
  }
  return out;
}

function rdpSimplify(points: readonly InkPoint[], epsilon: number): InkPoint[] {
  if (points.length <= 2) return [...points];
  const start = points[0]!;
  const end = points[points.length - 1]!;
  let maxDist = 0;
  let maxIdx = 0;

  for (let i = 1; i < points.length - 1; i += 1) {
    const d = pointToSegmentDistance(points[i]!.x, points[i]!.y, start.x, start.y, end.x, end.y);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, maxIdx + 1), epsilon);
    const right = rdpSimplify(points.slice(maxIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [start, end];
}

function meanPressure(points: readonly InkPoint[]): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i]!.pressure;
    if (typeof p === 'number' && Number.isFinite(p) && p > 0) {
      sum += p;
      count += 1;
    }
  }
  return count > 0 ? Math.min(0.85, Math.max(0.35, sum / count)) : 0.56;
}

function trySnapLine(
  points: readonly InkPoint[],
  pathLen: number,
  pressure: number,
): SnappedShapeResult | null {
  const start = points[0]!;
  const end = points[points.length - 1]!;
  const directDist = Math.hypot(end.x - start.x, end.y - start.y);
  if (directDist < DRAW_HOLD_MIN_STROKE_LENGTH_PX) return null;

  const straightness = directDist / Math.max(1e-6, pathLen);
  if (straightness < 0.91) return null;

  let maxDev = 0;
  let sumDev = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const d = pointToSegmentDistance(points[i]!.x, points[i]!.y, start.x, start.y, end.x, end.y);
    if (d > maxDev) maxDev = d;
    sumDev += d;
  }
  const avgDev = sumDev / Math.max(1, points.length - 2);
  const maxAllowedDev = Math.max(6, directDist * 0.065);
  if (maxDev > maxAllowedDev || avgDev > maxAllowedDev * 0.55) {
    return null;
  }

  // Bắt ngang / dọc nếu góc lệch <= 5°
  let x2 = end.x;
  let y2 = end.y;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const absDeg = Math.abs(angleDeg);

  if (absDeg <= LINE_AXIS_SNAP_DEG || Math.abs(absDeg - 180) <= LINE_AXIS_SNAP_DEG) {
    y2 = start.y;
  } else if (Math.abs(absDeg - 90) <= LINE_AXIS_SNAP_DEG) {
    x2 = start.x;
  }

  return {
    kind: 'line',
    points: resampleSegmentPoints(start.x, start.y, x2, y2, 6, pressure),
  };
}

interface ClosedShapeMetrics {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly width: number;
  readonly height: number;
  readonly diag: number;
  readonly cx: number;
  readonly cy: number;
}

function measureClosedMetrics(points: readonly InkPoint[]): ClosedShapeMetrics {
  let minX = points[0]!.x;
  let maxX = points[0]!.x;
  let minY = points[0]!.y;
  let maxY = points[0]!.y;
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i]!;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    maxX,
    minY,
    maxY,
    width,
    height,
    diag: Math.hypot(width, height),
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
  };
}

function evaluatePolygonFitError(
  points: readonly InkPoint[],
  vertices: readonly { readonly x: number; readonly y: number }[],
): { readonly meanErr: number; readonly maxErr: number } {
  let sum = 0;
  let maxErr = 0;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i]!;
    let best = Number.POSITIVE_INFINITY;
    for (let e = 0; e < vertices.length; e += 1) {
      const a = vertices[e]!;
      const b = vertices[(e + 1) % vertices.length]!;
      const d = pointToSegmentDistance(p.x, p.y, a.x, a.y, b.x, b.y);
      if (d < best) best = d;
    }
    sum += best;
    if (best > maxErr) maxErr = best;
  }
  return { meanErr: sum / Math.max(1, points.length), maxErr };
}

function evaluateEllipseFitError(
  points: readonly InkPoint[],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): { readonly meanRelErr: number; readonly maxRelErr: number; readonly meanPxErr: number } {
  let sumRel = 0;
  let maxRel = 0;
  let sumPx = 0;
  const avgR = (rx + ry) / 2;

  for (let i = 0; i < points.length; i += 1) {
    const p = points[i]!;
    const nx = (p.x - cx) / rx;
    const ny = (p.y - cy) / ry;
    const normR = Math.hypot(nx, ny);
    const relErr = Math.abs(normR - 1);
    sumRel += relErr;
    if (relErr > maxRel) maxRel = relErr;
    sumPx += relErr * avgR;
  }

  return {
    meanRelErr: sumRel / Math.max(1, points.length),
    maxRelErr: maxRel,
    meanPxErr: sumPx / Math.max(1, points.length),
  };
}

function computeAngularSweepAndMonotonicity(
  points: readonly InkPoint[],
  cx: number,
  cy: number,
): { readonly absSweepRad: number; readonly reversalRatio: number } {
  if (points.length < 4) return { absSweepRad: 0, reversalRatio: 1 };
  let totalSigned = 0;
  let posSum = 0;
  let negSum = 0;
  let prevAngle = Math.atan2(points[0]!.y - cy, points[0]!.x - cx);

  for (let i = 1; i < points.length; i += 1) {
    const curAngle = Math.atan2(points[i]!.y - cy, points[i]!.x - cx);
    let delta = curAngle - prevAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    totalSigned += delta;
    if (delta >= 0) posSum += delta;
    else negSum += -delta;
    prevAngle = curAngle;
  }

  const dominant = Math.max(posSum, negSum);
  const opposite = Math.min(posSum, negSum);
  const reversalRatio = dominant > 1e-4 ? opposite / dominant : 1;
  return { absSweepRad: Math.abs(totalSigned), reversalRatio };
}

function tryDetectRectangleVertices(
  points: readonly InkPoint[],
  m: ClosedShapeMetrics,
): readonly { readonly x: number; readonly y: number }[] | null {
  // Thử nhiều mức epsilon của RDP để bắt đúng đa giác 4 đỉnh rõ ràng
  const candidateEpsilons = [m.diag * 0.045, m.diag * 0.065, m.diag * 0.085, m.diag * 0.11];
  for (const eps of candidateEpsilons) {
    const simplified = rdpSimplify(points, Math.max(4, eps));
    // Khép kín: loại bỏ đỉnh cuối nếu trùng gần đỉnh đầu
    const verts = [...simplified];
    if (
      verts.length >= 2 &&
      Math.hypot(
        verts[verts.length - 1]!.x - verts[0]!.x,
        verts[verts.length - 1]!.y - verts[0]!.y,
      ) < Math.max(18, m.diag * 0.16)
    ) {
      verts.pop();
    }

    if (verts.length !== 4) continue;

    // Kiểm tra 4 góc chuyển hướng đều gần 90° (±28°) và 4 cạnh đủ dài
    let validCorners = true;
    const minSide = Math.max(12, Math.min(m.width, m.height) * 0.45);
    for (let i = 0; i < 4; i += 1) {
      const prev = verts[(i + 3) % 4]!;
      const cur = verts[i]!;
      const next = verts[(i + 1) % 4]!;
      const ux = prev.x - cur.x;
      const uy = prev.y - cur.y;
      const vx = next.x - cur.x;
      const vy = next.y - cur.y;
      const lenU = Math.hypot(ux, uy);
      const lenV = Math.hypot(vx, vy);
      if (lenU < minSide || lenV < minSide) {
        validCorners = false;
        break;
      }
      const cosA = (ux * vx + uy * vy) / (lenU * lenV);
      // Góc 90° => cosA = 0; cho phép sai lệch ±28° (|cosA| <= 0.47)
      if (Math.abs(cosA) > 0.47) {
        validCorners = false;
        break;
      }
    }

    if (!validCorners) continue;

    // Nếu 4 cạnh gần trục ngang/dọc (<= 8°), nắn vuông góc tuyệt đối theo AABB
    const edge0 = Math.atan2(verts[1]!.y - verts[0]!.y, verts[1]!.x - verts[0]!.x);
    const mod90Deg = Math.abs(((((edge0 * 180) / Math.PI) % 90) + 90) % 90);
    const nearAxis = mod90Deg <= 8 || Math.abs(mod90Deg - 90) <= 8;
    if (nearAxis) {
      return [
        { x: m.minX, y: m.minY },
        { x: m.maxX, y: m.minY },
        { x: m.maxX, y: m.maxY },
        { x: m.minX, y: m.maxY },
      ];
    }

    // Hình chữ nhật nghiêng: nắn 4 đỉnh theo phương cạnh chính để 4 góc vuông sắc nét
    const dx = verts[1]!.x - verts[0]!.x;
    const dy = verts[1]!.y - verts[0]!.y;
    const dLen = Math.hypot(dx, dy);
    const ex = dx / dLen;
    const ey = dy / dLen;
    const fx = -ey;
    const fy = ex;
    let minU = Number.POSITIVE_INFINITY;
    let maxU = Number.NEGATIVE_INFINITY;
    let minV = Number.POSITIVE_INFINITY;
    let maxV = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < points.length; i += 1) {
      const p = points[i]!;
      const u = (p.x - m.cx) * ex + (p.y - m.cy) * ey;
      const v = (p.x - m.cx) * fx + (p.y - m.cy) * fy;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const toWorld = (u: number, v: number) => ({
      x: m.cx + u * ex + v * fx,
      y: m.cy + u * ey + v * fy,
    });
    return [toWorld(minU, minV), toWorld(maxU, minV), toWorld(maxU, maxV), toWorld(minU, maxV)];
  }

  return null;
}

function tryDetectTriangleVertices(
  points: readonly InkPoint[],
  m: ClosedShapeMetrics,
): readonly { readonly x: number; readonly y: number }[] | null {
  const candidateEpsilons = [
    m.diag * 0.045,
    m.diag * 0.065,
    m.diag * 0.085,
    m.diag * 0.11,
    m.diag * 0.14,
  ];
  const minSide = Math.max(18, m.diag * 0.2);

  for (const eps of candidateEpsilons) {
    const simplified = rdpSimplify(points, Math.max(4, eps));
    const verts = [...simplified];

    // Khép kín: loại bỏ đỉnh cuối nếu trùng gần đỉnh đầu
    if (
      verts.length >= 2 &&
      Math.hypot(
        verts[verts.length - 1]!.x - verts[0]!.x,
        verts[verts.length - 1]!.y - verts[0]!.y,
      ) < Math.max(18, m.diag * 0.18)
    ) {
      verts.pop();
    }

    // Nếu người dùng bắt đầu vẽ từ giữa 1 cạnh thay vì góc đỉnh -> RDP sinh 4 đỉnh trong đó đỉnh 0 gần thẳng hàng
    if (verts.length === 4) {
      let collinearIdx = -1;
      let maxCosDeg = 0;
      for (let i = 0; i < 4; i += 1) {
        const prev = verts[(i + 3) % 4]!;
        const cur = verts[i]!;
        const next = verts[(i + 1) % 4]!;
        const ux = prev.x - cur.x;
        const uy = prev.y - cur.y;
        const vx = next.x - cur.x;
        const vy = next.y - cur.y;
        const lenU = Math.hypot(ux, uy);
        const lenV = Math.hypot(vx, vy);
        if (lenU < 1e-4 || lenV < 1e-4) continue;
        const cosA = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lenU * lenV)));
        const angleDeg = (Math.acos(cosA) * 180) / Math.PI;
        if (angleDeg >= 155 && angleDeg > maxCosDeg) {
          maxCosDeg = angleDeg;
          collinearIdx = i;
        }
      }
      if (collinearIdx !== -1) {
        verts.splice(collinearIdx, 1);
      }
    }

    if (verts.length !== 3) continue;

    // Kiểm tra 3 cạnh đủ dài và 3 góc trong rõ rệt trong [18°, 148°]
    let validCorners = true;
    for (let i = 0; i < 3; i += 1) {
      const prev = verts[(i + 2) % 3]!;
      const cur = verts[i]!;
      const next = verts[(i + 1) % 3]!;
      const ux = prev.x - cur.x;
      const uy = prev.y - cur.y;
      const vx = next.x - cur.x;
      const vy = next.y - cur.y;
      const lenU = Math.hypot(ux, uy);
      const lenV = Math.hypot(vx, vy);
      if (lenU < minSide || lenV < minSide) {
        validCorners = false;
        break;
      }
      const cosA = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lenU * lenV)));
      const angleDeg = (Math.acos(cosA) * 180) / Math.PI;
      if (angleDeg < 18 || angleDeg > 148) {
        validCorners = false;
        break;
      }
    }
    if (!validCorners) continue;

    // Kiểm tra diện tích tam giác đủ rõ (tránh suy biến thành dải hẹp)
    const a = verts[0]!;
    const b = verts[1]!;
    const c = verts[2]!;
    const triArea = 0.5 * Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
    if (triArea < m.width * m.height * 0.18) continue;

    return [
      { x: a.x, y: a.y },
      { x: b.x, y: b.y },
      { x: c.x, y: c.y },
    ];
  }

  return null;
}

/**
 * Nhận diện và nắn hình cơ bản cho chế độ `Draw & Hold`:
 * - Đoạn thẳng (`line`, tự bắt ngang/dọc nếu lệch `<= 5°`)
 * - Đường tròn / Elip (`circle` / `ellipse`)
 * - Tam giác (`triangle`, 3 góc chuyển hướng rõ)
 * - Khung chữ nhật (`rect`, 4 góc chuyển hướng rõ)
 * - Từ chối chữ viết tay thông thường hoặc nét quá ngắn `< 24px`.
 *
 * Trả về danh sách `InkPoint[]` sạch (cùng schema `InkStroke`) để thay thế nét trước khi commit.
 */
export function detectAndSnapShape(points: readonly InkPoint[]): SnappedShapeResult | null {
  if (points.length < 3) return null;

  const pathLen = computeStrokePathLength(points);
  if (pathLen < DRAW_HOLD_MIN_STROKE_LENGTH_PX) return null;

  const pressure = meanPressure(points);

  // 1. Kiểm tra đoạn thẳng trước
  const lineResult = trySnapLine(points, pathLen, pressure);
  if (lineResult) return lineResult;

  // 2. Các hình khép kín (Tam giác / Hình chữ nhật / Đường tròn / Elip)
  if (points.length < 8) return null;
  const m = measureClosedMetrics(points);
  if (m.width < 16 || m.height < 16 || m.diag < DRAW_HOLD_MIN_STROKE_LENGTH_PX) return null;

  const start = points[0]!;
  const end = points[points.length - 1]!;
  const endGap = Math.hypot(end.x - start.x, end.y - start.y);
  const maxGap = Math.max(24, m.diag * 0.28);
  if (endGap > maxGap) return null;

  // Chiều dài nét phải tương đương 1 chu vi khép kín (loại bỏ nét móc chữ cái hoặc hình số 8 ngoằn ngoèo)
  const expectedBoxPerimeter = 2 * (m.width + m.height);
  if (pathLen < expectedBoxPerimeter * 0.54 || pathLen > expectedBoxPerimeter * 1.45) {
    return null;
  }

  // Quét góc đơn điệu ~ 2π (300°..430°) và ít đảo chiều (loại bỏ chữ 's', '8', 'a', 'e'...)
  const { absSweepRad, reversalRatio } = computeAngularSweepAndMonotonicity(points, m.cx, m.cy);
  const minSweep = (295 * Math.PI) / 180;
  const maxSweep = (430 * Math.PI) / 180;
  if (absSweepRad < minSweep || absSweepRad > maxSweep || reversalRatio > 0.14) {
    return null;
  }

  // Đánh giá song song Tam giác, Khung chữ nhật và Đường tròn/Elip rồi chọn hình khớp tốt nhất
  const triVerts = tryDetectTriangleVertices(points, m);
  const triFit = triVerts ? evaluatePolygonFitError(points, triVerts) : null;
  const triValid =
    triVerts !== null &&
    triFit !== null &&
    triFit.meanErr <= Math.max(5.5, m.diag * 0.048) &&
    triFit.maxErr <= Math.max(12, m.diag * 0.12);

  const rectVerts = tryDetectRectangleVertices(points, m);
  const rectFit = rectVerts ? evaluatePolygonFitError(points, rectVerts) : null;
  const rectValid =
    rectVerts !== null &&
    rectFit !== null &&
    rectFit.meanErr <= Math.max(5.5, m.diag * 0.048) &&
    rectFit.maxErr <= Math.max(12, m.diag * 0.12);

  const rx = m.width / 2;
  const ry = m.height / 2;
  const ellipseFit = evaluateEllipseFitError(points, m.cx, m.cy, rx, ry);
  const ellipseValid =
    ellipseFit.meanRelErr <= 0.14 &&
    ellipseFit.maxRelErr <= 0.3 &&
    Math.min(rx, ry) / Math.max(rx, ry) >= 0.22;

  if (triValid && triVerts && triFit) {
    const beatsRect = !rectValid || !rectFit || triFit.meanErr <= rectFit.meanErr * 1.05;
    const beatsEllipse = !ellipseValid || triFit.meanErr <= ellipseFit.meanPxErr * 1.05;
    if (beatsRect && beatsEllipse) {
      return {
        kind: 'triangle',
        points: buildPolygonStrokePoints(triVerts, pressure),
      };
    }
  }

  if (rectValid && rectVerts && rectFit) {
    // Nếu hình chữ nhật khớp tốt hơn hẳn (hoặc ngang bằng) elip -> nắn chữ nhật
    if (!ellipseValid || rectFit.meanErr <= ellipseFit.meanPxErr * 1.08) {
      return {
        kind: 'rect',
        points: buildPolygonStrokePoints(rectVerts, pressure),
      };
    }
  }

  if (ellipseValid) {
    const aspectRatio = Math.min(rx, ry) / Math.max(rx, ry);
    if (aspectRatio >= 0.85) {
      const r = (rx + ry) / 2;
      return {
        kind: 'circle',
        points: buildEllipsePoints(m.cx, m.cy, r, r, 72, pressure),
      };
    }
    return {
      kind: 'ellipse',
      points: buildEllipsePoints(m.cx, m.cy, rx, ry, 72, pressure),
    };
  }

  return null;
}
