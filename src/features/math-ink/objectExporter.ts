import { renderFunctionGraphOnCanvas } from './canvasRenderer';
import { renderIntegralVisual } from './integralEngine';
import { renderSolid3DOnCanvas } from './solid3dEngine';
import type { InkPage } from './types';
import { renderVariationTableOnCanvas } from './variationTableEngine';

export interface ExportMathObjectPngOptions {
  readonly scale?: number;
  readonly padding?: number;
  readonly transparent?: boolean;
  readonly smartDarkBoard?: boolean;
}

export interface ExportedMathObjectPng {
  readonly dataUrl: string;
  readonly filename: string;
  readonly width: number;
  readonly height: number;
}

/**
 * Kết xuất riêng 1 đối tượng Toán học đã chọn (Hình 3D, Đồ thị f(x), Bảng biến thiên, Ứng dụng Tích phân)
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

  const target = solid ?? graph ?? table ?? integral;
  if (!target) return null;

  const outW = Math.round(target.width + padding * 2);
  const outH = Math.round(target.height + padding * 2);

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
    renderSolid3DOnCanvas(ctx, { ...solid, x: padding, y: padding });
  } else if (graph) {
    prefix = 'do-thi-ham-so';
    renderFunctionGraphOnCanvas(ctx, { ...graph, x: padding, y: padding }, dark);
  } else if (table) {
    prefix = table.mode === 'sign' ? 'bang-xet-dau' : 'bang-bien-thien';
    renderVariationTableOnCanvas(ctx, { ...table, x: padding, y: padding }, dark);
  } else if (integral) {
    prefix = `tich-phan-${integral.mode}`;
    renderIntegralVisual(ctx, { ...integral, x: padding, y: padding }, dark);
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
