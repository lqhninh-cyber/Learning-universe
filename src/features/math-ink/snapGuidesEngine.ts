import type { InkPage, InkTextItem } from './types';
import {
  computeUnifiedSelectionBounds,
  translateUnifiedSelectionOnPage,
} from './unifiedSelectionEngine';

export interface SnapGuideLine {
  readonly orientation: 'vertical' | 'horizontal';
  readonly position: number;
  readonly start: number;
  readonly end: number;
  readonly isPageCenter?: boolean;
}

export interface DragSnapAdjustmentResult {
  readonly snappedDx: number;
  readonly snappedDy: number;
  readonly guides: readonly SnapGuideLine[];
}

export type ObjectAlignmentKind = 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom';

interface RectBox {
  readonly id: string;
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

function estimateTextRect(t: InkTextItem): RectBox {
  const cleanLen = Math.max(2, t.text.replace(/\\[a-zA-Z]+/g, 'X').length);
  const estW = Math.max(36, Math.min(420, cleanLen * t.fontSize * 0.52));
  const estH = Math.max(22, t.fontSize * 1.45);
  return {
    id: t.id,
    minX: t.x - 4,
    minY: t.y - estH * 0.78,
    maxX: t.x + estW,
    maxY: t.y + estH * 0.35,
  };
}

function collectObjectBoxes(page: InkPage): readonly RectBox[] {
  const boxes: RectBox[] = [];
  for (const s of page.solids3d) {
    boxes.push({ id: s.id, minX: s.x, minY: s.y, maxX: s.x + s.width, maxY: s.y + s.height });
  }
  for (const g of page.graphs) {
    boxes.push({ id: g.id, minX: g.x, minY: g.y, maxX: g.x + g.width, maxY: g.y + g.height });
  }
  for (const vt of page.variationTables ?? []) {
    boxes.push({
      id: vt.id,
      minX: vt.x,
      minY: vt.y,
      maxX: vt.x + vt.width,
      maxY: vt.y + vt.height,
    });
  }
  for (const iv of page.integralVisuals ?? []) {
    boxes.push({
      id: iv.id,
      minX: iv.x,
      minY: iv.y,
      maxX: iv.x + iv.width,
      maxY: iv.y + iv.height,
    });
  }
  for (const im of page.images) {
    boxes.push({
      id: im.id,
      minX: im.x,
      minY: im.y,
      maxX: im.x + im.width,
      maxY: im.y + im.height,
    });
  }
  for (const t of page.texts) {
    boxes.push(estimateTextRect(t));
  }
  for (const sh of page.shapes) {
    boxes.push({
      id: sh.id,
      minX: Math.min(sh.x1, sh.x2),
      minY: Math.min(sh.y1, sh.y2),
      maxX: Math.max(sh.x1, sh.x2),
      maxY: Math.max(sh.y1, sh.y2),
    });
  }
  return boxes;
}

/**
 * Tính lực hít từ tính (±6px) và danh sách đường gióng căn lề (Snap Guides) khi kéo đối tượng trên trang:
 * - Tự hít vào trục giữa trang (`pageWidth / 2`, `pageHeight / 2`) và mép/tâm các đối tượng khác.
 * - Khi `disabled = true` (giữ phím Alt), trả về nguyên `(proposedDx, proposedDy)` không có đường gióng.
 */
export function computeDragSnapAdjustment(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
  proposedDx: number,
  proposedDy: number,
  pageDims: { readonly width: number; readonly height: number },
  opts?: { readonly thresholdPx?: number; readonly disabled?: boolean },
): DragSnapAdjustmentResult {
  if (opts?.disabled || selectedIds.size === 0) {
    return { snappedDx: proposedDx, snappedDy: proposedDy, guides: [] };
  }

  const baseBounds = computeUnifiedSelectionBounds(page, selectedIds, 0);
  if (!baseBounds) {
    return { snappedDx: proposedDx, snappedDy: proposedDy, guides: [] };
  }

  const threshold = opts?.thresholdPx ?? 6;
  const candMinX = baseBounds.minX + proposedDx;
  const candMaxX = baseBounds.maxX + proposedDx;
  const candMidX = (candMinX + candMaxX) / 2;
  const candMinY = baseBounds.minY + proposedDy;
  const candMaxY = baseBounds.maxY + proposedDy;
  const candMidY = (candMinY + candMaxY) / 2;

  interface TargetAxisLine {
    readonly pos: number;
    readonly spanStart: number;
    readonly spanEnd: number;
    readonly isPageCenter: boolean;
  }

  const xTargets: TargetAxisLine[] = [
    { pos: pageDims.width / 2, spanStart: 0, spanEnd: pageDims.height, isPageCenter: true },
  ];
  const yTargets: TargetAxisLine[] = [
    { pos: pageDims.height / 2, spanStart: 0, spanEnd: pageDims.width, isPageCenter: true },
  ];

  const allBoxes = collectObjectBoxes(page);
  for (const box of allBoxes) {
    if (selectedIds.has(box.id)) continue;
    const midX = (box.minX + box.maxX) / 2;
    const midY = (box.minY + box.maxY) / 2;
    xTargets.push(
      { pos: box.minX, spanStart: box.minY, spanEnd: box.maxY, isPageCenter: false },
      { pos: midX, spanStart: box.minY, spanEnd: box.maxY, isPageCenter: false },
      { pos: box.maxX, spanStart: box.minY, spanEnd: box.maxY, isPageCenter: false },
    );
    yTargets.push(
      { pos: box.minY, spanStart: box.minX, spanEnd: box.maxX, isPageCenter: false },
      { pos: midY, spanStart: box.minX, spanEnd: box.maxX, isPageCenter: false },
      { pos: box.maxY, spanStart: box.minX, spanEnd: box.maxX, isPageCenter: false },
    );
  }

  const candXs = [candMinX, candMidX, candMaxX];
  const candYs = [candMinY, candMidY, candMaxY];

  let bestXDelta = 0;
  let bestXDist = threshold + 1;
  let bestXTarget: TargetAxisLine | null = null;
  for (const cx of candXs) {
    for (const t of xTargets) {
      const dist = Math.abs(t.pos - cx);
      if (dist <= threshold && dist < bestXDist) {
        bestXDist = dist;
        bestXDelta = t.pos - cx;
        bestXTarget = t;
      }
    }
  }

  let bestYDelta = 0;
  let bestYDist = threshold + 1;
  let bestYTarget: TargetAxisLine | null = null;
  for (const cy of candYs) {
    for (const t of yTargets) {
      const dist = Math.abs(t.pos - cy);
      if (dist <= threshold && dist < bestYDist) {
        bestYDist = dist;
        bestYDelta = t.pos - cy;
        bestYTarget = t;
      }
    }
  }

  const finalDx = proposedDx + bestXDelta;
  const finalDy = proposedDy + bestYDelta;
  const finalMinX = baseBounds.minX + finalDx;
  const finalMaxX = baseBounds.maxX + finalDx;
  const finalMinY = baseBounds.minY + finalDy;
  const finalMaxY = baseBounds.maxY + finalDy;

  const guides: SnapGuideLine[] = [];
  if (bestXTarget) {
    guides.push({
      orientation: 'vertical',
      position: bestXTarget.pos,
      start: bestXTarget.isPageCenter ? 0 : Math.min(bestXTarget.spanStart, finalMinY) - 14,
      end: bestXTarget.isPageCenter
        ? pageDims.height
        : Math.max(bestXTarget.spanEnd, finalMaxY) + 14,
      isPageCenter: bestXTarget.isPageCenter,
    });
  }
  if (bestYTarget) {
    guides.push({
      orientation: 'horizontal',
      position: bestYTarget.pos,
      start: bestYTarget.isPageCenter ? 0 : Math.min(bestYTarget.spanStart, finalMinX) - 14,
      end: bestYTarget.isPageCenter
        ? pageDims.width
        : Math.max(bestYTarget.spanEnd, finalMaxX) + 14,
      isPageCenter: bestYTarget.isPageCenter,
    });
  }

  return { snappedDx: finalDx, snappedDy: finalDy, guides };
}

/**
 * Căn thẳng đồng bộ nhiều đối tượng đang chọn về cùng mép trái / tâm ngang / mép phải / mép trên / tâm dọc / mép dưới
 * theo khung bao chung (bảo toàn tính bất biến, gom vào 1 mốc Undo duy nhất).
 */
export function alignUnifiedSelectionOnPage(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
  alignment: ObjectAlignmentKind,
): InkPage {
  if (selectedIds.size < 2) return page;
  const groupBounds = computeUnifiedSelectionBounds(page, selectedIds, 0);
  if (!groupBounds) return page;

  const groupCenterX = (groupBounds.minX + groupBounds.maxX) / 2;
  const groupCenterY = (groupBounds.minY + groupBounds.maxY) / 2;

  let nextPage = page;
  for (const id of selectedIds) {
    const singleSet = new Set([id]);
    const itemBounds = computeUnifiedSelectionBounds(nextPage, singleSet, 0);
    if (!itemBounds) continue;

    let dx = 0;
    let dy = 0;
    if (alignment === 'left') {
      dx = groupBounds.minX - itemBounds.minX;
    } else if (alignment === 'center-x') {
      dx = groupCenterX - (itemBounds.minX + itemBounds.maxX) / 2;
    } else if (alignment === 'right') {
      dx = groupBounds.maxX - itemBounds.maxX;
    } else if (alignment === 'top') {
      dy = groupBounds.minY - itemBounds.minY;
    } else if (alignment === 'center-y') {
      dy = groupCenterY - (itemBounds.minY + itemBounds.maxY) / 2;
    } else {
      dy = groupBounds.maxY - itemBounds.maxY;
    }

    if (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5) {
      nextPage = translateUnifiedSelectionOnPage(nextPage, singleSet, dx, dy);
    }
  }

  return nextPage;
}

/**
 * Quy đổi tỉ lệ giấy A4 chuẩn: chiều rộng 960px = 21.0 cm -> ~45.714 px/cm.
 */
export const RULER_PX_PER_CM = 960 / 21;
export const RULER_MAGNETIC_SNAP_TOLERANCE_DEG = 2.5;
export const RULER_SNAP_STEP_DEG = 15;

export function normalizeRulerAngle(deg: number): number {
  const mod = ((deg % 360) + 360) % 360;
  return mod >= 359.95 ? 0 : mod;
}

/**
 * Tính góc thước đã hít từ tính (±2.5°) vào bội 15° chuẩn Toán học (trừ khi giữ Alt -> `disableSnap = true`).
 */
export function snapRulerAngleDeg(
  rawDeg: number,
  disableSnap = false,
): { readonly angleDeg: number; readonly snapped: boolean } {
  const norm = normalizeRulerAngle(rawDeg);
  if (disableSnap) {
    return { angleDeg: Math.round(norm), snapped: false };
  }
  const nearestStep = Math.round(norm / RULER_SNAP_STEP_DEG) * RULER_SNAP_STEP_DEG;
  const diff = Math.abs(norm - nearestStep);
  if (diff <= RULER_MAGNETIC_SNAP_TOLERANCE_DEG) {
    return { angleDeg: normalizeRulerAngle(nearestStep), snapped: true };
  }
  return { angleDeg: Math.round(norm), snapped: false };
}

export function formatRulerLengthCm(lengthPx: number): string {
  const cm = Math.max(0, lengthPx / RULER_PX_PER_CM);
  return `${cm.toFixed(1)} cm`;
}
