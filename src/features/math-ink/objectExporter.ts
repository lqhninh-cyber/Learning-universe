import {
  drawFormattedMathTextOnCanvas,
  drawInkImageItem,
  drawInkShape,
  estimateCanvasTextItemBounds,
  mapColorForSmartDarkBoard,
  renderFunctionGraphOnCanvas,
} from './canvasRenderer';
import { evaluateGeoScene, renderGeoSceneOnCanvas } from './geoEngine';
import { renderIntegralVisual } from './integralEngine';
import { renderSolid3DOnCanvas } from './solid3dEngine';
import type { InkPage } from './types';
import { renderVariationTableOnCanvas } from './variationTableEngine';

export interface ExportMathObjectPngOptions {
  readonly scale?: number;
  readonly padding?: number;
  readonly transparent?: boolean;
  readonly smartDarkBoard?: boolean;
  readonly imageCache?: ReadonlyMap<string, HTMLImageElement | ImageBitmap>;
}

export interface ExportedMathObjectPng {
  readonly dataUrl: string;
  readonly filename: string;
  readonly width: number;
  readonly height: number;
}

/**
 * Kết xuất riêng 1 đối tượng đã chọn trên trang (Hình 3D, Đồ thị f(x), Bảng biến thiên, Ứng dụng Tích phân,
 * Hình 2D / Hệ trục Oxy / Trục số, Thẻ Công thức KaTeX đóng khung, hoặc Ảnh đã cắt/xoay)
 * ra ảnh PNG sắc nét 2× DPI để dán trực tiếp vào Word / PowerPoint / LaTeX.
 */
export function exportMathObjectToPngDataUrl(
  page: InkPage,
  objectId: string,
  opts?: ExportMathObjectPngOptions,
): ExportedMathObjectPng | null {
  if (typeof document === 'undefined') return null;
  const scale = Math.max(1, Math.min(3, opts?.scale ?? 2));
  const padding = Math.max(0, opts?.padding ?? 14);
  const transparent = opts?.transparent ?? false;
  const dark = opts?.smartDarkBoard ?? false;

  const solid = page.solids3d.find((s) => s.id === objectId);
  const graph = page.graphs.find((g) => g.id === objectId);
  const table = (page.variationTables ?? []).find((t) => t.id === objectId);
  const integral = (page.integralVisuals ?? []).find((iv) => iv.id === objectId);
  const shape = page.shapes.find((sh) => sh.id === objectId);
  const textItem = page.texts.find((tx) => tx.id === objectId);
  const imageItem = page.images.find((im) => im.id === objectId);

  let targetW: number;
  let targetH: number;
  if (solid) {
    targetW = solid.width;
    targetH = solid.height;
  } else if (graph) {
    targetW = graph.width;
    targetH = graph.height;
  } else if (table) {
    targetW = table.width;
    targetH = table.height;
  } else if (integral) {
    targetW = integral.width;
    targetH = integral.height;
  } else if (shape) {
    targetW = Math.max(28, Math.abs(shape.x2 - shape.x1));
    targetH = Math.max(28, Math.abs(shape.y2 - shape.y1));
  } else if (textItem) {
    const est = estimateCanvasTextItemBounds(textItem);
    targetW = est.width;
    targetH = est.height;
  } else if (imageItem) {
    targetW = imageItem.width;
    targetH = imageItem.height;
  } else {
    return null;
  }

  const outW = Math.round(targetW + padding * 2);
  const outH = Math.round(targetH + padding * 2);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(outW * scale));
  canvas.height = Math.max(1, Math.round(outH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (!transparent) {
    ctx.fillStyle = dark ? '#14181F' : '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);
  }

  let prefix = 'hinh-toan';
  if (solid) {
    prefix = `hinh-3d-${solid.preset}`;
    renderSolid3DOnCanvas(ctx, {
      ...solid,
      x: padding,
      y: padding,
      color: dark ? mapColorForSmartDarkBoard(solid.color, true) : solid.color,
    });
  } else if (graph) {
    prefix = 'do-thi-ham-so';
    renderFunctionGraphOnCanvas(ctx, { ...graph, x: padding, y: padding }, dark);
  } else if (table) {
    prefix = table.mode === 'sign' ? 'bang-xet-dau' : 'bang-bien-thien';
    renderVariationTableOnCanvas(
      ctx,
      {
        ...table,
        x: padding,
        y: padding,
        color: dark ? mapColorForSmartDarkBoard(table.color, true) : table.color,
      },
      dark,
    );
  } else if (integral) {
    prefix = `tich-phan-${integral.mode}`;
    renderIntegralVisual(ctx, { ...integral, x: padding, y: padding }, dark);
  } else if (shape) {
    prefix = `hinh-2d-${shape.kind}`;
    const minX = Math.min(shape.x1, shape.x2);
    const minY = Math.min(shape.y1, shape.y2);
    const spanX = Math.abs(shape.x2 - shape.x1);
    const spanY = Math.abs(shape.y2 - shape.y1);
    const offX = padding + (targetW - spanX) / 2 - minX;
    const offY = padding + (targetH - spanY) / 2 - minY;
    drawInkShape(ctx, {
      ...shape,
      x1: shape.x1 + offX,
      y1: shape.y1 + offY,
      x2: shape.x2 + offX,
      y2: shape.y2 + offY,
      color: dark ? mapColorForSmartDarkBoard(shape.color, true) : shape.color,
    });
  } else if (textItem) {
    prefix = 'cong-thuc-toan';
    const est = estimateCanvasTextItemBounds(textItem);
    const dx = padding - est.x;
    const dy = padding - est.y;
    drawFormattedMathTextOnCanvas(
      ctx,
      {
        ...textItem,
        x: textItem.x + dx,
        y: textItem.y + dy,
        color: dark ? mapColorForSmartDarkBoard(textItem.color, true) : textItem.color,
      },
      dark,
    );
  } else if (imageItem) {
    prefix = 'anh-cat-bang-viet';
    const cached = opts?.imageCache?.get(imageItem.id);
    if (cached) {
      drawInkImageItem(ctx, { ...imageItem, x: padding, y: padding }, cached, dark);
    } else if (imageItem.dataUrl.startsWith('data:image/')) {
      const tmp = new Image();
      tmp.src = imageItem.dataUrl;
      if (tmp.complete && tmp.naturalWidth > 0) {
        drawInkImageItem(ctx, { ...imageItem, x: padding, y: padding }, tmp, dark);
      }
    }
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `${prefix}.png`,
    width: outW,
    height: outH,
  };
}

export function downloadMathObjectPng(exported: ExportedMathObjectPng): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = exported.dataUrl;
  link.download = exported.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function dataUrlToPngBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'image/png' });
}

export interface CopyMathObjectPngResult {
  readonly ok: boolean;
  readonly method: 'clipboard' | 'download-fallback' | 'none';
  readonly filename?: string;
}

/**
 * Sao chép trực tiếp ảnh PNG 2× DPI (mặc định nền trong suốt) của mọi đối tượng chèn vào Clipboard
 * để dán thẳng bằng `Ctrl+V` vào Word / PowerPoint / Google Docs; tự động tải file nếu trình duyệt chặn Clipboard API.
 */
export async function copyMathObjectPngToClipboard(
  page: InkPage,
  objectId: string,
  opts?: ExportMathObjectPngOptions,
): Promise<CopyMathObjectPngResult> {
  const exported = exportMathObjectToPngDataUrl(page, objectId, {
    scale: opts?.scale ?? 2,
    padding: opts?.padding ?? 14,
    transparent: opts?.transparent ?? true,
    smartDarkBoard: opts?.smartDarkBoard ?? false,
    imageCache: opts?.imageCache,
  });
  if (!exported) return { ok: false, method: 'none' };

  const canWriteClipboard =
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function' &&
    typeof ClipboardItem !== 'undefined';

  if (canWriteClipboard) {
    try {
      const blob = dataUrlToPngBlob(exported.dataUrl);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return { ok: true, method: 'clipboard', filename: exported.filename };
    } catch {
      // Rơi về tải file PNG nếu người dùng hoặc trình duyệt từ chối quyền Clipboard
    }
  }

  downloadMathObjectPng(exported);
  return { ok: true, method: 'download-fallback', filename: exported.filename };
}

/**
 * Kết xuất toàn bộ hình dựng động GeoGebra trên trang thành ảnh PNG 2× DPI sắc nét (nền trong suốt).
 */
export function exportGeoSceneToPngDataUrl(
  page: InkPage,
  opts?: ExportMathObjectPngOptions,
): ExportedMathObjectPng | null {
  if (typeof document === 'undefined') return null;
  const geoList = page.geoObjects ?? [];
  if (geoList.length === 0) return null;

  const scene = evaluateGeoScene(geoList);
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let hasAny = false;

  const includePt = (x: number, y: number, r = 0) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x - r < minX) minX = x - r;
    if (y - r < minY) minY = y - r;
    if (x + r > maxX) maxX = x + r;
    if (y + r > maxY) maxY = y + r;
    hasAny = true;
  };

  for (const pt of scene.points.values()) {
    includePt(pt.x, pt.y, 18);
  }
  for (const ln of scene.lines.values()) {
    includePt(ln.p1.x, ln.p1.y, 16);
    includePt(ln.p2.x, ln.p2.y, 16);
  }
  for (const cn of scene.conics.values()) {
    if (cn.kind === 'parabola' && cn.parabolaPoints) {
      for (const pp of cn.parabolaPoints) includePt(pp.x, pp.y, 10);
    } else {
      includePt(cn.cx, cn.cy, Math.max(cn.rx, cn.ry) + 14);
    }
  }
  for (const poly of scene.polygons.values()) {
    for (const v of poly.vertices) includePt(v.x, v.y, 14);
  }

  if (!hasAny) return null;

  const scale = Math.max(1, Math.min(3, opts?.scale ?? 2));
  const padding = Math.max(12, opts?.padding ?? 24);
  const transparent = opts?.transparent ?? true;
  const dark = opts?.smartDarkBoard ?? false;

  const outW = Math.max(80, Math.round(maxX - minX + padding * 2));
  const outH = Math.max(80, Math.round(maxY - minY + padding * 2));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(outW * scale));
  canvas.height = Math.max(1, Math.round(outH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (!transparent) {
    ctx.fillStyle = dark ? '#14181F' : '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);
  }

  ctx.save();
  ctx.translate(padding - minX, padding - minY);
  renderGeoSceneOnCanvas(ctx, scene, maxX + padding + 200, maxY + padding + 200);
  ctx.restore();

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: 'hinh-dung-geogebra.png',
    width: outW,
    height: outH,
  };
}

export async function copyGeoScenePngToClipboard(
  page: InkPage,
  opts?: ExportMathObjectPngOptions,
): Promise<CopyMathObjectPngResult> {
  const exported = exportGeoSceneToPngDataUrl(page, {
    scale: opts?.scale ?? 2,
    padding: opts?.padding ?? 24,
    transparent: opts?.transparent ?? true,
    smartDarkBoard: opts?.smartDarkBoard ?? false,
  });
  if (!exported) return { ok: false, method: 'none' };

  const canWriteClipboard =
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function' &&
    typeof ClipboardItem !== 'undefined';

  if (canWriteClipboard) {
    try {
      const blob = dataUrlToPngBlob(exported.dataUrl);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return { ok: true, method: 'clipboard', filename: exported.filename };
    } catch {
      // Fallback sang tải file PNG nếu trình duyệt chặn quyền Clipboard
    }
  }

  downloadMathObjectPng(exported);
  return { ok: true, method: 'download-fallback', filename: exported.filename };
}
