import type { InkPoint, InkStroke } from './types';

export interface SelectionBoundingBox {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly width: number;
  readonly height: number;
}

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export const LASSO_MIN_COVERAGE_RATIO = 0.6;
export const LASSO_SMALL_STROKE_THRESHOLD = 4;

/**
 * Tính hộp bao AABB của 1 đa giác hoặc chuỗi điểm bất kỳ.
 */
export function computePointsAABB(points: readonly Point2D[]): SelectionBoundingBox | null {
  if (points.length === 0) return null;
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

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function boxesOverlap(a: SelectionBoundingBox, b: SelectionBoundingBox): boolean {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

/**
 * Thuật toán Ray-Casting kiểm tra điểm `(x, y)` có nằm trong đa giác khép kín `polygon` không.
 */
export function isPointInsidePolygon(
  x: number,
  y: number,
  polygon: readonly Point2D[],
): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const xi = polygon[i]!.x;
    const yi = polygon[i]!.y;
    const xj = polygon[j]!.x;
    const yj = polygon[j]!.y;

    const crossesY = (yi > y) !== (yj > y);
    if (!crossesY) continue;

    const intersectX = ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (x < intersectX) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Chọn các nét nằm trong vùng khoanh Lasso:
 * - Lọc nhanh bằng giao cắt AABB trước khi chạy Ray-Casting.
 * - Với nét `< 4` điểm: tất cả điểm phải nằm trong đa giác.
 * - Với nét `>= 4` điểm: `>= 60%` số điểm phải nằm trong đa giác.
 */
export function selectStrokesInLasso(
  strokes: readonly InkStroke[],
  polygon: readonly Point2D[],
  minCoverageRatio = LASSO_MIN_COVERAGE_RATIO,
): string[] {
  if (polygon.length < 3 || strokes.length === 0) return [];
  const polyBounds = computePointsAABB(polygon);
  if (!polyBounds || (polyBounds.width < 2 && polyBounds.height < 2)) return [];

  const selectedIds: string[] = [];

  for (let i = 0; i < strokes.length; i += 1) {
    const stroke = strokes[i]!;
    const pts = stroke.points;
    if (pts.length === 0) continue;

    const strokeBounds = computePointsAABB(pts);
    if (!strokeBounds || !boxesOverlap(strokeBounds, polyBounds)) continue;

    let insideCount = 0;
    for (let k = 0; k < pts.length; k += 1) {
      const p = pts[k]!;
      if (isPointInsidePolygon(p.x, p.y, polygon)) {
        insideCount += 1;
      }
    }

    if (pts.length < LASSO_SMALL_STROKE_THRESHOLD) {
      if (insideCount === pts.length) {
        selectedIds.push(stroke.id);
      }
    } else if (insideCount / pts.length >= minCoverageRatio) {
      selectedIds.push(stroke.id);
    }
  }

  return selectedIds;
}

/**
 * Tính hộp bao chung (AABB) của tập hợp các nét đang chọn.
 */
export function getSelectionBounds(
  strokes: readonly InkStroke[],
  padding = 0,
): SelectionBoundingBox | null {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let found = false;

  for (let i = 0; i < strokes.length; i += 1) {
    const pts = strokes[i]!.points;
    for (let k = 0; k < pts.length; k += 1) {
      const p = pts[k]!;
      found = true;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
  }

  if (!found) return null;

  const paddedMinX = minX - padding;
  const paddedMinY = minY - padding;
  const paddedMaxX = maxX + padding;
  const paddedMaxY = maxY + padding;

  return {
    minX: paddedMinX,
    minY: paddedMinY,
    maxX: paddedMaxX,
    maxY: paddedMaxY,
    width: paddedMaxX - paddedMinX,
    height: paddedMaxY - paddedMinY,
  };
}

/**
 * Tịnh tiến bất biến tập hợp các nét theo `(dx, dy)`.
 */
export function translateStrokes(
  strokes: readonly InkStroke[],
  dx: number,
  dy: number,
): InkStroke[] {
  return strokes.map((st) => ({
    ...st,
    points: st.points.map(
      (p): InkPoint => ({
        ...p,
        x: p.x + dx,
        y: p.y + dy,
      }),
    ),
  }));
}

/**
 * Thu phóng bất biến tập hợp các nét từ khung `bbox` sang khung `nextBbox`.
 */
export function scaleStrokes(
  strokes: readonly InkStroke[],
  bbox: SelectionBoundingBox,
  nextBbox: SelectionBoundingBox,
): InkStroke[] {
  const safeOldW = Math.abs(bbox.width) > 1e-4 ? bbox.width : 0;
  const safeOldH = Math.abs(bbox.height) > 1e-4 ? bbox.height : 0;

  return strokes.map((st) => ({
    ...st,
    points: st.points.map((p): InkPoint => {
      const x =
        safeOldW > 0
          ? nextBbox.minX + ((p.x - bbox.minX) / safeOldW) * nextBbox.width
          : nextBbox.minX + nextBbox.width / 2;
      const y =
        safeOldH > 0
          ? nextBbox.minY + ((p.y - bbox.minY) / safeOldH) * nextBbox.height
          : nextBbox.minY + nextBbox.height / 2;
      return { ...p, x, y };
    }),
  }));
}

/**
 * Nhân bản bất biến tập hợp các nét với độ lệch `offset` và ID mới duy nhất.
 */
export function duplicateStrokes(
  strokes: readonly InkStroke[],
  offset: Point2D = { x: 20, y: 20 },
  createId?: (originalId: string, index: number) => string,
): InkStroke[] {
  const stamp = Date.now().toString(36);
  return strokes.map((st, idx) => ({
    ...st,
    id: createId ? createId(st.id, idx) : `${st.id}-dup-${stamp}-${idx}`,
    points: st.points.map(
      (p): InkPoint => ({
        ...p,
        x: p.x + offset.x,
        y: p.y + offset.y,
      }),
    ),
  }));
}

/**
 * Đổi màu bất biến tập hợp các nét mà không làm thay đổi mảng gốc.
 */
export function recolorStrokes(strokes: readonly InkStroke[], color: string): InkStroke[] {
  return strokes.map((st) => ({
    ...st,
    color,
    points: st.points.map((p) => ({ ...p })),
  }));
}

/**
 * Vẽ đường viền nét đứt vùng khoanh Lasso lên lớp canvas động.
 */
export function renderLassoPath(
  ctx: CanvasRenderingContext2D,
  lassoPoints: readonly Point2D[],
  isDarkSurface = false,
): void {
  if (lassoPoints.length < 2) return;
  ctx.save();
  ctx.strokeStyle = isDarkSurface ? '#60A5FA' : '#1D4ED8';
  ctx.fillStyle = isDarkSurface ? 'rgba(96, 165, 250, 0.12)' : 'rgba(29, 78, 216, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(lassoPoints[0]!.x, lassoPoints[0]!.y);
  for (let i = 1; i < lassoPoints.length; i += 1) {
    ctx.lineTo(lassoPoints[i]!.x, lassoPoints[i]!.y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
