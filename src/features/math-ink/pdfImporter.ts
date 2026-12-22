import { putAsset } from './inkAssetDb';
import { createInitialPdfBackground } from './pdfSliceEngine';
import {
  PAGE_DIMENSIONS,
  type InkPdfBackground,
  type PdfLayoutMode,
} from './types';

export const PDF_MAX_RENDER_EDGE_PX = 2400;
export const PDF_WEBP_QUALITY = 0.88;

export interface PdfImportOptions {
  readonly layoutMode: PdfLayoutMode;
  readonly basePageWidth?: number;
  /** Trang bắt đầu (1-based, mặc định 1) */
  readonly fromPage?: number;
  /** Trang kết thúc (1-based, mặc định toàn bộ) */
  readonly toPage?: number;
  readonly onProgress?: (current: number, total: number) => void;
}

export interface ImportedPdfPageDescriptor {
  readonly pageNumber: number;
  readonly pdfBackground: InkPdfBackground;
  readonly pageWidth: number;
  readonly pageHeight: number;
}

export interface PdfImportResult {
  readonly pages: readonly ImportedPdfPageDescriptor[];
  readonly totalPagesInPdf: number;
}

export interface ImportedPastedImage {
  readonly assetId: string;
  readonly width: number;
  readonly height: number;
  readonly dataUrl: string;
}

async function encodeCanvasToOptimalBlob(
  canvas: HTMLCanvasElement,
): Promise<{ readonly blob: Blob; readonly mimeType: string }> {
  const tryEncode = (mimeType: string, quality?: number) =>
    new Promise<Blob | null>((resolve) => {
      if (typeof canvas.toBlob !== 'function') {
        resolve(null);
        return;
      }
      canvas.toBlob((b) => resolve(b), mimeType, quality);
    });

  const webpBlob = await tryEncode('image/webp', PDF_WEBP_QUALITY);
  if (webpBlob && webpBlob.size > 0 && webpBlob.type === 'image/webp') {
    return { blob: webpBlob, mimeType: 'image/webp' };
  }

  const pngBlob = await tryEncode('image/png');
  if (pngBlob && pngBlob.size > 0) {
    return { blob: pngBlob, mimeType: 'image/png' };
  }

  const dataUrl = canvas.toDataURL('image/png');
  const res = await fetch(dataUrl);
  const fallbackBlob = await res.blob();
  return { blob: fallbackBlob, mimeType: fallbackBlob.type || 'image/png' };
}

/**
 * Đọc số trang của tệp PDF trước khi nhập (tải động pdfjs-dist, không vào bundle khởi động).
 */
export async function inspectPdfPageCount(file: File): Promise<number> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data });
  try {
    const doc = await loadingTask.promise;
    const count = doc.numPages;
    await doc.cleanup();
    return count;
  } finally {
    await loadingTask.destroy();
  }
}

/**
 * Nhập tệp `.pdf` nhiều trang thuần client bằng dynamic import `pdfjs-dist`:
 * - Render từng trang ở độ phân giải 2x DPI (giới hạn cạnh dài <= 2400px chống tràn GPU).
 * - Nén WebP (chất lượng 0.88, fallback PNG) thành `Blob` và lưu vào IndexedDB (`inkAssetDb.ts`).
 * - Hỗ trợ 2 bố cục: `fit` (vừa khít trang) và `margin-right` (kèm lề nháp phải +45%).
 */
export async function importPdfFile(
  file: File,
  options: PdfImportOptions,
): Promise<PdfImportResult> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

  const basePageWidth = options.basePageWidth ?? PAGE_DIMENSIONS.portrait.width;
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data });
  const doc = await loadingTask.promise;

  try {
    const totalPagesInPdf = doc.numPages;
    const startPage = Math.max(1, Math.min(totalPagesInPdf, Math.floor(options.fromPage ?? 1)));
    const endPage = Math.max(
      startPage,
      Math.min(totalPagesInPdf, Math.floor(options.toPage ?? totalPagesInPdf)),
    );
    const totalToImport = endPage - startPage + 1;
    const pages: ImportedPdfPageDescriptor[] = [];

    for (let pageNum = startPage; pageNum <= endPage; pageNum += 1) {
      const pdfPage = await doc.getPage(pageNum);
      const viewport1x = pdfPage.getViewport({ scale: 1 });

      // Render sắc nét 2x DPI theo bề rộng trang nhưng khóa trần cạnh dài 2400px
      const desiredScale = (basePageWidth * 2) / Math.max(1, viewport1x.width);
      const maxEdgeScale =
        PDF_MAX_RENDER_EDGE_PX / Math.max(1, viewport1x.width, viewport1x.height);
      const renderScale = Math.max(0.5, Math.min(desiredScale, maxEdgeScale));
      const viewport = pdfPage.getViewport({ scale: renderScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        pdfPage.cleanup();
        throw new Error('Không thể khởi tạo ngữ cảnh Canvas 2D để kết xuất trang PDF.');
      }

      // Nền trắng sạch trước khi vẽ trang PDF
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await pdfPage.render({
        canvasContext: ctx,
        canvas,
        viewport,
      }).promise;

      const { blob, mimeType } = await encodeCanvasToOptimalBlob(canvas);
      const assetId = await putAsset(blob, {
        width: canvas.width,
        height: canvas.height,
        mimeType,
      });

      const { pdfBackground, pageWidth, pageHeight } = createInitialPdfBackground({
        assetId,
        naturalWidth: canvas.width,
        naturalHeight: canvas.height,
        basePageWidth,
        layoutMode: options.layoutMode,
      });

      pages.push({
        pageNumber: pageNum,
        pdfBackground,
        pageWidth,
        pageHeight,
      });

      pdfPage.cleanup();
      options.onProgress?.(pageNum - startPage + 1, totalToImport);
    }

    return { pages, totalPagesInPdf };
  } finally {
    await doc.cleanup();
    await loadingTask.destroy();
  }
}

/**
 * Lưu ảnh dán từ Clipboard (`Ctrl+V`) hoặc kéo-thả vào `inkAssetDb` (IndexedDB) và trả về kích thước hiển thị hợp lý.
 */
export async function importImageBlobToCanvasItem(
  blob: Blob,
  maxDisplayWidth = 420,
): Promise<ImportedPastedImage | null> {
  const dataUrl = await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
  if (!dataUrl) return null;

  const dims = await new Promise<{ width: number; height: number }>((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 320,
        height: img.naturalHeight || 240,
      });
    img.onerror = () => resolve({ width: 320, height: 240 });
    img.src = dataUrl;
  });

  const assetId = await putAsset(blob, {
    width: dims.width,
    height: dims.height,
    mimeType: blob.type || 'image/png',
  });

  const ratio = dims.width > 0 ? Math.min(1, maxDisplayWidth / dims.width) : 1;
  return {
    assetId,
    width: Math.max(48, Math.round(dims.width * ratio)),
    height: Math.max(48, Math.round(dims.height * ratio)),
    dataUrl,
  };
}
