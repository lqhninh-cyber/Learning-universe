import { RULER_PX_PER_CM } from './snapGuidesEngine';
import type {
  Ink3DSolidItem,
  InkGraphItem,
  InkImageItem,
  InkIntegralVisualItem,
  InkPage,
  InkShapeItem,
  InkVariationTableItem,
  NormalizedImageCrop,
  ShapeToolKind,
} from './types';

export const DIRECTIONAL_1D_SHAPES: ReadonlySet<ShapeToolKind> = new Set<ShapeToolKind>([
  'line',
  'dashed-line',
  'dash-dot-line',
  'arrow',
  'double-arrow',
  'number-line',
  'curly-brace',
]);

/**
 * Kiểm tra công cụ Hình 2D có phải đối tượng định hướng 1 chiều (dùng 2 tay nắm đầu-cuối `(x1,y1)-(x2,y2)`
 * và bắt góc bội 15° khi giữ Shift) hay không.
 */
export function is1DDirectionalShape(kind: ShapeToolKind): boolean {
  return DIRECTIONAL_1D_SHAPES.has(kind);
}

export interface ConstrainedShapeEndResult {
  readonly x2: number;
  readonly y2: number;
  readonly measureLabel: string;
}

/**
 * Chuẩn hóa điểm cuối `(x2, y2)` khi kéo vẽ Hình 2D:
 * - Với hình 1 chiều (đoạn thẳng, vectơ, trục số, ngoặc nhọn): giữ `Shift` sẽ bắt góc chính xác theo bội `15°`
 *   (`0°, 15°, 30°, 45°, 60°, 75°, 90°...`) mà bảo toàn nguyên độ dài thực (khắc phục lỗi cũ ép chéo `45°`).
 * - Với hình 2 chiều khép kín: giữ `Shift` khóa tỉ lệ khung vuông `1:1` (Hình vuông, Đường tròn, Tam giác cân 1:1).
 */
export function constrainShapeDraftEnd(
  kind: ShapeToolKind,
  startX: number,
  startY: number,
  rawX2: number,
  rawY2: number,
  shiftKey: boolean,
): ConstrainedShapeEndResult {
  const dx = rawX2 - startX;
  const dy = rawY2 - startY;

  if (is1DDirectionalShape(kind)) {
    const lengthPx = Math.hypot(dx, dy);
    let x2 = rawX2;
    let y2 = rawY2;
    if (shiftKey && lengthPx > 0.5) {
      const rawRad = Math.atan2(dy, dx);
      const stepRad = (15 * Math.PI) / 180;
      const snappedRad = Math.round(rawRad / stepRad) * stepRad;
      x2 = Number((startX + lengthPx * Math.cos(snappedRad)).toFixed(2));
      y2 = Number((startY + lengthPx * Math.sin(snappedRad)).toFixed(2));
    }
    const finalDx = x2 - startX;
    const finalDy = y2 - startY;
    const mathDegRaw = Math.round(((Math.atan2(-finalDy, finalDx) * 180) / Math.PI + 360) % 360);
    const mathDeg = mathDegRaw === 360 ? 0 : mathDegRaw;
    const cm = (Math.hypot(finalDx, finalDy) / RULER_PX_PER_CM).toFixed(1);
    return {
      x2,
      y2,
      measureLabel: `${cm} cm · ${mathDeg}°`,
    };
  }

  let x2 = rawX2;
  let y2 = rawY2;
  if (shiftKey) {
    const size = Math.max(Math.abs(dx), Math.abs(dy));
    x2 = startX + (dx < 0 ? -size : size);
    y2 = startY + (dy < 0 ? -size : size);
  }
  const w = Math.round(Math.abs(x2 - startX));
  const h = Math.round(Math.abs(y2 - startY));
  return {
    x2,
    y2,
    measureLabel: `${w} × ${h} px`,
  };
}

export const FULL_NORMALIZED_CROP: NormalizedImageCrop = {
  x: 0,
  y: 0,
  w: 1,
  h: 1,
};

export function clampNormalizedCrop(crop?: NormalizedImageCrop | null): NormalizedImageCrop {
  if (!crop) return FULL_NORMALIZED_CROP;
  const minFrac = 0.06;
  const x = Math.max(0, Math.min(1 - minFrac, Number.isFinite(crop.x) ? crop.x : 0));
  const y = Math.max(0, Math.min(1 - minFrac, Number.isFinite(crop.y) ? crop.y : 0));
  const w = Math.max(minFrac, Math.min(1 - x, Number.isFinite(crop.w) ? crop.w : 1));
  const h = Math.max(minFrac, Math.min(1 - y, Number.isFinite(crop.h) ? crop.h : 1));
  return {
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    w: Number(w.toFixed(4)),
    h: Number(h.toFixed(4)),
  };
}

export function isDefaultFullCrop(crop?: NormalizedImageCrop | null): boolean {
  if (!crop) return true;
  return (
    Math.abs(crop.x) < 1e-3 &&
    Math.abs(crop.y) < 1e-3 &&
    Math.abs(crop.w - 1) < 1e-3 &&
    Math.abs(crop.h - 1) < 1e-3
  );
}

/**
 * Khôi phục khung bao của ảnh gốc chưa cắt trên tọa độ trang từ trạng thái đã cắt hiện tại.
 */
export function computeFullUncroppedImageFrame(image: InkImageItem): {
  readonly fullX: number;
  readonly fullY: number;
  readonly fullWidth: number;
  readonly fullHeight: number;
} {
  const c = clampNormalizedCrop(image.crop);
  const fullWidth = image.width / c.w;
  const fullHeight = image.height / c.h;
  const fullX = image.x - c.x * fullWidth;
  const fullY = image.y - c.y * fullHeight;
  return { fullX, fullY, fullWidth, fullHeight };
}

/**
 * Áp dụng khung cắt chuẩn hóa `nextCrop` không phá hủy lên `InkImageItem`:
 * cập nhật đồng bộ `(x, y, width, height)` trên trang để vùng còn lại giữ nguyên tỉ lệ hình học, không bị kéo giãn.
 */
export function applyNonDestructiveImageCrop(
  image: InkImageItem,
  nextCrop: NormalizedImageCrop,
): InkImageItem {
  const clamped = clampNormalizedCrop(nextCrop);
  const { fullX, fullY, fullWidth, fullHeight } = computeFullUncroppedImageFrame(image);
  const nextX = Math.round(fullX + clamped.x * fullWidth);
  const nextY = Math.round(fullY + clamped.y * fullHeight);
  const nextW = Math.max(24, Math.round(clamped.w * fullWidth));
  const nextH = Math.max(24, Math.round(clamped.h * fullHeight));

  if (isDefaultFullCrop(clamped)) {
    const copy: Record<string, unknown> = {
      ...image,
      x: nextX,
      y: nextY,
      width: nextW,
      height: nextH,
    };
    delete copy.crop;
    return copy as unknown as InkImageItem;
  }

  return {
    ...image,
    x: nextX,
    y: nextY,
    width: nextW,
    height: nextH,
    crop: clamped,
  };
}

export function resetNonDestructiveImageCrop(image: InkImageItem): InkImageItem {
  return applyNonDestructiveImageCrop(image, FULL_NORMALIZED_CROP);
}

/**
 * Xoay ảnh ±90° quanh đúng tâm hiện tại trên mặt giấy, tự động hoán đổi `width ↔ height`.
 */
export function rotateInkImageBy90(image: InkImageItem, dir: 1 | -1): InkImageItem {
  const prevDeg = (((image.rotationDeg ?? 0) % 360) + 360) % 360;
  const nextDeg = (prevDeg + (dir > 0 ? 90 : 270)) % 360;
  const cx = image.x + image.width / 2;
  const cy = image.y + image.height / 2;
  const nextW = image.height;
  const nextH = image.width;
  return {
    ...image,
    x: Math.round(cx - nextW / 2),
    y: Math.round(cy - nextH / 2),
    width: nextW,
    height: nextH,
    rotationDeg: nextDeg,
  };
}

export type VisualLayerObjectEntry =
  | { readonly kind: 'image'; readonly item: InkImageItem; readonly effectiveZ: number }
  | { readonly kind: 'graph'; readonly item: InkGraphItem; readonly effectiveZ: number }
  | {
      readonly kind: 'variationTable';
      readonly item: InkVariationTableItem;
      readonly effectiveZ: number;
    }
  | {
      readonly kind: 'integralVisual';
      readonly item: InkIntegralVisualItem;
      readonly effectiveZ: number;
    }
  | { readonly kind: 'solid3d'; readonly item: Ink3DSolidItem; readonly effectiveZ: number }
  | { readonly kind: 'shape'; readonly item: InkShapeItem; readonly effectiveZ: number };

export type VisualZOrderAction = 'front' | 'back';

/**
 * Thu thập và sắp xếp toàn bộ đối tượng hình chèn thuộc Lớp 1 từ dưới lên trên (`effectiveZ` tăng dần):
 * - Nếu chưa có `zOrder`, giữ nguyên thứ tự tự nhiên mặc định (`images -> graphs -> BBT -> tích phân -> 3D -> shapes`)
 *   để tương thích ngược 100% với mọi cuốn vở cũ.
 * - Nét mực viết tay (`strokes`) và Thẻ công thức (`texts`) nằm ở lớp trên cùng riêng biệt nên không bao giờ bị hình đè che mất.
 */
export function collectSortedVisualLayerItems(page: InkPage): readonly VisualLayerObjectEntry[] {
  const entries: Array<VisualLayerObjectEntry & { readonly seq: number }> = [];
  let seq = 0;

  page.images.forEach((item, idx) => {
    entries.push({
      kind: 'image',
      item,
      effectiveZ: item.zOrder ?? 100 + idx * 0.01,
      seq: seq++,
    });
  });

  page.graphs.forEach((item, idx) => {
    entries.push({
      kind: 'graph',
      item,
      effectiveZ: item.zOrder ?? 200 + idx * 0.01,
      seq: seq++,
    });
  });

  (page.variationTables ?? []).forEach((item, idx) => {
    entries.push({
      kind: 'variationTable',
      item,
      effectiveZ: item.zOrder ?? 300 + idx * 0.01,
      seq: seq++,
    });
  });

  (page.integralVisuals ?? []).forEach((item, idx) => {
    entries.push({
      kind: 'integralVisual',
      item,
      effectiveZ: item.zOrder ?? 400 + idx * 0.01,
      seq: seq++,
    });
  });

  page.solids3d.forEach((item, idx) => {
    entries.push({
      kind: 'solid3d',
      item,
      effectiveZ: item.zOrder ?? 500 + idx * 0.01,
      seq: seq++,
    });
  });

  page.shapes.forEach((item, idx) => {
    entries.push({
      kind: 'shape',
      item,
      effectiveZ: item.zOrder ?? 600 + idx * 0.01,
      seq: seq++,
    });
  });

  entries.sort((a, b) => {
    if (Math.abs(a.effectiveZ - b.effectiveZ) > 1e-6) {
      return a.effectiveZ - b.effectiveZ;
    }
    return a.seq - b.seq;
  });

  return entries.map(
    (e) =>
      ({
        kind: e.kind,
        item: e.item,
        effectiveZ: e.effectiveZ,
      }) as VisualLayerObjectEntry,
  );
}

/**
 * Đưa đối tượng hình chèn lên trên cùng (`front`, `Ctrl+]`) hoặc đẩy xuống dưới cùng (`back`, `Ctrl+[`)
 * xuyên suốt mọi loại hình/ảnh/đồ thị/3D trong Lớp 1.
 */
export function reorderVisualObjectZOrder(
  page: InkPage,
  objectId: string,
  action: VisualZOrderAction,
): InkPage {
  const sorted = collectSortedVisualLayerItems(page);
  const target = sorted.find((e) => e.item.id === objectId);
  if (!target || sorted.length <= 1) return page;

  const maxZ = Math.max(...sorted.map((e) => e.effectiveZ));
  const minZ = Math.min(...sorted.map((e) => e.effectiveZ));
  const nextZ = action === 'front' ? Math.ceil(maxZ) + 10 : Math.floor(minZ) - 10;

  return {
    ...page,
    images: page.images.map((im) => (im.id === objectId ? { ...im, zOrder: nextZ } : im)),
    graphs: page.graphs.map((g) => (g.id === objectId ? { ...g, zOrder: nextZ } : g)),
    variationTables: (page.variationTables ?? []).map((vt) =>
      vt.id === objectId ? { ...vt, zOrder: nextZ } : vt,
    ),
    integralVisuals: (page.integralVisuals ?? []).map((iv) =>
      iv.id === objectId ? { ...iv, zOrder: nextZ } : iv,
    ),
    solids3d: page.solids3d.map((s) => (s.id === objectId ? { ...s, zOrder: nextZ } : s)),
    shapes: page.shapes.map((sh) => (sh.id === objectId ? { ...sh, zOrder: nextZ } : sh)),
  };
}
