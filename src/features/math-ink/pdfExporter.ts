import { renderInkPageToCanvas, SMART_DARK_BOARD_BG } from './canvasRenderer';
import { loadRenderableAsset } from './inkAssetDb';
import {
  computeSafePaginationBands,
  getEffectivePageHeight,
  getEffectivePageWidth,
} from './pdfSliceEngine';
import { PAGE_DIMENSIONS, type InkNotebook } from './types';

/**
 * Bộ xuất PDF đa trang chuẩn PDF 1.4 thuần TypeScript (Zero external dependency).
 * Nhúng trực tiếp ảnh JPEG HiDPI (/Filter /DCTDecode) cho từng trang vở để tạo file .pdf
 * chuẩn xác, mở trực tiếp trên trình duyệt, Adobe Acrobat, Foxit và máy in.
 */

export interface PdfPageImageSpec {
  readonly jpegBytes: Uint8Array;
  readonly pixelWidth: number;
  readonly pixelHeight: number;
  /** Kích thước trang theo điểm in PDF (pt): mặc định A4 dọc 595.28 × 841.89 hoặc A4 ngang */
  readonly pageWidthPt: number;
  readonly pageHeightPt: number;
}

const textEncoder = new TextEncoder();

function encodeAscii(str: string): Uint8Array {
  return textEncoder.encode(str);
}

/** Chuyển DataURL (`data:image/jpeg;base64,...`) thành mảng byte nhị phân Uint8Array */
export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Xây dựng dữ liệu nhị phân file PDF 1.4 hoàn chỉnh từ danh sách các trang ảnh JPEG.
 * Bảo đảm bảng `xref` có byte offset chuẩn xác tuyệt đối 10 chữ số cho từng đối tượng PDF.
 */
export function buildMultiPagePdfBytes(pages: readonly PdfPageImageSpec[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('Cần ít nhất 1 trang để xuất file PDF.');
  }

  // Số hiệu đối tượng PDF:
  // 1: Catalog
  // 2: Pages root
  // Với mỗi trang i (0..N-1):
  //   pageObjId    = 3 + i * 3
  //   imageObjId   = 4 + i * 3
  //   contentObjId = 5 + i * 3
  const chunks: Uint8Array[] = [];
  let cursor = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushStr = (str: string) => pushBytes(encodeAscii(str));

  // Header PDF 1.4 kèm 4 byte nhị phân nhận diện binary PDF
  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const totalObjects = 2 + pages.length * 3;
  const offsets: number[] = new Array<number>(totalObjects + 1).fill(0);

  const kidRefs = pages.map((_, idx) => `${3 + idx * 3} 0 R`).join(' ');

  // Object 1: Catalog
  offsets[1] = cursor;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  offsets[2] = cursor;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${kidRefs}] /Count ${pages.length} >>\nendobj\n`);

  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i]!;
    const pageObjId = 3 + i * 3;
    const imageObjId = 4 + i * 3;
    const contentObjId = 5 + i * 3;

    const wPt = page.pageWidthPt.toFixed(2);
    const hPt = page.pageHeightPt.toFixed(2);

    // Page Object
    offsets[pageObjId] = cursor;
    pushStr(
      `${pageObjId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] ` +
        `/Resources << /XObject << /Im${i} ${imageObjId} 0 R >> >> ` +
        `/Contents ${contentObjId} 0 R >>\n` +
        `endobj\n`,
    );

    // Image XObject (DCTDecode JPEG)
    offsets[imageObjId] = cursor;
    pushStr(
      `${imageObjId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${Math.max(1, Math.round(page.pixelWidth))} ` +
        `/Height ${Math.max(1, Math.round(page.pixelHeight))} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode ` +
        `/Length ${page.jpegBytes.length} >>\nstream\n`,
    );
    pushBytes(page.jpegBytes);
    pushStr('\nendstream\nendobj\n');

    // Content Stream (vẽ ảnh phủ vừa khít trang)
    const contentStream = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im${i} Do\nQ\n`;
    const contentBytes = encodeAscii(contentStream);
    offsets[contentObjId] = cursor;
    pushStr(`${contentObjId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');
  }

  // Bảng tham chiếu chéo xref
  const xrefStart = cursor;
  pushStr(`xref\n0 ${totalObjects + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjects; id += 1) {
    const off = String(offsets[id] ?? 0).padStart(10, '0');
    pushStr(`${off} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\n` + `startxref\n${xrefStart}\n%%EOF\n`,
  );

  // Ghép các đoạn thành một Uint8Array duy nhất
  const out = new Uint8Array(cursor);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

export function downloadPdfFile(pdfBytes: Uint8Array, filename: string): void {
  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Phân tích chuỗi khoảng trang người dùng nhập (VD: "1-3, 5") thành danh sách chỉ số trang 0-based hợp lệ.
 */
export function parsePageRangeInput(input: string, totalPages: number): readonly number[] {
  if (totalPages <= 0) return [];
  const trimmed = input.trim();
  if (!trimmed) return [];

  const result = new Set<number>();
  const parts = trimmed.split(/[,;]+/);
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const a = Number.parseInt(rangeMatch[1]!, 10);
      const b = Number.parseInt(rangeMatch[2]!, 10);
      const lo = Math.max(1, Math.min(a, b));
      const hi = Math.min(totalPages, Math.max(a, b));
      for (let p = lo; p <= hi; p += 1) {
        result.add(p - 1);
      }
    } else if (/^\d+$/.test(part)) {
      const p = Number.parseInt(part, 10);
      if (p >= 1 && p <= totalPages) {
        result.add(p - 1);
      }
    }
  }

  return Array.from(result).sort((a, b) => a - b);
}

/**
 * Xuất toàn bộ cuốn vở (hoặc danh sách trang chỉ định) thành PDF đa trang sắc nét:
 * - Tải nền PDF từ `inkAssetDb` (IndexedDB), vẽ đầy đủ lát `PdfSlice` + nét viết + công thức + hình dựng.
 * - Hỗ trợ chọn khoảng trang, giữ nền Bảng tối thông minh, đánh số trang chân giấy và báo cáo tiến trình.
 */
export async function exportNotebookToPdfBytes(params: {
  readonly notebook: InkNotebook;
  readonly imageCache: ReadonlyMap<string, HTMLImageElement>;
  readonly preloadPageImages?: (page: InkNotebook['pages'][number]) => Promise<void>;
  readonly scale?: number;
  readonly pageIndices?: readonly number[];
  readonly smartDarkBoard?: boolean;
  readonly includeFooterPageNumbers?: boolean;
  readonly onProgress?: (current: number, total: number) => void;
}): Promise<Uint8Array> {
  const { notebook, imageCache, preloadPageImages } = params;
  const scale = params.scale ?? 1.5;
  const useDarkBoard = Boolean(params.smartDarkBoard);
  const includeFooter = Boolean(params.includeFooterPageNumbers);
  const orientation = notebook.paper.orientation;
  const baseDims = PAGE_DIMENSIONS[orientation];
  const basePageWidthPt = orientation === 'landscape' ? 841.89 : 595.28;

  const targetEntries =
    params.pageIndices && params.pageIndices.length > 0
      ? params.pageIndices
          .filter((idx) => idx >= 0 && idx < notebook.pages.length)
          .map((idx) => ({ page: notebook.pages[idx]!, originalNumber: idx + 1 }))
      : notebook.pages.map((page, idx) => ({ page, originalNumber: idx + 1 }));

  if (targetEntries.length === 0) {
    throw new Error('Không có trang hợp lệ nào được chọn để xuất PDF.');
  }

  const pdfPages: PdfPageImageSpec[] = [];
  const totalSelected = targetEntries.length;

  for (let entryIdx = 0; entryIdx < targetEntries.length; entryIdx += 1) {
    const { page: pg, originalNumber } = targetEntries[entryIdx]!;
    params.onProgress?.(entryIdx + 1, totalSelected);

    if (preloadPageImages) {
      await preloadPageImages(pg);
    }

    const pdfAssetCache = new Map<string, ImageBitmap | HTMLImageElement>();
    if (pg.pdfBackground?.assetId) {
      const loaded = await loadRenderableAsset(pg.pdfBackground.assetId);
      if (loaded) {
        pdfAssetCache.set(pg.pdfBackground.assetId, loaded.source);
      }
    }

    const pageW = getEffectivePageWidth(pg, orientation);
    const pageH = getEffectivePageHeight(pg, orientation);
    const standardBandH = Math.round((pageW / baseDims.width) * baseDims.height);
    const bands = computeSafePaginationBands(pg, standardBandH);

    // Kết xuất toàn bộ trang lên canvas đầy đủ 1 lần rồi cắt sạch theo từng băng phân trang an toàn
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = Math.max(1, Math.round(pageW * scale));
    fullCanvas.height = Math.max(1, Math.round(pageH * scale));
    const fullCtx = fullCanvas.getContext('2d');
    if (!fullCtx) continue;
    fullCtx.setTransform(scale, 0, 0, scale, 0, 0);

    renderInkPageToCanvas(fullCtx, {
      width: pageW,
      height: pageH,
      paper: notebook.paper,
      page: pg,
      imageCache,
      pdfAssetCache,
      dpr: scale,
      smartDarkBoard: useDarkBoard,
      skipScreenMathTexts: false,
    });

    for (let bandIdx = 0; bandIdx < bands.length; bandIdx += 1) {
      const band = bands[bandIdx]!;
      const bandCanvas = document.createElement('canvas');
      bandCanvas.width = Math.max(1, Math.round(pageW * scale));
      bandCanvas.height = Math.max(1, Math.round(band.height * scale));
      const bandCtx = bandCanvas.getContext('2d');
      if (!bandCtx) continue;
      bandCtx.fillStyle = useDarkBoard ? SMART_DARK_BOARD_BG : notebook.paper.backgroundColor;
      bandCtx.fillRect(0, 0, bandCanvas.width, bandCanvas.height);
      bandCtx.drawImage(
        fullCanvas,
        0,
        Math.round(band.yStart * scale),
        bandCanvas.width,
        bandCanvas.height,
        0,
        0,
        bandCanvas.width,
        bandCanvas.height,
      );

      if (includeFooter) {
        bandCtx.save();
        bandCtx.setTransform(scale, 0, 0, scale, 0, 0);
        bandCtx.font = '600 11px "Inter", system-ui, sans-serif';
        bandCtx.fillStyle = useDarkBoard ? 'rgba(226, 232, 240, 0.72)' : 'rgba(71, 85, 105, 0.78)';
        bandCtx.textBaseline = 'bottom';
        const bandSuffix = bands.length > 1 ? ` (phần ${bandIdx + 1}/${bands.length})` : '';
        bandCtx.textAlign = 'left';
        bandCtx.fillText(notebook.title, 28, band.height - 12);
        bandCtx.textAlign = 'right';
        bandCtx.fillText(
          `Trang ${originalNumber} / ${notebook.pages.length}${bandSuffix}`,
          pageW - 28,
          band.height - 12,
        );
        bandCtx.restore();
      }

      const jpegUrl = bandCanvas.toDataURL('image/jpeg', 0.92);
      const pageWidthPt =
        pageW > baseDims.width ? basePageWidthPt * (pageW / baseDims.width) : basePageWidthPt;
      const pageHeightPt = pageWidthPt * (band.height / Math.max(1, pageW));

      pdfPages.push({
        jpegBytes: dataUrlToUint8Array(jpegUrl),
        pixelWidth: bandCanvas.width,
        pixelHeight: bandCanvas.height,
        pageWidthPt,
        pageHeightPt,
      });
    }
  }

  return buildMultiPagePdfBytes(pdfPages);
}
